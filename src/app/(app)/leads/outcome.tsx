'use client'
import { useActionState, useEffect, useState } from 'react'
import type { FormState } from '../actions.ts'
import { DatePicker } from '@/components/date-picker.tsx'

type D = { id: string; name: string; sentiment: string; followup: string; note_required: boolean; effect: string }
const TONE: Record<string, string> = { positive: 'peer-checked:bg-ok peer-checked:border-ok peer-checked:text-white peer-checked:hover:bg-ok peer-checked:hover:border-ok', neutral: 'peer-checked:bg-ink peer-checked:border-ink peer-checked:text-white peer-checked:hover:bg-ink peer-checked:hover:border-ink', negative: 'peer-checked:bg-danger peer-checked:border-danger peer-checked:text-white peer-checked:hover:bg-danger peer-checked:hover:border-danger', junk: 'peer-checked:bg-danger peer-checked:border-danger peer-checked:text-white peer-checked:hover:bg-danger peer-checked:hover:border-danger' }
// Outcomes in three plain groups, in the order a counsellor thinks about them.
const GROUPS: [string, string[]][] = [['Moving forward', ['positive']], ['Call again', ['neutral']], ['Close the lead', ['negative', 'junk']]]
const DOT: Record<string, string> = { positive: 'bg-ok', neutral: 'bg-warn', negative: 'bg-danger', junk: 'bg-danger' }

// WS-9: tap an outcome, (optional note / time), tap Save. The follow-up defaults to the system cadence.
export function OutcomeForm({ leadId, timezone, dispositions, action }: { leadId: string; timezone: string; dispositions: D[]; action: (s: FormState, f: FormData) => Promise<FormState> }) {
  const [state, run, pending] = useActionState(action, null)
  const [picked, setPicked] = useState<D | null>(null)
  useEffect(() => { if (state?.ok) setPicked(null) }, [state])     // React resets the fields after a successful action; collapse the form too
  const other = dispositions.find((d) => d.name === 'Other')
  const closes = picked && (picked.sentiment === 'negative' || picked.sentiment === 'junk')
  return (
    <form action={run} className="panel space-y-3 p-3.5">
      <input type="hidden" name="lead_id" value={leadId} />
      <fieldset>
        <legend className="mb-2.5 text-[13px] font-semibold">What happened on the call? <span className="font-normal text-faint">· tap one, then save</span></legend>
        <div className="space-y-2.5">
          {GROUPS.map(([title, kinds]) => { const ds = dispositions.filter((d) => kinds.includes(d.sentiment) && d.name !== 'Other'); return ds.length > 0 && (
            <div key={title}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</p>
              <div className="flex flex-wrap gap-1.5">
                {ds.map((d) => (
                  <label key={d.id} className="cursor-pointer">
                    <input type="radio" name="disposition_id" value={d.id} className="peer sr-only" required onChange={() => setPicked(d)} />
                    <span className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[13px] text-ink-2 transition-[background-color,color,border-color,transform] duration-150 hover:border-line-strong hover:bg-sunken active:scale-[0.97] peer-focus-visible:ring-2 peer-focus-visible:ring-brand-ring ${TONE[d.sentiment]}`}><span className={`h-1.5 w-1.5 rounded-full ${DOT[d.sentiment]} peer-checked:bg-white`} />{d.name}</span>
                  </label>
                ))}
              </div>
            </div>) })}
          {other && (
            <label className="inline-block cursor-pointer">
              <input type="radio" name="disposition_id" value={other.id} className="peer sr-only" required onChange={() => setPicked(other)} />
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-line-strong px-3 text-[13px] text-ink-2 transition-[background-color,color,border-color,transform] duration-150 hover:bg-sunken active:scale-[0.97] peer-focus-visible:ring-2 peer-focus-visible:ring-brand-ring peer-checked:border-solid peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white">+ Something else</span>
            </label>
          )}
        </div>
      </fieldset>
      {picked && <>
        <textarea name="note" rows={2} className="input h-auto py-2" placeholder={picked === other ? 'What happened on the call?' : picked.note_required ? 'Note (required for this outcome)' : 'Note (optional)'} autoFocus={picked === other} aria-label="Note" required={picked.note_required} />
        {!closes && picked.followup !== 'none' && (
          <div className="text-sm">
            <span className="label">{picked.followup === 'user' ? `Call back at (required, ${timezone})` : `Next follow-up (${timezone}); leave empty to use the system schedule`}</span>
            <DatePicker name="followup" time min="today" className="sm:w-72" required={picked.followup === 'user'} />
          </div>
        )}
        {closes && <p className="rounded-[var(--radius-control)] bg-danger-soft px-3 py-2 text-[13px] text-danger">This closes the lead as Dead with reason “{picked.name}”.</p>}
        {picked.sentiment === 'positive' && <p className="rounded-[var(--radius-control)] bg-ok-soft px-3 py-2 text-[13px] text-ok">{picked.effect === 'to_enrolled' ? 'This marks the lead as Enrolled and closes its follow-ups.' : 'Good. The lead moves forward and the next follow-up is set for you.'}</p>}
        <button className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save outcome'}</button>
      </>}
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      {state?.ok && !picked && <p role="status" className="text-sm text-ok">{state.ok}</p>}
    </form>
  )
}
