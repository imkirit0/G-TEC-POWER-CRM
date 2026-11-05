import { ActionForm } from '@/components/form.tsx'
import { ROLE_LABEL } from '@/lib/db.ts'
import { tenant } from '@/lib/session.ts'
import { createUserAction, deleteUserAction, renameUserAction, resetPasswordAction, setUserActiveAction, setUserRoleAction } from '../../actions.ts'

export default async function Users() {
  const { users, centres, districts, me } = await tenant(async (db, c) => ({
    me: c,
    centres: (await db.query<{ id: string; code: string }>('select id, code from centres where is_active order by code')).rows,
    districts: (await db.query<{ id: string; code: string }>('select id, code from districts where is_active order by code')).rows,
    users: (await db.query<{ id: string; username: string; display_name: string; role: string; is_area_manager: boolean; centre_id: string | null; district_id: string | null; scope: string; is_active: boolean; last_login_at: Date | null }>(
      `select u.id, u.username, u.display_name, u.role, u.is_area_manager, u.centre_id, u.district_id, u.is_active, u.last_login_at,
              coalesce(c.code, d.code, 'HQ') as scope
       from users u left join centres c on c.id = u.centre_id left join districts d on d.id = u.district_id
       order by scope, u.role, u.username limit 500`)).rows,
  }))
  const hq = me.role === 'SUPERADMIN' || me.role === 'HQ_ADMIN'
  const roles = hq ? ['HQ_ADMIN', 'HQ_COUNSELLOR', 'DISTRICT_MANAGER', 'AREA_MANAGER', 'CENTRE_ADMIN', 'COUNSELLOR'] : ['COUNSELLOR']
  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-semibold leading-tight">Users</h1>
      {!me.read_only && (
        <ActionForm action={createUserAction} submit="Create user" className="panel grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6 lg:items-end">
          <div><label className="label" htmlFor="role">Role</label><select id="role" name="role" className="input">{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
          {hq && <div><label className="label" htmlFor="centre_id">Centre (Center Director, Counsellor)</label>
            <select id="centre_id" name="centre_id" className="input"><option value="">-</option>{centres.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select></div>}
          {hq && <div><label className="label" htmlFor="district_id">District (ASO, Area Manager)</label>
            <select id="district_id" name="district_id" className="input"><option value="">-</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select></div>}
          <div><label className="label" htmlFor="username">Username</label><input id="username" name="username" className="input" required autoCapitalize="none" /></div>
          <div><label className="label" htmlFor="display_name">Full name</label><input id="display_name" name="display_name" className="input" required /></div>
          <div><label className="label" htmlFor="password">Temporary password</label><input id="password" name="password" type="password" className="input" required minLength={10} autoComplete="new-password" /></div>
        </ActionForm>
      )}
      <section className="panel overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-line"><tr><th className="th">Scope</th><th className="th">User</th><th className="th">Role</th><th className="th">Last sign-in</th><th className="th">Status</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="td font-medium">{u.scope}</td>
                <td className="td">{u.display_name} <span className="text-muted">@{u.username}</span></td>
                <td className="td"><span className="chip">{ROLE_LABEL[u.is_area_manager ? 'AREA_MANAGER' : u.role]}</span></td>
                <td className="td text-muted">{u.last_login_at ? u.last_login_at.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'Never'}</td>
                <td className="td"><span className={`chip ${u.is_active ? 'text-ok' : 'text-muted'}`}>{u.is_active ? 'Active' : 'Disabled'}</span></td>
                <td className="td text-right"><div className="flex items-start justify-end gap-2">
                  {me.role === 'SUPERADMIN' && !me.read_only && (
                    <details name="user-edit" className="relative">
                      <summary className="btn btn-quiet cursor-pointer list-none">Edit</summary>
                      <div className="panel absolute right-0 z-10 mt-1.5 w-80 divide-y divide-line overflow-hidden text-left shadow-lg">
                        <ActionForm action={renameUserAction} submit="Save" className="space-y-3 p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Identity</p>
                          <input type="hidden" name="user_id" value={u.id} />
                          <div><label className="label" htmlFor={`un-${u.id}`}>Username</label><input id={`un-${u.id}`} name="username" defaultValue={u.username} className="input" required autoCapitalize="none" /></div>
                          <div><label className="label" htmlFor={`dn-${u.id}`}>Full name</label><input id={`dn-${u.id}`} name="display_name" defaultValue={u.display_name} className="input" required /></div>
                        </ActionForm>
                        {u.id !== me.user_id && (
                          <ActionForm action={resetPasswordAction} submit="Reset password" className="space-y-3 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Password</p>
                            <input type="hidden" name="user_id" value={u.id} />
                            <div><label className="label" htmlFor={`pw-${u.id}`}>Temporary password</label><input id={`pw-${u.id}`} name="password" type="password" className="input" required minLength={10} autoComplete="new-password" placeholder="At least 10 characters" /></div>
                            <p className="text-[12px] leading-snug text-muted">They must change it at next sign-in; their other sessions end.</p>
                          </ActionForm>
                        )}
                        {u.id !== me.user_id && u.role !== 'SUPERADMIN' && (
                          <ActionForm action={setUserRoleAction} submit="Save role" className="space-y-3 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Role &amp; scope</p>
                            <input type="hidden" name="user_id" value={u.id} />
                            <div><label className="label" htmlFor={`ro-${u.id}`}>Role</label>
                              <select id={`ro-${u.id}`} name="role" defaultValue={u.is_area_manager ? 'AREA_MANAGER' : u.role} className="input">{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
                            <div><label className="label" htmlFor={`rc-${u.id}`}>Centre <span className="text-muted">(Center Director, Counsellor)</span></label>
                              <select id={`rc-${u.id}`} name="centre_id" defaultValue={u.centre_id ?? ''} className="input"><option value="">—</option>{centres.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select></div>
                            <div><label className="label" htmlFor={`rd-${u.id}`}>District <span className="text-muted">(ASO, Area Manager)</span></label>
                              <select id={`rd-${u.id}`} name="district_id" defaultValue={u.district_id ?? ''} className="input"><option value="">—</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select></div>
                          </ActionForm>
                        )}
                        {u.id !== me.user_id && u.role !== 'SUPERADMIN' && (
                          <ActionForm action={deleteUserAction} submit="Delete user" danger className="space-y-3 bg-danger-soft p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-danger">Danger zone</p>
                            <input type="hidden" name="user_id" value={u.id} />
                            <p className="text-[12px] leading-snug text-muted">Permanent. Only works if they have no leads or activity — otherwise disable instead.</p>
                            <label className="flex items-start gap-2 text-[13px]" htmlFor={`del-${u.id}`}><input id={`del-${u.id}`} type="checkbox" name="confirm" required className="mt-0.5" /> <span>I understand this cannot be undone</span></label>
                          </ActionForm>
                        )}
                      </div>
                    </details>
                  )}
                  {u.id !== me.user_id && !me.read_only && (
                    <form action={setUserActiveAction}>
                      <input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="active" value={String(!u.is_active)} />
                      <button className={`btn ${u.is_active ? 'btn-danger' : 'btn-quiet'}`}>{u.is_active ? 'Disable' : 'Enable'}</button>
                    </form>
                  )}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
