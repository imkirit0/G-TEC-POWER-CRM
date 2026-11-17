import Link from 'next/link'
import { LocalTime } from '@/components/client.tsx'
import { ActionForm } from '@/components/form.tsx'
import { I } from '@/components/icons.tsx'
import { Avatar, money, Page, Table } from '@/components/ui.tsx'
import { tenant } from '@/lib/session.ts'
import { moveDealAction } from '../more-actions.ts'
type D = { id: string; name: string; amount: string; currency: string; stage: string; stage_id: string; stage_sort: number; status: string; last_moved_at: Date; expected_close: Date | null; lead_id: string; lead: string | null; student: string | null; owner: string | null; centre: string | null; lost_reason: string | null; kind: string }
// DL-4: Kanban with per-column totals, and a table view. Same scope rules as leads (deal_list).
export default async function Opportunities({ searchParams }: { searchParams: Promise<{ view?: string; status?: string }> }) {
  const sp = await searchParams; const view = sp.view === 'table' ? 'table' : 'kanban'; const status = sp.status === 'closed' ? 'closed' : 'open'
  const d = await tenant(async (db, c) => ({ ro: c.read_only,
    stages: (await db.query<{ id: string; name: string; is_won: boolean; is_lost: boolean }>('select id, name, is_won, is_lost from deal_stages where is_active order by sort')).rows,
    deals: (await db.query<D>(`select d.id, d.name, d.amount, d.currency, d.stage, d.stage_id, d.stage_sort, d.status, d.last_moved_at, d.expected_close, d.lead_id, d.kind, d.lost_reason, v.name as lead, s.name as student, u.display_name as owner, c.code as centre
      from deal_list d left join lead_list v on v.id = d.lead_id left join students s on s.id = d.student_id left join users u on u.id = d.owner_user_id left join centres c on c.id = d.centre_id
      where ($1 = 'open') = (d.status = 'open') order by d.last_moved_at desc limit 500`, [status])).rows }))
  const tabs = <><Link href={`?view=${view}&status=${status === 'open' ? 'closed' : 'open'}`} className="btn btn-quiet">{status === 'open' ? 'Show closed' : 'Show open'}</Link>
    <div className="flex overflow-hidden rounded-[var(--radius-control)] border border-line">{([['kanban', 'Kanban', I.kanban], ['table', 'List', I.lists]] as const).map(([k, l, Icon]) => <Link key={k} href={`?view=${k}&status=${status}`} aria-current={view === k ? 'page' : undefined} aria-label={l} title={l} className="seg w-9 justify-center rounded-none px-0"><Icon className="h-4 w-4" /></Link>)}</div></>
  const grand = d.deals.reduce((n, x) => n + Number(x.amount), 0)
  // Tucked behind a disclosure so a card stays a card; Lost still needs its reason.
  const Move = ({ deal }: { deal: D }) => d.ro || deal.status !== 'open' ? null : (
    <details className="mt-2 border-t border-line pt-2"><summary className="text-[12px] font-medium text-brand">Move stage</summary>
      <ActionForm action={moveDealAction} submit="Move" className="mt-2 flex flex-wrap gap-1.5">
        <input type="hidden" name="deal_id" value={deal.id} />
        <select name="stage_id" className="input h-7 flex-1 text-[12px]" defaultValue={deal.stage_id} aria-label="Stage">{d.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <input name="lost_reason" className="input h-7 w-full text-[12px]" placeholder="Reason, if lost" aria-label="Lost reason" />
      </ActionForm></details>)
  return <Page title="Opportunities" sub="A deal belongs to one student. Won closes the lead as Enrolled; Lost needs a reason." action={tabs}>
    {view === 'kanban' ? <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3">{d.stages.filter((s) => status === 'open' ? !s.is_won && !s.is_lost : s.is_won || s.is_lost).map((s) => { const col = d.deals.filter((x) => x.stage_id === s.id); const total = col.reduce((n, x) => n + Number(x.amount), 0)
      return <section key={s.id} className="flex w-[18.5rem] shrink-0 flex-col">
        <h2 className="flex items-baseline gap-2 px-0.5 text-[14px] font-semibold">{s.name}<span className="num ml-auto text-[13px] text-ink-2">{money(total, col[0]?.currency)}</span></h2>
        {/* the bar is this stage's share of the value on the board */}
        <div className="mb-2.5 mt-1.5 flex items-center gap-2 px-0.5"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${s.is_lost ? 'bg-danger' : s.is_won ? 'bg-ok' : 'bg-brand'}`} style={{ width: `${grand ? (total / grand) * 100 : 0}%` }} /></div><span className="num text-[12px] text-muted">{col.length}</span></div>
        <ul className="space-y-2">{col.map((x) => <li key={x.id} className="kcard">
          <div className="flex items-start gap-2"><Link href={`/leads?view=all&lead=${x.lead_id}&tab=opportunities`} className="min-w-0 flex-1 truncate font-semibold text-ink hover:text-brand">{x.lead ?? x.name}</Link><span className="num shrink-0 font-medium text-ink">{money(x.amount, x.currency)}</span></div>
          <p className="truncate text-[12.5px] text-muted">{x.student ?? 'No student'}{x.kind === 'renewal' ? ' · renewal' : ''}</p>
          {x.lost_reason && <p className="mt-1 text-[12px] text-danger">{x.lost_reason}</p>}
          <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted"><I.clock className="h-3.5 w-3.5 text-faint" /><LocalTime iso={x.last_moved_at.toISOString()} dateOnly />{x.centre && <span>· {x.centre}</span>}{x.owner && <span className="ml-auto" title={x.owner}><Avatar name={x.owner} size="sm" /></span>}</div>
          <Move deal={x} /></li>)}
          {col.length === 0 && <li className="rounded-[var(--radius-panel)] border border-dashed border-line-strong px-3 py-6 text-center text-[12px] text-faint">No deals</li>}</ul></section> })}</div>
    : <Table head={['Lead', 'Student', 'Stage', '#Amount', 'Owner', 'Centre', 'Expected close', 'Moved']} empty={d.deals.length ? undefined : 'No deals yet'} emptyHint="A deal is created automatically when a call outcome is positive, or from the Opportunities tab on a lead.">
        {d.deals.map((x) => <tr key={x.id}><td className="td"><Link href={`/leads?view=all&lead=${x.lead_id}&tab=opportunities`} className="font-medium hover:underline">{x.lead ?? x.name}</Link></td><td className="td">{x.student}</td><td className="td"><span className="chip">{x.stage}</span>{x.lost_reason && <span className="ml-1 text-xs text-danger">{x.lost_reason}</span>}</td>
          <td className="td text-right tabular-nums">{money(x.amount, x.currency)}</td><td className="td">{x.owner}</td><td className="td">{x.centre}</td><td className="td">{x.expected_close ? x.expected_close.toISOString().slice(0, 10) : '-'}</td><td className="td"><LocalTime iso={x.last_moved_at.toISOString()} dateOnly /></td></tr>)}
      </Table>}
  </Page>
}
