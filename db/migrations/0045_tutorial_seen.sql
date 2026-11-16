-- The first-sign-in tutorial opens once per user. Null = not seen yet, so accounts that existed before this
-- migration also get it once. A user can only stamp their own row; "View as" (read-only) never stamps it.
alter table public.users add column tutorial_seen_at timestamptz;
grant select (tutorial_seen_at) on public.users to authenticated;

create function app.tutorial_seen()
returns void language sql security definer set search_path = public, app, pg_temp as $$
  update public.users set tutorial_seen_at = now()
   where id = app.uid() and tutorial_seen_at is null and not app.read_only()
$$;
revoke all on function app.tutorial_seen() from public;
grant execute on function app.tutorial_seen() to authenticated;
