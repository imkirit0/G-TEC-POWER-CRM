-- Hard-delete a user. Safe only for users with no business history: their own
-- transient rows (sessions, push subscriptions, notifications) are cleared, then
-- the user row is removed. Any audit entry, owned lead, or other record that
-- still references them makes the foreign-key RESTRICT fire; we turn that into
-- USER_HAS_HISTORY so the caller is told to disable the account instead. The
-- whole thing is one transaction, so a blocked delete rolls back the cleanup too.
-- Superadmin only, never yourself (deactivation is the path for users with history).
create function app.delete_user(p_user uuid)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare u public.users;
begin
  select * into u from public.users where id = p_user;
  if u.id is null or app.role() <> 'SUPERADMIN' or app.read_only()
     or u.org_id <> app.org_id() or u.id = app.uid() then
    raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege';
  end if;
  delete from public.sessions where user_id = p_user;
  delete from public.push_subscriptions where user_id = p_user;
  delete from public.notifications where user_id = p_user;
  perform app.audit('user.deleted', 'users', p_user::text,
    jsonb_build_object('username', u.username, 'display_name', u.display_name, 'role', u.role),
    u.centre_id, u.district_id);
  begin
    delete from public.users where id = p_user;
  exception when foreign_key_violation then
    raise exception 'USER_HAS_HISTORY' using errcode = 'raise_exception';
  end;
end $$;
revoke all on function app.delete_user(uuid) from public;
grant execute on function app.delete_user(uuid) to authenticated;
