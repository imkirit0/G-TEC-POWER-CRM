-- Search matched only the lead name, so "Kochi" or an email address found nothing.
-- City and email get the same trigram index treatment name already has (0013 measured this at 1M rows).
create index leads_email_idx on public.leads using gin (email gin_trgm_ops);
create index leads_city_idx on public.leads using gin (city gin_trgm_ops);

create or replace function app.search_lead_ids(p_q text) returns uuid[]
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
declare v_digits text := regexp_replace(p_q, '[^0-9]', '', 'g'); v_ids uuid[]; v_like text;
begin
  if length(v_digits) >= 4 and p_q ~ '^[0-9 +()-]+$' then
    if not app.has_perm('leads.view_phone') then return '{}'; end if;      -- no probing masked numbers digit by digit
    select array_agg(x.lead_id) into v_ids from (
      select p.lead_id from public.lead_phones p where p.phone_e164 like '%' || v_digits || '%'
        and exists (select from public.lead_list v where v.id = p.lead_id) limit 5000) x;
  elsif length(trim(p_q)) >= 3 then
    -- 3 characters is the floor because a shorter pattern cannot use a trigram index; the UI asks for more letters.
    v_like := '%' || replace(replace(replace(trim(p_q), '\', '\'), '%', '\%'), '_', '\_') || '%';
    select array_agg(x.id) into v_ids from (
      select l.id from public.leads l
       where (l.name ilike v_like or l.email ilike v_like or l.city ilike v_like)
         and exists (select from public.lead_list v where v.id = l.id) order by l.created_at desc limit 5000) x;
  end if;
  return coalesce(v_ids, '{}');
end $$;
