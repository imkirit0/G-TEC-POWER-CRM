-- A webhook action whose URL is registered as an "Outbound webhook" connection is signed with that connection's secret
-- and carries the lead, students and payment. Built at send time, so personal data is not copied into webhook_deliveries
-- and an erased lead sends nothing personal. An unregistered URL keeps the bare, unsigned payload: no signature, no personal data.
create or replace function app.claim_deliveries(p_limit int default 20) returns table (id uuid, url text, event text, payload jsonb, secret_enc text) language sql security definer set search_path = public, pg_temp as $$
  with picked as (select d.id from public.webhook_deliveries d where d.status in ('pending','failed') and d.next_retry_at <= now() order by d.created_at limit p_limit for update skip locked),
       upd as (update public.webhook_deliveries d set attempts = d.attempts + 1, next_retry_at = now() + interval '10 minutes' from picked where d.id = picked.id returning d.*)
  select u.id, u.url, u.event,
    case when c.secret_enc is null or u.payload->>'lead_id' is null then u.payload else u.payload || jsonb_build_object(
      'lead', (select jsonb_build_object('id', l.id, 'name', l.name, 'phone', l.primary_phone, 'email', l.email, 'city', l.city, 'state', l.state, 'country', l.country,
                 'lifecycle', l.lifecycle, 'is_customer', l.is_customer, 'source', jsonb_build_array(l.source_l1, l.source_l2, l.source_l3, l.source_l4), 'centre_code', ce.code)
               from public.leads l left join public.centres ce on ce.id = l.current_centre_id where l.id = (u.payload->>'lead_id')::uuid),
      'students', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'grade', s.grade, 'stream', s.stream, 'school', s.school, 'board', s.board, 'academic_year', s.academic_year, 'access_end_date', s.access_end_date) order by s.created_at)
               from public.students s where s.lead_id = (u.payload->>'lead_id')::uuid), '[]'::jsonb),
      'payment', (select jsonb_build_object('id', p.id, 'external_id', p.external_id, 'status', p.status, 'amount', p.amount, 'currency', p.currency, 'gateway', p.gateway, 'paid_at', p.paid_at, 'deal_id', p.deal_id, 'student_id', p.student_id)
               from public.payments p where p.id = (u.payload->'context'->>'payment_id')::uuid)
    ) end,
    c.secret_enc
  from upd u left join lateral (
    select x.secret_enc from public.connections x
    where x.org_id = u.org_id and x.kind = 'outbound_webhook' and x.status <> 'disabled' and (x.id = u.connection_id or x.config->>'url' = u.url)
    order by x.created_at limit 1
  ) c on true
$$;
