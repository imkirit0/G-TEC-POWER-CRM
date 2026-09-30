// Official G-TEC Education artwork: public/gtec-logo.png (full logo), public/icon.png (square cap + G crop of it).
// The -clear variants have the blue tile keyed out so they blend into navy/blue backgrounds.
export function Mark({ className = 'h-8 w-8', clear }: { className?: string; clear?: boolean }) {
  return <img src={clear ? '/icon-clear.png' : '/icon.png'} alt="" className={`object-contain ${className}`} aria-hidden="true" />
}

// G-TEC logo + "POWER CRM" label. `dark` = on navy.
export function Lockup({ dark, sub }: { dark?: boolean; sub?: string }) {
  return <span className="flex min-w-0 items-center gap-3">
    {dark ? <img src="/gtec-logo-clear.png" alt="G-TEC Education" className="h-9 w-auto shrink-0" /> : <img src="/gtec-logo.png" alt="G-TEC Education" className="h-10 w-auto shrink-0 rounded-[6px] drop-shadow-sm" />}
    <span className="min-w-0 leading-tight">
      <span className={`wordmark block text-[19px] ${dark ? 'text-white' : 'text-brand'}`}>Power <span className="text-accent">CRM</span></span>
      {sub && <span className={`block truncate text-[11px] font-medium tracking-[0.04em] ${dark ? 'text-white/60' : 'text-muted'}`}>{sub}</span>}
    </span>
  </span>
}
