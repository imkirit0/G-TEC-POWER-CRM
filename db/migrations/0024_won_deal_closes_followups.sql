-- QA: winning a deal on the board enrolled the lead but left its follow-up open, so counsellors were still told
-- to call an enrolled parent. Close call-type tasks exactly as a received payment does (0017 app.record_payment).
create or replace function app.move_deal(p_deal uuid, p_stage uuid, p_lost_reason text default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare d public.deals; l public.leads; st public.deal_stages;
begin
  select * into d from public.deals where id = p_deal for update;
  if d.id is null then raise exception 'LEAD_NOT_FOUND' using errcode = 'P0002'; end if;
  l := app.lead_for_write(d.lead_id);
  if not app.has_perm('deals.manage') then raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege'; end if;
  select * into st from public.deal_stages where id = p_stage and org_id = d.org_id and is_active;
  if st.id is null then raise exception 'INVALID' using errcode = 'P0001'; end if;
  if d.status <> 'open' then raise exception 'DEAL_CLOSED' using errcode = 'P0001'; end if;
  if st.is_lost and coalesce(trim(p_lost_reason), '') = '' then raise exception 'REASON_REQUIRED' using errcode = 'P0001'; end if;   -- DL-3
  perform app.close_deal(d, l, st, p_lost_reason, p_note);
  if st.is_won then
    perform app.set_lifecycle(l, 'ENROLLED', null);
    update public.tasks set status = 'done', completed_at = now() where lead_id = l.id and status = 'open' and type in ('followup','payment_followup','call');
    perform app.refresh_next_followup(l.id);
  elsif st.is_lost and l.lifecycle = 'INTERESTED' and not exists (select from public.deals where lead_id = l.id and status = 'open') then
    perform app.set_lifecycle(l, 'DEAD', 'Deal lost');                  -- PRD s5 state diagram
    update public.tasks set status = 'cancelled', completed_at = now() where lead_id = l.id and status = 'open';
    perform app.refresh_next_followup(l.id);
  end if;
end $$;
