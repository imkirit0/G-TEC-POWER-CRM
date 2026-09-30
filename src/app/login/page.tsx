'use client'
import { useActionState } from 'react'
import { Lockup } from '@/components/logo.tsx'
import { loginAction } from './actions.ts'

export default function LoginPage() {
  const [error, action, pending] = useActionState(loginAction, null)
  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(420px,1fr)]">
      <BrandPanel />
      <div className="grid min-h-dvh place-items-center px-4 py-10 lg:min-h-0" style={{ background: 'radial-gradient(60% 50% at 50% 0%, #e6eef8 0%, #f4f5f8 70%)' }}>
        <div className="w-full max-w-[380px]">
          <div className="mb-6 lg:hidden"><Lockup /></div>
          <form action={action} className="float overflow-hidden">
            <div className="brand-stripe h-1" />
            <div className="p-6">
              <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-none text-ink">Sign in</h1>
              <p className="mt-1.5 text-[13px] text-muted">Use your centre code, username and password.</p>
              <div className="mt-5 space-y-4">
                <div><label className="label" htmlFor="code">Centre code</label><input id="code" name="code" className="input uppercase" placeholder="EKM-07" autoCapitalize="characters" autoComplete="organization" aria-describedby="code-hint" /><p id="code-hint" className="mt-1.5 text-[12px] text-muted">HQ users leave this blank. ASOs and Area Managers use the district code.</p></div>
                <div><label className="label" htmlFor="username">Username</label><input id="username" name="username" className="input" required autoComplete="username" autoCapitalize="none" /></div>
                <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" className="input" required autoComplete="current-password" /></div>
              </div>
              {error && <p role="alert" className="mt-4 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
              <button className="btn btn-primary mt-5 h-10 w-full text-[14px]" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
            </div>
          </form>
          <p className="mt-4 text-center text-[12px] text-faint">Private system. Every sign-in is recorded.</p>
        </div>
      </div>
    </main>
  )
}

// Desktop-only brand side: navy-to-G-TEC-blue field, the cap-red swoosh echoed large behind the copy.
function BrandPanel() {
  return <section className="rail relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12" style={{ background: 'radial-gradient(120% 90% at 0% 0%, #0a5bb0 0%, #014282 38%, #0b2344 100%)' }}>
    <svg viewBox="0 0 400 400" className="pointer-events-none absolute -right-40 -bottom-40 h-[640px] w-[640px] opacity-[0.16]" aria-hidden="true"><path d="M330 120A160 160 0 1 0 345 280" fill="none" stroke="#e31e25" strokeWidth="26" strokeLinecap="round" /></svg>
    <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} aria-hidden="true" />
    <p className="wordmark relative text-[15px] tracking-[0.12em] text-white/70">Power <span className="text-accent">CRM</span></p>
    <div className="relative max-w-md">
      <img src="/gtec-logo-clear.png" alt="G-TEC Education" className="mb-10 h-28 w-auto drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)]" />
      <h2 className="wordmark text-[52px] text-white">Every enquiry.<br /><span className="text-accent">Every centre.</span></h2>
      <p className="mt-5 text-[15px] leading-relaxed text-white/70">One pipeline for G-TEC Education, from the first Facebook lead to the enrolment receipt, across every centre and district.</p>
      <ul className="mt-8 space-y-3 text-[13.5px] text-white/85">
        {['Leads land and route to the right centre in seconds', 'SLA timers so no student waits for a call back', 'Follow-ups, WhatsApp and payments on one screen'].map((t) => <li key={t} className="flex items-center gap-3"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}
      </ul>
    </div>
    <p className="relative text-[12px] text-white/45">© G-TEC Education</p>
  </section>
}
