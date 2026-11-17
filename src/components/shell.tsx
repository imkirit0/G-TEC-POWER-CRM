'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { I } from './icons.tsx'
import type { NAV } from '@/app/(app)/nav.ts'

type Item = (typeof NAV)[number]
const MENUS: [Item['group'], string][] = [['resources', 'Resources'], ['reporting', 'Reporting'], ['config', 'Configuration']]

// Top menu bar. Desktop: main screens inline, the rest in dropdown menus. Phones: one hamburger panel listing everything.
export function TopNav({ items, brand }: { items: Item[]; brand: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState<string | null>(null)   // a menu group, or 'all' for the phone panel
  useEffect(() => setOpen(null), [path])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [])
  const isCurrent = (href: string) => href === '/' ? path === '/' : path === href || (path.startsWith(href + '/') && href !== '/leads')
  const link = (n: Item) => <Link key={n.href} href={n.href} aria-current={isCurrent(n.href) ? 'page' : undefined} className="nav-item">{n.label}</Link>
  return <nav aria-label="Primary" className="flex min-w-0 items-center lg:flex-1">
    <button type="button" className="tray lg:hidden" aria-label="Menu" aria-expanded={!!open} onClick={() => setOpen(open ? null : 'all')}><I.menu className="h-5 w-5" /></button>
    {brand}
    {open && <div className="absolute inset-x-0 top-full h-dvh" onClick={() => setOpen(null)} />}
    <div className={`${open ? '' : 'hidden'} navbar absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-46px)] overflow-y-auto border-t border-white/10 p-2 lg:static lg:flex lg:max-h-none lg:overflow-visible lg:border-0 lg:p-0`}>
      {items.filter((n) => n.group === 'main').map(link)}
      {MENUS.map(([g, title]) => {
        const list = items.filter((n) => n.group === g); if (!list.length) return null
        const sections = [...new Set(list.map((n) => n.section ?? ''))]
        return <div key={g} className="lg:relative">
          <p className="nav-section lg:hidden">{title}</p>
          <button type="button" data-nav-group={g} className="nav-item hidden lg:flex" aria-haspopup="true" aria-expanded={open === g} data-active={list.some((n) => isCurrent(n.href))} onClick={() => setOpen(open === g ? null : g)}>{title}<I.caret className="h-3 w-3 opacity-70" /></button>
          <div className={`nav-menu ${open === g ? '' : 'lg:hidden'} ${sections.length > 2 ? 'lg:w-[38rem] lg:columns-3' : ''}`}>
            {sections.map((s) => <div key={s} className="break-inside-avoid lg:pb-1.5">{s && <p className="nav-section hidden lg:block">{s}</p>}{list.filter((n) => (n.section ?? '') === s).map(link)}</div>)}
          </div>
        </div>
      })}
    </div>
  </nav>
}

// A button that opens a small floating menu; closes on outside click, on choosing something, and on navigation.
export function Dropdown({ label, children, ...btn }: { label: React.ReactNode; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  useEffect(() => setOpen(false), [path])
  return <div className="relative">
    <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)} {...btn}>{label}</button>
    {open && <><div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
      <div className="float pop-in absolute right-0 top-full z-40 mt-1.5 w-60 p-1.5 text-[13px] text-ink-2" onClick={() => setOpen(false)}>{children}</div></>}
  </div>
}

// ⌘K: search leads by name or phone, or jump to a screen. No animation on open: it is a keyboard action used constantly.
export function CommandPalette({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [i, setI] = useState(0)
  const router = useRouter(), ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); setQ(''); setI(0) } if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (open) ref.current?.focus() }, [open])
  const nav = items.filter((n) => n.label.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
  const searchable = q.trim().length >= 2
  const options = [...(searchable ? [{ label: `Search leads for “${q.trim()}”`, href: `/leads?view=all&q=${encodeURIComponent(q.trim())}`, kind: 'search' as const }] : []), ...nav.map((n) => ({ label: n.label, href: n.href, kind: 'nav' as const }))]
  const go = (href: string) => { setOpen(false); router.push(href) }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="tray hidden bg-white/10 sm:inline-flex" aria-label="Search (⌘K)"><I.search className="h-4 w-4" /><span className="hidden w-28 text-left text-[12.5px] text-white/70 xl:block">Search…</span><kbd className="hidden rounded bg-white/15 px-1.5 font-mono text-[10.5px] text-white/80 md:block">⌘K</kbd></button>
  return <div className="fixed inset-0 z-40 flex items-start justify-center bg-ink/20 px-4 pt-[12vh]" onMouseDown={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Command palette">
    <div className="float w-full max-w-lg overflow-hidden" onMouseDown={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-2 border-b border-line px-3"><I.search className="h-4 w-4 text-faint" /><input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(x + 1, options.length - 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(x - 1, 0)) } if (e.key === 'Enter' && options[i]) go(options[i]!.href) }} className="h-11 w-full bg-transparent text-[14px] outline-none placeholder:text-faint" placeholder="Type a name, phone number or screen…" /></div>
      <ul className="max-h-80 overflow-y-auto p-1.5">{options.map((o, k) => <li key={o.href + k}><button type="button" onMouseEnter={() => setI(k)} onClick={() => go(o.href)} className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] ${k === i ? 'bg-brand-soft text-brand' : 'text-ink-2'}`}>{o.kind === 'search' ? <I.leads className="h-4 w-4" /> : <I.chevron className="h-4 w-4 text-faint" />}{o.label}</button></li>)}
        {options.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">Nothing matches.</li>}</ul>
      <div className="flex gap-3 border-t border-line px-3 py-1.5 text-[11px] text-faint"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></div>
    </div></div>
}
