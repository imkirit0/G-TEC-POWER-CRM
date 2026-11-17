import Link from 'next/link'
import { I } from '@/components/icons.tsx'
import { Pwa } from '@/components/pwa.tsx'
import { CommandPalette, Dropdown, TopNav } from '@/components/shell.tsx'
import { Tour } from '@/components/tour.tsx'
import { ROLE_LABEL } from '@/lib/db.ts'
import { perms, requireClaims, tenant } from '@/lib/session.ts'
import { impersonateAction, logoutAction } from './actions.ts'
import { NAV } from './nav.ts'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const claims = await requireClaims()
  const { scope, nav, unread, roleLabel, tourSeen } = await tenant(async (db) => {
    const keys = [...new Set(NAV.map((n) => n.perm).filter((k): k is string => !!k))]
    const p = await perms(db, keys)
    const { rows: [s] } = await db.query<{ label: string }>(`select coalesce((select code || ' · ' || name from centres where id = app.centre_id()), (select code || ' · ' || name from districts where id = app.district_id()), (select name from orgs where id = app.org_id())) as label`)
    const { rows: [u] } = await db.query<{ n: number; am: boolean; seen: boolean }>('select count(*)::int n, (select is_area_manager from users where id = app.uid()) am, (select tutorial_seen_at is not null from users where id = app.uid()) seen from notifications where read_at is null')
    return { scope: s?.label ?? '', unread: u!.n, tourSeen: u!.seen || claims.read_only, roleLabel: ROLE_LABEL[u!.am ? 'AREA_MANAGER' : claims.role], nav: NAV.filter((n) => (!n.perm || p[n.perm]) && (!n.roles || n.roles.includes(claims.role))) }
  })
  const initials = claims.display_name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('')
  return (
    <div className="min-h-dvh">
      <div className="sticky top-0 z-20">
        {claims.read_only && (
          <form action={impersonateAction} className="flex items-center justify-center gap-3 bg-warn px-4 py-1.5 text-[13px] font-medium text-white">
            <I.alert className="h-4 w-4" /><span>Viewing as {claims.impersonating_centre_code} (read-only). Every action is audited.</span>
            <button className="rounded border border-white/50 px-2 py-0.5 text-[12px] transition-colors hover:bg-white/10">Exit</button>
          </form>
        )}
        <header className="navbar relative flex h-[46px] items-center gap-1 px-2 lg:px-3">
          <TopNav items={nav} brand={<Link href="/" className="mr-1 flex shrink-0 items-center gap-2 px-2" aria-label="G-TEC POWER CRM home"><img src="/gtec-logo-clear.png" alt="G-TEC Education" className="h-7 w-auto" /><span className="wordmark hidden text-[16px] text-white xl:block">Power CRM</span></Link>} />
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <CommandPalette items={nav} />
            <Pwa />
            <Tour items={nav} seen={tourSeen} name={claims.display_name} />
            <Link href="/notifications" className="tray" aria-label={`${unread} unread notifications`}><I.bell className="h-4 w-4" />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[17px] rounded-full bg-accent px-1 text-center text-[10.5px] font-semibold leading-[17px] text-white">{unread}</span>}</Link>
            <Dropdown data-tour="account" aria-label="Account menu" className="tray px-1" label={<><span className="avatar h-7 w-7 bg-white/15 text-white" aria-hidden="true">{initials}</span><span className="hidden max-w-32 truncate 2xl:block">{claims.display_name}</span></>}>
              <div className="border-b border-line px-2.5 pb-2 pt-1 leading-tight"><p className="truncate font-medium text-ink">{claims.display_name}</p><p className="text-[12px] text-muted">{roleLabel}</p>{scope && <p className="mt-0.5 truncate text-[12px] text-muted">{scope}</p>}</div>
              <Link href="/account" className="mt-1 flex h-8 items-center gap-2 rounded px-2.5 hover:bg-sunken"><I.users className="h-4 w-4 text-faint" />My account</Link>
              <form action={logoutAction}><button className="flex h-8 w-full items-center gap-2 rounded px-2.5 hover:bg-sunken"><I.logout className="h-4 w-4 text-faint" />Sign out</button></form>
            </Dropdown>
          </div>
        </header>
      </div>
      <main id="main" className="p-4">
        {claims.must_change_password && <p className="mb-4 flex items-center gap-2 rounded-[var(--radius-control)] bg-warn-soft px-3 py-2 text-[13px] text-warn"><I.alert className="h-4 w-4" />You are using a temporary password. <Link href="/account" className="font-medium underline">Change it now</Link>.</p>}
        {children}
      </main>
    </div>
  )
}
