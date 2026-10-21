-- Super Admin can change any user's username and full name. Uniqueness stays with users_login_scope (DUPLICATE);
-- the change is audited by audit_users.
create function app.rename_user(p_user uuid, p_username text, p_display_name text)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if app.role() <> 'SUPERADMIN' or app.read_only() then
    raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege';
  end if;
  update public.users set username = lower(p_username), display_name = p_display_name, updated_at = now()
   where id = p_user and org_id = app.org_id();
  if not found then raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege'; end if;
end $$;
revoke all on function app.rename_user(uuid, text, text) from public;
grant execute on function app.rename_user(uuid, text, text) to authenticated;
