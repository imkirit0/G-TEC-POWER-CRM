'use client'
import { useEffect, useRef, useState } from 'react'
import { tutorialSeenAction } from '@/app/(app)/actions.ts'
import { I } from './icons.tsx'
import type { NAV } from '@/app/(app)/nav.ts'

// First-sign-in tutorial. One step per screen the user can actually open (the nav is already filtered by
// role and permission), so nobody is walked through a feature they do not have. A screen with no entry
// here still gets a step, just without detail: add its lines when you add the screen.
const GUIDE: Record<string, string[]> = {
  '/': [
    'Your starting point. It shows the work pipeline (New, Active, Interested, Enrolled, Closed), follow-ups due and overdue, and SLA breaches: leads not touched within 15 minutes or 24 hours.',
    'Workload shows how leads are spread across counsellors. HQ and district users see every centre side by side, plus marketing spend, cost per lead and return on ad spend for the last 30 days.',
    'Every number is a link. Click it to open the exact leads behind it.',
  ],
  '/leads': [
    'Every enquiry lives here. The tabs along the top are ready-made views: New, Not called yet, Call today, Missed follow-ups, No owner, Prospects, Interested, Customers and Closed.',
    'Use Filter to narrow by owner, source, centre or date, and save a filter you use often as your own view.',
    'Click a lead to open its drawer. From there you log a call outcome (the next follow-up is set for you), open WhatsApp, add students, edit the contact, assign or transfer the lead, and read its full journey.',
    'New lead adds one by hand: start with the phone number and the system checks for an existing lead before creating a duplicate.',
    'Tick several leads to act on them together: assign, add a tag, add to a list, transfer or export, depending on your permissions.',
  ],
  '/opportunities': [
    'A deal is one student moving towards enrolment. See deals as a Kanban board with a total per stage, or as a table.',
    'Marking a deal Won closes the lead as Enrolled. Marking it Lost asks for a reason.',
  ],
  '/todos': [
    'Your follow-ups and tasks in four columns: Due Today, Follow-up Today, Upcoming and Overdue.',
    'A filled dot is something a person set; a hollow dot was set by the system. Switch between Mine and Everyone I can see.',
  ],
  '/engagements': [
    'All calls, messages and other activity across leads for the period you choose, with an hour-by-hour chart of when the team is most active. Times are shown in IST.',
  ],
  '/conversations': [
    'WhatsApp chats with parents. Lead Inbox holds your own conversations; Team Inbox holds every conversation you are allowed to see.',
    'Pick a conversation to read and reply. Outside WhatsApp\'s 24-hour window only an approved template can be sent.',
  ],
  '/catalogue': ['Every G-TEC course grouped by programme, with prices per currency and region. Use it to quote the right course and price.'],
  '/lists': [
    'Groups of leads. A static list keeps fixed members; a dynamic list is a saved filter that refreshes itself every 10 minutes.',
    'Uploads, Facebook pages and forms create their own lists automatically.',
  ],
  '/reports': [
    'Four reports: Funnel, Centre leaderboard, Activity and Campaigns. Filter by centre and by created or closed date.',
    'Every number opens the leads behind it, so you can go from a figure straight to the people.',
  ],
  '/exports': ['Download leads as a file. Start an export from the Leads screen, then collect it here. Every export is recorded in the logs with its filters and row count.'],
  '/integrations': [
    'Connect the places leads come from and go to: Facebook pages (Meta Lead Ads), website forms, Google Ads lead forms, a WhatsApp number, a payment gateway and outbound webhooks.',
    'API keys and secrets are shown once when created, so copy them straight away. If a connection says Reconnect, leads from it have stopped arriving until you do.',
  ],
  '/admin/districts': ['The districts your centres are grouped under. Create one, or switch one on or off.'],
  '/admin/centres': [
    'Each centre with its code, district, timezone and Center Director.',
    'Per centre you choose whether counsellors see all centre leads or only their own, and whether new leads go to the Center Director or are shared round-robin among counsellors.',
    'View as opens a centre exactly as its staff see it, read-only. Every action taken that way is audited.',
  ],
  '/admin/users': [
    'Create logins for HQ, district and centre staff, and set each person\'s role.',
    'A new user gets a temporary password and is asked to change it at first sign-in. You can also edit details, reset a password, or deactivate or delete a user.',
  ],
  '/admin/permissions': ['Tick what each role is allowed to do. Changes apply immediately and are audited. Superadmin can do everything and is not listed.'],
  '/admin/config': [
    'The rules leads follow: call dispositions and what each one does, lifecycle labels, deal stages, the first-touch SLA, working days and the follow-up cadence.',
    'Also the cross-centre duplicate policy: first touch wins, or HQ decides each case.',
  ],
  '/admin/routing': ['Decides who receives leads from HQ sources. The first matching rule in priority order wins, then the fallback owner; otherwise the lead waits in the HQ pool. Leads from a centre\'s own sources need no rule.'],
  '/admin/automation': ['Rules of the form "when this happens, and these conditions hold, do that". Rules made by HQ apply to every centre. Every run is written on the lead\'s timeline.'],
  '/admin/templates': ['WhatsApp message templates with variables such as {{1}} and {{2}}. Only approved templates can be used in broadcasts or outside the 24-hour window.'],
  '/admin/broadcasts': ['Send an approved template to a whole list. Do Not Contact numbers and opt-outs are skipped automatically.'],
  '/admin/properties': ['Add your own fields to a lead: text, number, date, option, multi-option or phone. A field can depend on another, such as Country, then State, then City.'],
  '/admin/payouts': ['Enrolments and revenue credited to each centre per month, with the commission rule applied.'],
  '/admin/conflicts': ['When two centres hold the same parent, decide here who gets the credit: the first centre, the second, or shared.'],
  '/admin/inbound': ['Every lead from every source is stored here before it is processed (last 30 days). If one failed, this is where you find it and replay it.'],
  '/admin/health': ['Queues, failed jobs, integration status and whether the background worker is running. Each number links to the screen that fixes it.'],
  '/admin/dnc': ['Numbers that must never be contacted. They are rejected from every source, for every centre.'],
  '/admin/migration': ['Bring in an export from Salesmax. Running the same file twice creates no duplicates.'],
  '/admin/audit': ['Who did what and when. Lead activity covers work on leads; System log covers sign-ins, settings and exports.'],
  '/leads/import': ['Upload a spreadsheet of leads. Rows go through the same duplicate and Do Not Contact checks as every other lead, and you can watch progress row by row.'],
}

type Item = (typeof NAV)[number]
export function Tour({ items, seen, name }: { items: Item[]; seen: boolean; name: string }) {
  const steps: { title: string; icon: keyof typeof I; points: string[] }[] = [
    { title: `Welcome, ${name.split(/\s+/)[0]}`, icon: 'spark', points: [
      'This short tour explains each screen you have access to. Use Next to go in order, or pick any topic from the list.',
      'It opens by itself only this once. To see it again at any time, press Tutorial at the top of the screen.',
    ] },
    ...items.map((n) => ({ title: n.label, icon: n.icon, points: GUIDE[n.href] ?? [`Open ${n.label} from the menu.`] })),
    { title: 'Search and alerts', icon: 'search', points: [
      'Press Ctrl+K (⌘K on a Mac) or use the search box at the top to find a lead by name or phone number, or to jump to any screen.',
      'Alerts, the bell at the top, collects SLA breaches, new leads, repeat enquiries, payments and automation notices meant for you.',
    ] },
    { title: 'Your account', icon: 'users', points: [
      'Click your name at the bottom of the menu to change your password. If you were given a temporary password, change it now.',
      'You can also switch on two-factor authentication there for a second check at sign-in.',
    ] },
  ]
  const [at, setAt] = useState(0)
  const ref = useRef<HTMLDialogElement>(null)
  // Opens by itself until users.tutorial_seen_at is stamped, which happens the first time it is closed.
  useEffect(() => { if (!seen) ref.current?.showModal() }, [seen])
  const step = steps[at]!, Icon = I[step.icon], last = at === steps.length - 1
  return <>
    <button type="button" onClick={() => { setAt(0); ref.current?.showModal() }} className="btn btn-ghost h-8 gap-1.5 px-2" aria-label="Open the tutorial"><I.help className="h-4 w-4" /><span className="hidden sm:inline">Tutorial</span></button>
    <dialog ref={ref} onClose={() => { if (!seen) void tutorialSeenAction() }} aria-labelledby="tour-title" className="float m-auto w-[min(46rem,calc(100vw-2rem))] overflow-hidden p-0 text-ink backdrop:bg-ink/30">
      <div className="grid max-h-[min(34rem,calc(100dvh-2rem))] sm:grid-cols-[13rem_1fr]">
        <ol className="hidden overflow-y-auto border-r border-line bg-sunken p-2 sm:block">{steps.map((s, k) => <li key={k}><button type="button" onClick={() => setAt(k)} aria-current={k === at ? 'step' : undefined} className={`w-full truncate rounded-md px-2.5 py-1.5 text-left text-[12.5px] ${k === at ? 'bg-brand-soft font-medium text-brand' : 'text-ink-2 hover:bg-surface'}`}>{s.title}</button></li>)}</ol>
        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            <p className="text-[11.5px] font-medium text-faint">Step {at + 1} of {steps.length}</p>
            <h2 id="tour-title" className="mt-2 flex items-center gap-2.5 text-[19px] font-semibold leading-tight"><span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><Icon className="h-4.5 w-4.5" /></span>{step.title}</h2>
            <ul className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-ink-2">{step.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
          <div className="flex items-center gap-2 border-t border-line px-5 py-3 sm:px-6">
            <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost mr-auto h-8">{last ? 'Close' : 'Skip'}</button>
            <button type="button" onClick={() => setAt(at - 1)} disabled={at === 0} className="btn btn-quiet h-8">Back</button>
            <button type="button" onClick={() => last ? ref.current?.close() : setAt(at + 1)} className="btn btn-primary h-8">{last ? 'Done' : 'Next'}</button>
          </div>
        </div>
      </div>
    </dialog>
  </>
}
