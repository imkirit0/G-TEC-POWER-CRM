import Link from 'next/link'
import { LocalTime } from '@/components/client.tsx'
import { tenant } from '@/lib/session.ts'
import { LABEL } from '../../leads/drawer.tsx'

const PAGE = 50
const uuid = (v?: string) => (/^[0-9a-f-]{36}$/.test(v ?? '') ? v! : null)
type Sp = { tab?: string; before?: string; action?: string; actor?: string }

// Two logs, both scoped by the database: a Center Director sees their centre, an ASO / Area Manager their district,
// HQ everything. "Lead activity" is what people did on leads; "System log" is sign-ins, settings and admin changes.
// Keyset pagination on the identity PK: constant cost at any depth.
export default async function Audit({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams
  const tab = sp.tab === 'system' ? 'system' : 'activity'
  const before = /^\d+$/.test(sp.before ?? '') ? sp.before! : null
  const action = sp.action?.slice(0, 60) || null
  const actor = uuid(sp.actor)
  const d = await tenant(async (db) => ({
    people: (await db.query<{ id: string; display_name: string }>('select id, display_name from users where is_active order by display_name')).rows,
    acts: tab === 'activity' ? (await db.query<{ id: string; created_at: Date; type: string; actor: string; lead: string | null; lead_id: string; centre: string | null }>(
      `select a.id, a.created_at, a.type, a.lead_id, v.name as lead, c.code as centre,
              coalesce(u.display_name, case when a.actor_user_id is null then 'System' else 'HQ' end) as actor
       from activities a left join users u on u.id = a.actor_user_id left join lead_list v on v.id = a.lead_id left join centres c on c.id = a.centre_id
       where ($1::bigint is null or a.id < $1) and ($2::uuid is null or a.actor_user_id = $2)
         and (app.centre_id() is null or a.centre_id = app.centre_id()) and (app.district_id() is null or a.district_id = app.district_id())
       order by a.id desc limit ${PAGE}`, [before, actor])).rows : [],
    audit: tab === 'system' ? (await db.query<{ id: string; created_at: Date; action: string; actor: string | null; centre: string | null; impersonating: boolean; metadata: unknown }>(
      `select a.id, a.created_at, a.action, u.display_name as actor, c.code as centre, a.impersonating, a.metadata
       from audit_log a left join users u on u.id = a.actor_user_id left join centres c on c.id = a.centre_id
       where ($1::bigint is null or a.id < $1) and ($2::text is null or a.action like $2 || '%') and ($3::uuid is null or a.actor_user_id = $3)
       order by a.id desc limit ${PAGE}`, [before, action, actor])).rows : [],
  }))
  const rows = tab === 'activity' ? d.acts : d.audit
  const last = rows.at(-1)
  const keep = (extra: Record<string, string | null>) => '?' + new URLSearchParams(Object.entries({ tab, action, actor, ...extra }).filter((e): e is [string, string] => !!e[1])).toString()
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-semibold leading-tight">Logs</h1>
          <nav className="mt-2 flex gap-1 text-[13px]" aria-label="Log type">
            <Link href="?tab=activity" className={`btn h-8 ${tab === 'activity' ? 'btn-primary' : 'btn-quiet'}`} aria-current={tab === 'activity' ? 'page' : undefined}>Lead activity</Link>
            <Link href="?tab=system" className={`btn h-8 ${tab === 'system' ? 'btn-primary' : 'btn-quiet'}`} aria-current={tab === 'system' ? 'page' : undefined}>System log</Link>
          </nav>
        </div>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="tab" value={tab} />
          <select name="actor" defaultValue={actor ?? ''} className="input w-52" aria-label="Filter by person"><option value="">Everyone</option>{d.people.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}</select>
          {tab === 'system' && <input name="action" defaultValue={action ?? ''} className="input w-48" placeholder="Action, e.g. auth." aria-label="Filter by action" />}
          <button className="btn btn-quiet">Filter</button>
        </form>
      </div>
      <section className="panel overflow-x-auto">
        <table className="w-full">
          {tab === 'activity' ? <>
            <thead className="border-b border-line"><tr><th className="th">When</th><th className="th">Who</th><th className="th">What</th><th className="th">Lead</th><th className="th">Centre</th></tr></thead>
            <tbody className="divide-y divide-line">
              {d.acts.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="td whitespace-nowrap tabular-nums text-muted"><LocalTime iso={r.created_at.toISOString()} /></td>
                  <td className="td">{r.actor}</td>
                  <td className="td font-medium">{LABEL[r.type] ?? r.type.replace(/_/g, ' ')}</td>
                  <td className="td"><Link className="underline" href={`/leads?lead=${r.lead_id}`}>{r.lead ?? 'Unnamed lead'}</Link></td>
                  <td className="td">{r.centre ?? '-'}</td>
                </tr>
              ))}
              {d.acts.length === 0 && <tr><td className="td text-muted" colSpan={5}>No lead activity matches.</td></tr>}
            </tbody>
          </> : <>
            <thead className="border-b border-line"><tr><th className="th">When (UTC)</th><th className="th">Actor</th><th className="th">Action</th><th className="th">Centre</th><th className="th">Details</th></tr></thead>
            <tbody className="divide-y divide-line">
              {d.audit.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="td whitespace-nowrap tabular-nums text-muted">{r.created_at.toISOString().slice(0, 19).replace('T', ' ')}</td>
                  <td className="td">{r.actor ?? 'System'}{r.impersonating && <span className="chip ml-1 text-warn">viewing as</span>}</td>
                  <td className="td font-medium">{r.action}</td>
                  <td className="td">{r.centre ?? '-'}</td>
                  <td className="td"><details><summary className="cursor-pointer text-xs text-muted">View</summary><pre className="mt-1 max-w-md overflow-x-auto text-xs">{JSON.stringify(r.metadata, null, 2)}</pre></details></td>
                </tr>
              ))}
              {d.audit.length === 0 && <tr><td className="td text-muted" colSpan={5}>No log entries match.</td></tr>}
            </tbody>
          </>}
        </table>
      </section>
      {rows.length === PAGE && last && <Link className="btn btn-quiet" href={keep({ before: last.id })}>Older</Link>}
    </div>
  )
}
