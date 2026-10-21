-- TEN-5 keeps one active Center Director per centre, except centres flagged many_directors (House of G-TEC, KL00-00).
-- A partial unique index can't look at the centre, so the rule moves to a trigger. Locking the centre row serialises
-- concurrent director changes for that centre, so two inserts can't both pass the check.
alter table public.centres add column many_directors boolean not null default false;
update public.centres set many_directors = true where code = 'KL00-00';

drop index public.users_one_centre_admin;

create function app.one_centre_admin() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.role = 'CENTRE_ADMIN' and new.is_active
     and not (select many_directors from public.centres where id = new.centre_id for update)
     and exists (select 1 from public.users where centre_id = new.centre_id and role = 'CENTRE_ADMIN' and is_active and id <> new.id)
  then raise exception 'ONE_CENTRE_ADMIN' using errcode = 'unique_violation';
  end if;
  return new;
end $$;
create trigger users_one_centre_admin before insert or update of role, is_active, centre_id on public.users
  for each row execute function app.one_centre_admin();
