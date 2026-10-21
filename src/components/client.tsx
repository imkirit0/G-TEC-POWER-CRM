'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

// Timestamps are stored in UTC and shown in the viewer's timezone (PRD s13). The server renders in its own
// zone (UTC on Vercel) and hydration keeps that text, so re-render once mounted to format in the browser's zone.
export function LocalTime({ iso, dateOnly }: { iso: string; dateOnly?: boolean }) {
  const [, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const d = new Date(iso)
  return <time dateTime={iso} suppressHydrationWarning>{dateOnly ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time>
}

export function SelectAll({ name }: { name: string }) {
  return <input type="checkbox" aria-label="Select all on this page" onChange={(e) => {
    e.currentTarget.form?.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((c) => { c.checked = e.currentTarget.checked })
  }} />
}

// Import progress; re-fetches the server page every few seconds while rows are still waiting.
export function ImportProgress({ done, total }: { done: number; total: number }) {
  const router = useRouter()
  useEffect(() => {
    if (done >= total) return
    const t = setInterval(() => router.refresh(), 3000)
    return () => clearInterval(t)
  }, [done, total, router])
  return <span className="flex items-center gap-2 text-xs tabular-nums text-muted">
    <progress value={done} max={total} className="h-2 w-28 accent-brand" aria-label="Import progress" />{done}/{total}
  </span>
}

// Esc closes the drawer; focus moves into it on open (keyboard users).
export function DrawerKeys({ closeHref }: { closeHref: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    ref.current?.parentElement?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') window.location.assign(closeHref) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeHref])
  return <span ref={ref} hidden />
}
