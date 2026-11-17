'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { tutorialSeenAction } from '@/app/(app)/actions.ts'
import { I } from './icons.tsx'
import type { NAV } from '@/app/(app)/nav.ts'

// First-sign-in walkthrough, game-tutorial style: it opens each screen the user can reach (the nav is already
// filtered by role and permission), dims everything, lights up one area at a time and explains it in a callout.
// ABOUT = what a screen is for. AREAS = the parts of that screen worth pointing at: [selector, title, text, optional].
// Selectors may list fallbacks with " || ". An optional area that is not on the page (no permission) is skipped.
// A screen with no AREAS is lit as a whole. Add lines here when you add a screen.
const ABOUT: Record<string, string> = {
  '/': 'Your home screen. The bar along the top is how you move around: click a name to open that screen. Resources, Reporting and Configuration open a menu with more screens. The one you are on is lit.',
  '/leads': 'Every enquiry lives here. This is where most of the day\'s work happens.',
  '/opportunities': 'A deal is one student moving towards enrolment. This screen tracks every deal.',
  '/todos': 'Your follow-ups and tasks, so nothing you promised a parent is forgotten.',
  '/engagements': 'All calls, messages and other activity across leads for the period you choose, with an hour-by-hour chart of when the team is most active. Times are shown in IST.',
  '/conversations': 'WhatsApp chats with parents, inside the CRM.',
  '/catalogue': 'Every G-TEC course grouped by programme, with prices per currency and region. Use it to quote the right course and price.',
  '/lists': 'Groups of leads. A static list keeps fixed members; a dynamic list is a saved filter that refreshes itself every 10 minutes. Uploads, Facebook pages and forms create their own lists automatically.',
  '/reports': 'Numbers on how leads move from enquiry to enrolment.',
  '/exports': 'Download leads as a file. Start an export from the Leads screen, then collect it here. Every export is recorded in the logs with its filters and row count.',
  '/integrations': 'Connect the places leads come from and go to: Facebook pages, website forms, Google Ads lead forms, a WhatsApp number, a payment gateway and outbound webhooks. Keys and secrets are shown once, so copy them straight away. If a connection says Reconnect, its leads have stopped arriving until you do.',
  '/admin/districts': 'The districts your centres are grouped under. Create one, or switch one on or off.',
  '/admin/centres': 'Each centre with its code, district, timezone and Center Director. Per centre you choose whether counsellors see all centre leads or only their own, and whether new leads go to the Center Director or round-robin among counsellors. View as opens a centre exactly as its staff see it, read-only.',
  '/admin/users': 'Create logins for HQ, district and centre staff and set each person\'s role. A new user gets a temporary password and must change it at first sign-in. Use Edit on a row to change details, reset a password, or deactivate or delete the user.',
  '/admin/permissions': 'Tick what each role is allowed to do. Changes apply immediately and are audited. Superadmin can do everything and is not listed.',
  '/admin/config': 'The rules leads follow: call dispositions and what each one does, lifecycle labels, deal stages, the first-touch SLA, working days, the follow-up cadence, and the cross-centre duplicate policy.',
  '/admin/routing': 'Decides who receives leads from HQ sources. The first matching rule in priority order wins, then the fallback owner; otherwise the lead waits in the HQ pool. Leads from a centre\'s own sources need no rule.',
  '/admin/automation': 'Rules of the form "when this happens, and these conditions hold, do that". Rules made by HQ apply to every centre. Every run is written on the lead\'s timeline.',
  '/admin/templates': 'WhatsApp message templates with variables such as {{1}} and {{2}}. Only approved templates can be used in broadcasts or outside the 24-hour window.',
  '/admin/broadcasts': 'Send an approved template to a whole list. Do Not Contact numbers and opt-outs are skipped automatically.',
  '/admin/properties': 'Add your own fields to a lead: text, number, date, option, multi-option or phone. A field can depend on another, such as Country, then State, then City.',
  '/admin/payouts': 'Enrolments and revenue credited to each centre per month, with the commission rule applied.',
  '/admin/conflicts': 'When two centres hold the same parent, decide here who gets the credit: the first centre, the second, or shared.',
  '/admin/inbound': 'Every lead from every source is stored here before it is processed (last 30 days). If one failed, this is where you find it and replay it.',
  '/admin/health': 'Queues, failed jobs, integration status and whether the background worker is running. Each number links to the screen that fixes it.',
  '/admin/dnc': 'Numbers that must never be contacted. They are rejected from every source, for every centre.',
  '/admin/migration': 'Bring in an export from Salesmax. Running the same file twice creates no duplicates.',
  '/admin/audit': 'Who did what and when. Lead activity covers work on leads; System log covers sign-ins, settings and exports.',
  '/leads/import': 'Upload a spreadsheet of leads. Rows go through the same duplicate and Do Not Contact checks as every other lead, and you can watch progress row by row.',
}
const ACTIONS = '#main header > div + div'   // the buttons beside a page title
const AREAS: Record<string, [sel: string, title: string, text: string, optional?: boolean][]> = {
  '/': [
    ['[data-tour="due"]', 'Start here each morning', 'How many follow-ups are due today, and how many you have missed. Click either button to open exactly those leads and start calling.'],
    ['[data-tour="kpis"]', 'The headline numbers', 'Total leads, today\'s new ones, and how many are active, interested and enrolled. Every number is a link: click it to see the leads behind it.'],
    ['[data-tour="sla"]', 'Speed of response', 'Leads nobody has touched yet, and leads that were not called within 15 minutes or 24 hours. Red means someone is waiting: click the number and call them.'],
    ['[data-tour="work"]', 'Work pipeline', 'What needs doing now: newly assigned leads, repeat enquiries, follow-ups due, overdue ones, and leads with no owner.'],
    ['[data-tour="marketing"]', 'Marketing, last 30 days', 'Ad spend, leads received, cost per lead and return on ad spend. Click through for the campaign report.'],
    ['[data-tour="team"]', 'Team and connections', 'Workload shows each counsellor\'s open and overdue leads, and flags who is overloaded and who needs more. Integrations shows whether your lead sources are connected and healthy.'],
  ],
  '/leads': [
    ['nav[aria-label="Smart views"]', 'Ready-made views', 'One click filters the list: New, Not called yet, Call today, Missed follow-ups, No owner, Prospects, Interested, Customers and Closed. Start your day on Call today.'],
    ['[data-tour="search"]', 'Search and filter', 'Type a name or phone number and press Enter. Filters narrows the list by owner, source or date; each active filter shows in the box and its × removes it. Favorites holds the filters you saved as your own views, and the advanced filter builder.'],
    ['#main tbody tr:first-child || #main table', 'One row, one lead', 'Click the name to open the lead. There you log the call outcome (the next follow-up is set for you), open WhatsApp, add students, edit the contact, assign or transfer the lead, and read its full history.'],
    ['#main tbody tr:first-child td:first-child || #main thead th:first-child', 'Work on many at once', 'Tick the boxes to select several leads, then choose an action for all of them: assign, add a tag, add to a list, transfer or export, depending on your permissions.'],
    ['a[href="/leads/new"]', 'Add a lead by hand', 'For a walk-in or a phone enquiry. Start with the phone number: the system checks for an existing lead first, so you never create a duplicate.', true],
    ['#main a[href="/leads/import"]', 'Add many leads at once', 'Have a spreadsheet of enquiries from an event, a school visit or an old system? Import uploads the whole file in one go instead of typing each lead. The Data import screen later in this walkthrough shows how.', true],
  ],
  '/leads/import': [
    ['#main form.panel', '1. Choose your file', 'Pick a CSV or Excel (.xlsx) file with the column names in the first row, up to 20,000 rows. Only a phone number column is required. HQ users also choose which centre the leads go to. Then press Upload and map columns.', true],
    ['#main form.panel || #main section.panel', '2. Match your columns', 'Next you see the first five rows of your file and a dropdown for each lead field: phone, contact name, email, city, state, student name, class, stream and school. The system guesses the matching column; correct any it got wrong, or choose "Don\'t import" to leave one out. Then press Validate and import.'],
    ['#main section.panel', '3. Watch it and check the result', 'Every upload is listed here with a progress bar; the import runs in the background, so you can keep working. Click a file name to see how many rows were a Success, Duplicate, Do Not Contact or Invalid. Rejected rows are reported, never imported. View imported leads opens the new leads, which are also saved as their own list. A file that says Needs mapping is waiting for step 2.'],
  ],
  '/opportunities': [
    [ACTIONS, 'Board or table', 'Switch between a Kanban board and a table, and between open and closed deals.'],
    ['#main section', 'One column per stage', 'Each card is a deal, with the total value of the stage at the top. Pick a new stage on a card and press Move. Won closes the lead as Enrolled; Lost asks for a reason.'],
  ],
  '/todos': [
    [ACTIONS, 'Yours or everyone\'s', 'Mine shows your own tasks. Everyone I can see shows the team\'s.'],
    ['#main .grid', 'Four columns by urgency', 'Due Today, Follow-up Today, Upcoming and Overdue. Use the phone button to call, and Done to tick a task off. A filled dot was set by a person; a hollow dot was set by the system.'],
  ],
  '/conversations': [
    [ACTIONS, 'Two inboxes', 'Lead Inbox holds your own conversations. Team Inbox holds every conversation you are allowed to see.'],
    ['#main ul.panel', 'Pick a chat', 'Click a conversation to read and reply on the right. Each one shows the hours left in WhatsApp\'s 24-hour window; after that only an approved template can be sent.'],
  ],
  '/reports': [
    [ACTIONS, 'Four reports', 'Funnel, Centre leaderboard, Activity and Campaigns.'],
    ['#main form.panel', 'Choose what to count', 'Pick the centre and the date range, then press Apply.'],
    ['#main section.panel', 'Read the result', 'Every number opens the leads behind it, so you can go from a figure straight to the people.'],
  ],
}

type Item = (typeof NAV)[number]
type Step = { href?: string; sel?: string; title: string; text: string; opt?: boolean }
type View = { hole: { left: number; top: number; width: number; height: number } | null; left: number; top: number }

// Where the callout sits: beside a small target, else below, else above, else docked inside a screen-sized one.
function place(r: DOMRect | null, w: number, h: number): View {
  const vw = innerWidth, vh = innerHeight, g = 14, cl = (v: number, max: number) => Math.max(8, Math.min(v, max))
  if (!r) return { hole: null, left: (vw - w) / 2, top: (vh - h) / 2 }
  const left = Math.max(r.left - 6, 4), top = Math.max(r.top - 6, 4)
  const hole = { left, top, width: Math.min(r.right + 6, vw - 4) - left, height: Math.min(r.bottom + 6, vh - 4) - top }
  if (r.right + g + w <= vw - 8 && r.height < vh * 0.6 && r.width < vw * 0.5) return { hole, left: r.right + g, top: cl(r.top, vh - h - 8) }
  if (vh - r.bottom >= h + g + 8) return { hole, left: cl(r.left, vw - w - 8), top: r.bottom + g }
  if (r.top >= h + g + 8) return { hole, left: cl(r.left, vw - w - 8), top: r.top - g - h }
  return { hole, left: vw - w - 20, top: vh - h - 20 }
}

export function Tour({ items, seen, name }: { items: Item[]; seen: boolean; name: string }) {
  const starts: [number, string][] = []   // first step of each screen, for the "jump to" menu
  const steps: Step[] = [{ title: `Welcome, ${name.split(/\s+/)[0]}`, text: 'This walkthrough takes you through each screen you have access to. It lights up one area at a time and tells you what it is for and how to use it. Press Next to begin.' }]
  for (const n of items) {
    starts.push([steps.length, n.label])
    const about = ABOUT[n.href] ?? `This is ${n.label}.`, areas = AREAS[n.href]
    if (!areas) steps.push({ href: n.href, sel: '#main', title: n.label, text: about })
    else steps.push({ href: n.href, sel: `a.nav-item[href="${n.href}"] || [data-nav-group="${n.group}"]`, title: n.label, text: about }, ...areas.map(([sel, title, text, opt]) => ({ href: n.href, sel, title, text, opt })))
  }
  starts.push([steps.length, 'Search, alerts, account'])
  steps.push(
    { sel: 'button[aria-label^="Search"]', title: 'Find anything fast', text: 'Press Ctrl+K (⌘K on a Mac), or click the search button at the top right, to find a lead by name or phone number or to jump to any screen.' },
    { sel: 'header a[href="/notifications"]', title: 'Alerts', text: 'SLA breaches, new leads, repeat enquiries, payments and automation notices meant for you. The red badge is how many you have not read.' },
    { sel: '[data-tour="account"]', title: 'Your account', text: 'Click your initials at the top right to change your password or switch on two-factor authentication. If you were given a temporary password, change it now.' },
    { sel: 'button[aria-label="Open the tutorial"]', title: 'Watch this again', text: 'That is everything. This walkthrough opens by itself only once; press Tutorial here whenever you want to replay it.' },
  )

  const path = usePathname(), router = useRouter()
  const [at, setAt] = useState<number | null>(null), [view, setView] = useState<View | null>(null)
  const tip = useRef<HTMLDivElement>(null), dir = useRef(1), from = useRef('/')
  const open = () => { from.current = path; dir.current = 1; setAt(0) }
  const close = () => { setAt(null); setView(null); if (!seen) void tutorialSeenAction(); if (path !== from.current) router.push(from.current) }
  const go = (d: number) => { dir.current = d; setAt((a) => a === null ? a : a + d < 0 ? a : a + d >= steps.length ? a : a + d) }
  const step = at === null ? null : steps[at]!, last = at === steps.length - 1

  // Opens by itself until users.tutorial_seen_at is stamped, which happens the first time it is closed.
  useEffect(() => { if (!seen) open() }, [seen])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (at === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  })
  // Go to the step's screen, then follow its target every frame: it survives scrolling, resizing and late-loading data.
  useEffect(() => {
    if (!step) return
    const here = !step.href || path === step.href
    if (!here) router.push(step.href!)   // until it arrives the callout waits in the centre, nothing lit
    let raf = 0, scrolled = false, misses = 0, was = ''
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const busy = !!document.querySelector('#main [aria-busy]')   // loading.tsx skeleton: the real page is not here yet
      let el: Element | undefined
      if (here && !busy && step.sel) for (const q of step.sel.split(' || ')) if ((el = [...document.querySelectorAll(q)].find((e) => e.getClientRects().length))) break
      if (!el && here && !busy && step.opt && ++misses > 30) { cancelAnimationFrame(raf); go(dir.current); return }
      if (el && !scrolled) { scrolled = true; el.scrollIntoView({ block: el.clientHeight > innerHeight * 0.7 ? 'start' : 'center', inline: 'center' }) }
      const v = place(el?.getBoundingClientRect() ?? null, tip.current?.offsetWidth ?? 0, tip.current?.offsetHeight ?? 0), key = JSON.stringify(v)
      if (key !== was) { was = key; setView(v) }
    }
    tick(); return () => cancelAnimationFrame(raf)
  }, [at, path])   // eslint-disable-line react-hooks/exhaustive-deps

  return <>
    <button type="button" onClick={open} className="tray" aria-label="Open the tutorial"><I.help className="h-4 w-4" /><span className="hidden xl:inline">Tutorial</span></button>
    {/* portalled to <body>: the header's backdrop-blur would otherwise trap position:fixed inside the header */}
    {step && createPortal(<div role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* blocks clicks on the app while the tour runs; it is the dim itself until a target is found */}
      <div className={`fixed inset-0 z-50 ${view?.hole ? '' : 'bg-navy/60'}`} />
      {view?.hole && <div className="pointer-events-none fixed z-50 rounded-xl transition-all duration-200 motion-reduce:transition-none" style={{ ...view.hole, boxShadow: '0 0 0 2px #fff, 0 0 0 5px var(--color-accent), 0 0 0 9999px rgba(11,35,68,0.62)' }} />}
      <div ref={tip} className="float fixed z-50 w-[min(22rem,calc(100vw-1rem))] p-4 transition-[left,top] duration-200 motion-reduce:transition-none" style={view ? { left: view.left, top: view.top } : { left: 0, top: 0, visibility: 'hidden' }}>
        <div className="flex items-center gap-2 text-[11.5px] font-medium text-faint">
          <span>Step {at! + 1} of {steps.length}</span>
          <select aria-label="Jump to a screen" className="input ml-auto h-7 w-auto max-w-[11rem] py-0 text-[12px]" value={starts.findLast(([i]) => i <= at!)?.[0] ?? 0} onChange={(e) => { dir.current = 1; setAt(Number(e.target.value)) }}>
            <option value={0}>Welcome</option>{starts.map(([i, label]) => <option key={i} value={i}>{label}</option>)}
          </select>
        </div>
        <h2 id="tour-title" className="mt-2 text-[16px] font-semibold leading-snug text-ink">{step.title}</h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={close} className="btn btn-ghost mr-auto h-8 px-2">{last ? 'Close' : 'Skip tutorial'}</button>
          <button type="button" onClick={() => go(-1)} disabled={at === 0} className="btn btn-quiet h-8">Back</button>
          <button key={at} autoFocus type="button" onClick={() => last ? close() : go(1)} className="btn btn-primary h-8">{last ? 'Done' : 'Next'}</button>
        </div>
      </div>
    </div>, document.body)}
  </>
}
