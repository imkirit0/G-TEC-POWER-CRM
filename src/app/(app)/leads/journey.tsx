'use client'
import { useActionState, useState } from 'react'
import { moveDealAction } from '../more-actions.ts'

// The conversion path in one place: where the lead is, what to do next, and (once interested) the deal steps.
const STEPS = [['ENQUIRY', 'New'], ['PROSPECT', 'Contacted'], ['INTERESTED', 'Interested'], ['ENROLLED', 'Enrolled']] as const
const NEXT: Record<string, string> = {
  ENQUIRY: 'Call them, then tap what happened below.',
  PROSPECT: 'Keep following up. When they show real interest, tap “Interested”.',
  INTERESTED: 'Move the deal forward below as you go. When they pay or join, tap “Enrolled”.',
  ENROLLED: 'Enrolled. Nothing more to do.',
  DEAD: 'Closed. If they enquire again, reopen the lead below.',
}
type Stage = { id: string; name: string; is_won: boolean; is_lost: boolean }
type Deal = { id: string; stage_id: string; name: string; amount: string; currency: string }

export function Journey({ lifecycle, reason, deal, stages, canMove }: { lifecycle: string; reason: string | null; deal: Deal | null; stages: Stage[]; canMove: boolean }) {
  const at = STEPS.findIndex(([k]) => k === lifecycle)
  const dead = lifecycle === 'DEAD'
  return (
    <section className="panel p-3.5" aria-label="Progress">
      <ol className="flex items-center gap-1.5">
        {STEPS.map(([k, label], i) => {
          const done = !dead && i < at, now = !dead && i === at
          return <li key={k} className="flex min-w-0 flex-1 items-center gap-1.5" aria-current={now ? 'step' : undefined}>
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold
              ${now ? (k === 'ENROLLED' ? 'bg-ok text-white' : 'bg-brand text-white ring-4 ring-brand-soft') : done ? 'bg-brand-soft text-brand' : 'bg-sunken text-faint'}`}>{done ? '✓' : i + 1}</span>
            <span className={`truncate text-[12.5px] ${now ? 'font-semibold text-ink' : done ? 'text-ink-2' : 'text-faint'}`}>{label}</span>
            {i < STEPS.length - 1 && <span className={`h-px min-w-3 flex-1 ${done ? 'bg-brand/40' : 'bg-line'}`} />}
          </li>
        })}
      </ol>
      {dead && <p className="mt-2.5 rounded-[var(--radius-control)] bg-danger-soft px-2.5 py-1.5 text-[12.5px] text-danger">Closed{reason ? `: ${reason}` : ''}</p>}
      <p className="mt-2.5 text-[13px] text-ink-2"><span className="font-medium text-ink">Next: </span>{NEXT[lifecycle]}</p>
      {deal && lifecycle === 'INTERESTED' && <DealSteps deal={deal} stages={stages} canMove={canMove} />}
    </section>
  )
}

function DealSteps({ deal, stages, canMove }: { deal: Deal; stages: Stage[]; canMove: boolean }) {
  const [state, run, pending] = useActionState(moveDealAction, null)
  const [losing, setLosing] = useState(false)
  const path = stages.filter((s) => !s.is_lost)
  const at = path.findIndex((s) => s.id === deal.stage_id)
  const lost = stages.find((s) => s.is_lost)
  return (
    <form action={run} className="mt-3 border-t border-line pt-3">
      <input type="hidden" name="deal_id" value={deal.id} />
      <p className="mb-2 flex items-baseline gap-2 text-[12px] text-muted"><span className="font-medium uppercase tracking-[0.06em]">Deal</span>{deal.name}{Number(deal.amount) > 0 && <span className="num ml-auto text-ink-2">{deal.currency} {deal.amount}</span>}</p>
      <div className="flex flex-wrap gap-1.5">
        {path.map((s, i) => {
          const done = i < at, now = i === at
          return <button key={s.id} name="stage_id" value={s.id} disabled={!canMove || pending || now || done}
            className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12.5px] transition-colors
              ${now ? 'border-brand bg-brand font-medium text-white' : done ? 'border-transparent bg-brand-soft text-brand' : s.is_won ? 'border-ok/40 text-ok hover:bg-ok-soft' : 'border-line text-ink-2 hover:border-brand/40 hover:bg-brand-soft hover:text-brand'}
              disabled:cursor-default`}>{done && '✓ '}{s.name}</button>
        })}
      </div>
      {canMove && lost && (losing
        ? <div className="mt-2 flex gap-1.5"><input name="lost_reason" className="input h-8 flex-1" placeholder="Why was it lost? (required)" aria-label="Lost reason" required autoFocus />
            <button name="stage_id" value={lost.id} className="btn btn-danger h-8" disabled={pending}>Mark lost</button><button type="button" onClick={() => setLosing(false)} className="btn btn-ghost h-8">Cancel</button></div>
        : <button type="button" onClick={() => setLosing(true)} className="mt-2 text-[12px] text-muted hover:text-danger">Deal lost?</button>)}
      {state?.error && <p role="alert" className="mt-2 text-[12.5px] text-danger">{state.error}</p>}
    </form>
  )
}
