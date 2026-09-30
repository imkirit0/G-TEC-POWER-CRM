-- ASOs and Area Managers never see a lead's contact details.
--
-- 1. A masked phone is now no phone at all: every view that masks (lead_list, lead_phone_list and the
--    dnc audit target) goes through app.mask_phone, so returning null here hides the number everywhere
--    at once. Email was already null without leads.view_phone.
create or replace function app.mask_phone(p text) returns text language sql immutable as $$
  select null::text
$$;

-- 2. District-scoped roles (ASO, Area Manager) lose phone/email and unmasked exports, now and for new orgs.
update public.role_permissions set allowed = false
 where role = 'DISTRICT_MANAGER' and permission_key in ('leads.view_phone', 'exports.unmasked_phone');
delete from public.permission_defaults
 where role = 'DISTRICT_MANAGER' and permission_key in ('leads.view_phone', 'exports.unmasked_phone');

-- HQ roles see every number and detail: HQ Admin and PRO get every privacy permission, now and for
-- new orgs (Super Admin already bypasses permission checks).
insert into public.role_permissions (org_id, role, permission_key, allowed)
  select o.id, r.role, p.key, true from public.orgs o cross join public.permissions p
  cross join (values ('HQ_ADMIN'::public.app_role), ('HQ_COUNSELLOR'::public.app_role)) r(role)
  where p.grp = 'privacy'
on conflict (org_id, role, permission_key) do update set allowed = true;
insert into public.permission_defaults (role, permission_key)
  select r.role, p.key from public.permissions p
  cross join (values ('HQ_ADMIN'::public.app_role), ('HQ_COUNSELLOR'::public.app_role)) r(role)
  where p.grp = 'privacy'
on conflict do nothing;

-- 3. Area Manager: same scope and permissions as an ASO (one district), shown under its own title.
--    ponytail: a title on DISTRICT_MANAGER, not a new app_role; split it into a real role (and repeat
--    every DISTRICT_MANAGER scope rule for it) if AM permissions ever need to differ from ASO.
alter table public.users add column is_area_manager boolean not null default false,
  add constraint users_area_manager_is_district check (not is_area_manager or role = 'DISTRICT_MANAGER');
grant select (is_area_manager) on public.users to authenticated;

create function app.set_area_manager(p_user uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare u public.users;
begin
  select * into u from public.users where id = p_user;
  if u.id is null or u.role <> 'DISTRICT_MANAGER' or app.read_only() or not app.can_manage_user(u.org_id, u.centre_id, u.role) then
    raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege';
  end if;
  update public.users set is_area_manager = p_on, updated_at = now() where id = p_user;
end $$;
revoke all on function app.set_area_manager(uuid, boolean) from public;
grant execute on function app.set_area_manager(uuid, boolean) to authenticated;
