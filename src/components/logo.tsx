// G-TEC Education mark: blue tile, cap-red mortarboard and swoosh, white G. Same drawing as public/icon.svg.
export function Mark({ className = 'h-8 w-8' }: { className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#014282" />
    <path d="M46.5 27A17 17 0 1 0 48 45" fill="none" stroke="#e31e25" strokeWidth="4" strokeLinecap="round" />
    <path d="M17 17.5 32 11l15 6.5-15 6.5z" fill="#e31e25" />
    <path d="M23 20.5v5.5c5.5 3 12.5 3 18 0v-5.5L32 24.5z" fill="#b9151b" />
    <path d="M45 18.5v7" stroke="#e31e25" strokeWidth="1.6" strokeLinecap="round" />
    <text x="32" y="48.5" textAnchor="middle" fontFamily="var(--font-saira), Arial Narrow, system-ui, sans-serif" fontSize="24" fontWeight="800" fill="#fff">G</text>
  </svg>
}

// Mark + "G-TEC / POWER CRM" wordmark. `dark` = on navy.
export function Lockup({ dark, sub }: { dark?: boolean; sub?: string }) {
  return <span className="flex min-w-0 items-center gap-2.5">
    <Mark className="h-9 w-9 shrink-0 drop-shadow-sm" />
    <span className="min-w-0 leading-tight">
      <span className={`wordmark block text-[19px] ${dark ? 'text-white' : 'text-brand'}`}>G-TEC <span className="text-accent">Power</span></span>
      <span className={`block truncate text-[11px] font-medium tracking-[0.04em] ${dark ? 'text-white/60' : 'text-muted'}`}>{sub ?? 'CRM · G-TEC Education'}</span>
    </span>
  </span>
}
