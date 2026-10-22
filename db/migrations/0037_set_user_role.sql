-- Super Admin can change any other user's role and scope (centre / district). The scope check (users_scope_matches_role),
-- one-director rule (users_one_centre_admin) and username-per-scope uniqueness (users_login_scope) still apply;
-- the change is audited by audit_users. Claims are read fresh each request, so the new access applies at once.
create function app.set_user_role(p_user uuid, p_role public.app_role, p_centre uuid, p_district uuid, p_area_manager boolean)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare v_centre uuid; v_district uuid;
begin
  if app.role() <> 'SUPERADMIN' or app.read_only() or p_user = app.uid() or p_role = 'SUPERADMIN' then
    raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege';
  end if;
  if p_role in ('CENTRE_ADMIN', 'COUNSELLOR') then
    select id, district_id into v_centre, v_district from public.centres where id = p_centre and org_id = app.org_id() and is_active;
    if v_centre is null then raise exception 'CENTRE_NOT_FOUND' using errcode = 'P0002'; end if;
  elsif p_role = 'DISTRICT_MANAGER' then
    select id into v_district from public.districts where id = p_district and org_id = app.org_id() and is_active;
    if v_district is null then raise exception 'DISTRICT_NOT_FOUND' using errcode = 'P0002'; end if;
  end if;
  update public.users set role = p_role, centre_id = v_centre, district_id = v_district,
         is_area_manager = p_role = 'DISTRICT_MANAGER' and p_area_manager, updated_at = now()
   where id = p_user and org_id = app.org_id() and role <> 'SUPERADMIN';
  if not found then raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege'; end if;
end $$;
revoke all on function app.set_user_role(uuid, public.app_role, uuid, uuid, boolean) from public;
grant execute on function app.set_user_role(uuid, public.app_role, uuid, uuid, boolean) to authenticated;
