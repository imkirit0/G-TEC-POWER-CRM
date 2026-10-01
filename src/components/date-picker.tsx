'use client'
import { useEffect, useRef, useState } from 'react'
import { I } from './icons.tsx'

// Drop-in for <input type="date"> / <input type="datetime-local">: the browser's own popup can't be styled, so this
// draws the calendar in the app's look. It submits the same value format ("2026-10-01" / "2026-10-01T16:30"),
// so server actions don't change. Times are in 15-minute steps.
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (v: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(v); return m ? new Date(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0)) : null }
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const TIMES = Array.from({ length: 96 }, (_, i) => `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`)
const label12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${(h! % 12) || 12}:${pad(m!)} ${h! < 12 ? 'AM' : 'PM'}` }

export function DatePicker({ name, time, defaultValue = '', required, min, placeholder, className = '', 'aria-label': ariaLabel }: {
  name: string; time?: boolean; defaultValue?: string; required?: boolean; min?: 'today'; placeholder?: string; className?: string; 'aria-label'?: string
}) {
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const sel = parse(value)
  const [view, setView] = useState(() => { const d = sel ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const root = useRef<HTMLDivElement>(null)
  const today = ymd(new Date())

  useEffect(() => {   // a form reset (React does one after a successful action) restores the default
    const form = root.current?.closest('form'); const r = () => setValue(defaultValue)
    form?.addEventListener('reset', r); return () => form?.removeEventListener('reset', r)
  }, [defaultValue])
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); root.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])

  const t = value.slice(11, 16) || '10:00'
  const pick = (day: string, at = t) => setValue(time ? `${day}T${at}` : day)
  const toggle = () => {
    if (!open) {
      const r = root.current!.getBoundingClientRect(); setAlignRight(r.left + 300 > window.innerWidth)
      const d = sel ?? new Date(); setView(new Date(d.getFullYear(), d.getMonth(), 1))
    }
    setOpen(!open)
  }
  const preset = (days: number, at: string) => { const d = new Date(); d.setDate(d.getDate() + days); pick(ymd(d), at); setOpen(false) }
  const soon = () => { const d = new Date(Date.now() + 60 * 60e3); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0); setValue(`${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`); setOpen(false) }

  const start = (view.getDay() + 6) % 7      // Monday first
  const cells = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i - start + 1))
  const shown = sel ? sel.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: sel.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) + (time ? ` · ${label12(t)}` : '') : ''

  return (
    <div ref={root} className={`relative ${className}`}>
      <button type="button" onClick={toggle} aria-haspopup="dialog" aria-expanded={open} aria-label={ariaLabel ? `${ariaLabel}${shown ? `: ${shown}` : ''}` : undefined}
        className="input flex items-center gap-2 text-left">
        <I.calendar className="h-4 w-4 shrink-0 text-faint" />
        <span className={`flex-1 truncate ${shown ? 'tabular-nums' : 'text-faint'}`}>{shown || placeholder || (time ? 'Pick date & time' : 'Pick a date')}</span>
        {value && !required && <span role="button" tabIndex={-1} aria-label="Clear" onClick={(e) => { e.stopPropagation(); setValue('') }} className="-mr-1 rounded p-0.5 text-faint hover:bg-sunken hover:text-ink"><I.close className="h-3.5 w-3.5" /></span>}
      </button>
      {/* real input carries the value and the browser's required check */}
      <input name={name} value={value} required={required} onChange={() => {}} tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0" />
      {open && (
        <div role="dialog" aria-label={ariaLabel ?? 'Choose date'} className={`float absolute z-50 mt-1.5 w-[296px] p-3 ${alignRight ? 'right-0' : 'left-0'}`}>
          {time && <div className="mb-3 flex flex-wrap gap-1">
            <button type="button" onClick={soon} className="chip-btn">In 1 hour</button>
            <button type="button" onClick={() => preset(0, '17:00')} className="chip-btn">Today 5 PM</button>
            <button type="button" onClick={() => preset(1, '10:00')} className="chip-btn">Tomorrow 10 AM</button>
            <button type="button" onClick={() => preset(3, '10:00')} className="chip-btn">In 3 days</button>
            <button type="button" onClick={() => preset(7, '10:00')} className="chip-btn">Next week</button>
          </div>}
          <div className="mb-2 flex items-center justify-between">
            <span className="pl-1 text-[13.5px] font-semibold text-ink">{view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
            <div className="flex gap-0.5">
              <button type="button" aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"><I.chevron className="h-4 w-4 rotate-180" /></button>
              <button type="button" aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"><I.chevron className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center">
            {WEEK.map((w) => <span key={w} className="pb-1 text-[11px] font-medium uppercase tracking-[0.04em] text-faint">{w}</span>)}
            {cells.map((d) => {
              const k = ymd(d), isSel = !!sel && k === ymd(sel), out = d.getMonth() !== view.getMonth(), past = min === 'today' && k < today
              return (
                <button key={k} type="button" disabled={past} aria-pressed={isSel} aria-label={d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  onClick={() => { pick(k); if (!time) setOpen(false) }}
                  className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-[13px] tabular-nums transition-colors duration-100
                    ${isSel ? 'bg-brand font-semibold text-white shadow-sm' : k === today ? 'font-semibold text-brand ring-1 ring-inset ring-brand/40 hover:bg-brand-soft' : out ? 'text-faint hover:bg-sunken' : 'text-ink-2 hover:bg-sunken'}
                    disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent`}>{d.getDate()}</button>
              )
            })}
          </div>
          {time && <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
            <I.clock className="h-4 w-4 text-faint" />
            <select aria-label="Time" value={t} onChange={(e) => pick(value.slice(0, 10) || today, e.target.value)} className="input h-8 flex-1">
              {TIMES.map((x) => <option key={x} value={x}>{label12(x)}</option>)}
            </select>
          </div>}
          <div className="mt-3 flex items-center justify-between">
            <button type="button" onClick={() => { setValue(''); setOpen(false) }} className="text-[12.5px] font-medium text-muted hover:text-ink">Clear</button>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => { pick(today); setView(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); if (!time) setOpen(false) }} className="btn btn-quiet h-7 px-2.5 text-[12.5px]">Today</button>
              {time && <button type="button" onClick={() => setOpen(false)} className="btn btn-primary h-7 px-3 text-[12.5px]">Done</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
