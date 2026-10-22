import 'server-only'
import { withTenant, type Claims } from '../db.ts'
import { applyMapping, normaliseLead } from './normalize.ts'

// Bulk uploads are processed by the web app itself, as the uploader (same gate as manual entry: app.ingest_lead),
// so an import never waits on the background worker. Called on every load of the import page; one batch is worked
// by one caller at a time (advisory lock), CHUNK rows per transaction, until done or the time budget runs out.
// Salesmax migrations (channel 'migration') stay with the worker.
const CHUNK = 50

export async function runImport(claims: Claims, batchId: string, budgetMs = 240_000) {
  const until = Date.now() + budgetMs, skip: string[] = []
  while (Date.now() < until) {
    const more = await withTenant(claims, async (db) => {
      const { rows: [lock] } = await db.query<{ ok: boolean }>('select pg_try_advisory_xact_lock(hashtextextended($1, 0)) as ok', [`import:${batchId}`])
      if (!lock!.ok) return false                          // someone else is working this batch
      const { rows: [b] } = await db.query<{ mapping: Record<string, string>; list_id: string | null; country: string; tz: string }>(
        `select b.mapping, b.list_id, coalesce(c.default_country, 'IN') as country, coalesce(c.timezone, 'Asia/Kolkata') as tz
         from import_batches b left join centres c on c.id = b.centre_id where b.id = $1 and b.status = 'processing'`, [batchId])
      if (!b) return false
      const { rows } = await db.query<{ id: string; payload: Record<string, unknown> }>(
        `select id, payload from inbound_events where import_batch_id = $1 and channel = 'bulk_upload'
           and processing_status in ('pending', 'failed') and not (id = any ($2::uuid[])) order by received_at, id limit ${CHUNK}`, [batchId, skip])
      for (const e of rows) {
        const lead = normaliseLead(b.mapping ? applyMapping(e.payload, b.mapping) : e.payload, b.country, b.tz)
        const payload = lead ? { ...lead, list_id: lead.list_id ?? b.list_id ?? undefined } : { phone: null }   // unparseable phone = "invalid"
        await db.query('savepoint row')
        try {
          await db.query('select app.ingest_lead($1, $2)', [e.id, JSON.stringify(payload)])
          await db.query('release savepoint row')
        } catch (err) {
          await db.query('rollback to savepoint row')
          skip.push(e.id)                                   // left pending: the worker or HQ replay can retry it
          console.error(JSON.stringify({ level: 'warn', msg: 'import row failed', event_id: e.id, error: String(err) }))
        }
      }
      if (rows.length < CHUNK) await db.query('select app.finish_imports()')
      return rows.length === CHUNK
    })
    if (!more) return
  }
}
