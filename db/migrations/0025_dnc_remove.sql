-- QA: a number added to Do Not Contact by mistake could not be taken off from the screen. Same gate as dnc_add.
create function app.dnc_remove(p_phone text) returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if app.read_only() or not app.has_perm('dnc.manage') then raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege'; end if;
  delete from public.dnc where org_id = app.org_id() and phone_e164 = p_phone;
  if found then perform app.audit('dnc.removed', 'dnc', app.mask_phone(p_phone), '{}'); end if;
end $$;
revoke all on function app.dnc_remove(text) from public;
grant execute on function app.dnc_remove(text) to authenticated;
