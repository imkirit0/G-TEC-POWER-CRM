-- G-TEC POWER sells more than eLessons. eLessons stays one programme; other courses are catalogue items with a
-- programme, name and duration. Students may be any school class (1-12) or have a post-school qualification.
-- A lead records the course it is interested in; the website for referral links and checkout is an org setting.
-- Everything is additive: existing rows keep their meaning (current catalogue items become programme 'eLessons').

-- ---- students: Class 1-12 or a qualification, never both
alter table public.students drop constraint students_grade_check;
alter table public.students add constraint students_grade_check check (grade between 1 and 12),
  add column qualification text check (qualification in ('Diploma','Degree','Post-graduate','Working professional','Other')),
  add constraint students_one_level check (grade is null or qualification is null);

-- ---- catalogue: programme + duration; the eLessons-only fields (grade, plan, stream, subject) become optional.
-- programme defaults to 'eLessons' so any older writer that doesn't send it keeps its meaning
alter table public.catalogue_items add column programme text not null default 'eLessons', add column duration text,
  alter column plan drop not null;
alter table public.catalogue_items add constraint catalogue_programme_check check (length(trim(programme)) between 1 and 60);

-- ---- lead: course of interest
alter table public.leads add column course_item_id uuid references public.catalogue_items(id);

-- ---- org: public website (referral links, QR codes, checkout)
alter table public.orgs add column website_url text check (website_url ~ '^https?://[^\s]+$');

-- ---- lead_list: as 0014, course_item_id appended
create or replace view public.lead_list with (security_barrier = false) as
  select l.id, l.org_id, l.district_id, l.current_centre_id, l.origin_centre_id, l.owner_user_id, l.assigned_at, l.assign_status,
         l.name,
         case when (select app.has_perm('leads.view_phone')) then l.primary_phone else app.mask_phone(l.primary_phone) end as primary_phone,
         case when (select app.has_perm('leads.view_phone')) then l.email end as email,
         l.country, l.state, l.city, l.timezone, l.language, l.lifecycle, l.closed_reason, l.is_customer,
         l.consent_status, l.consent_at,
         case when (select app.has_perm('leads.view_source')) then l.source_l1 end as source_l1,
         case when (select app.has_perm('leads.view_source')) then l.source_l2 end as source_l2,
         case when (select app.has_perm('leads.view_source')) then l.source_l3 end as source_l3,
         case when (select app.has_perm('leads.view_source')) then l.source_l4 end as source_l4,
         l.added_by, l.import_batch_id, l.tags, l.custom,
         l.first_touch_at, l.last_worked_at, l.last_activity_at, l.attempts, l.total_calls, l.last_call_at, l.last_note_at,
         l.last_disposition_id, l.last_disposition_at, l.next_followup_at, l.next_followup_origin,
         l.times_re_engaged, l.last_repeat_enquiry_at, l.anonymised_at, l.created_at, l.updated_at,
         l.closed_at, l.priority, l.deal_stage, l.became_opportunity_at, l.last_payment_status, l.last_payment_amount, l.total_paid,
         l.last_whatsapp_at, l.last_email_at, l.enquiry_at, l.sla_due_at, l.sla_15_breached_at, l.sla_24_breached_at,
         case when (select app.has_perm('leads.view_source')) then l.campaign_id end as campaign_id,
         case when (select app.has_perm('leads.view_source')) then l.ad_id end as ad_id,
         case when (select app.has_perm('leads.view_source')) then l.form_id end as form_id,
         case when (select app.has_perm('leads.view_source')) then l.page_id end as page_id,
         l.referral_code, l.merged_into_id, l.course_item_id
  from public.leads l
  where l.org_id = (select app.org_id())
    and ( (select app.role()) in ('SUPERADMIN','HQ_ADMIN')
       or ((select app.role()) = 'HQ_COUNSELLOR'    and l.owner_user_id = (select app.uid()))
       or ((select app.role()) = 'DISTRICT_MANAGER' and l.district_id = (select app.district_id()))
       or ((select app.role()) = 'CENTRE_ADMIN'     and l.current_centre_id = (select app.centre_id()))
       or ((select app.role()) = 'COUNSELLOR'       and l.current_centre_id = (select app.centre_id())
            and (l.owner_user_id = (select app.uid()) or (select app.centre_shows_all()))) );

-- ---- add_student: qualification added (drop + create: the signature changes)
drop function app.add_student(uuid, text, int, text, text, text, text[]);
create function app.add_student(p_lead uuid, p_name text, p_grade int, p_stream text default null, p_school text default null,
                                p_board text default null, p_subjects text[] default '{}', p_qualification text default null)
returns uuid language plpgsql security definer set search_path = public, app, pg_temp as $$
declare l public.leads := app.lead_for_write(p_lead); v_id uuid;
begin
  insert into public.students (org_id, district_id, centre_id, lead_id, name, grade, stream, school, board, subjects, qualification)
  values (l.org_id, l.district_id, l.current_centre_id, p_lead, trim(p_name), p_grade, nullif(p_stream, ''), nullif(trim(p_school), ''),
          nullif(trim(p_board), ''), coalesce(p_subjects, '{}'), nullif(p_qualification, '')) returning id into v_id;
  perform app.write_activity(l, 'student_added', jsonb_build_object('name', trim(p_name), 'grade', p_grade, 'qualification', nullif(p_qualification, '')), v_id);
  return v_id;
end $$;
revoke all on function app.add_student(uuid, text, int, text, text, text, text[], text) from public;
grant execute on function app.add_student(uuid, text, int, text, text, text, text[], text) to authenticated;

-- ---- update_lead_config: website_url added (empty string clears it)
create or replace function app.update_lead_config(p jsonb) returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if app.read_only() or not app.has_perm('config.manage') then raise exception 'PERMISSION_DENIED' using errcode = 'insufficient_privilege'; end if;
  update public.orgs set
    cadence_days = coalesce((select array_agg(x::int order by ord) from jsonb_array_elements_text(p->'cadence_days') with ordinality t(x, ord)), cadence_days),
    calling_start = coalesce((p->>'calling_start')::time, calling_start), calling_end = coalesce((p->>'calling_end')::time, calling_end),
    working_days = coalesce((select array_agg(x::int) from jsonb_array_elements_text(p->'working_days') x), working_days),
    sla_first_touch_minutes = coalesce((p->>'sla_first_touch_minutes')::int, sla_first_touch_minutes),
    sla_untouched_hours = coalesce((p->>'sla_untouched_hours')::int, sla_untouched_hours),
    cross_centre_policy = coalesce(p->>'cross_centre_policy', cross_centre_policy),
    referral_window_days = coalesce((p->>'referral_window_days')::int, referral_window_days),
    renewal_lead_days = coalesce((p->>'renewal_lead_days')::int, renewal_lead_days),
    website_url = case when p ? 'website_url' then nullif(trim(p->>'website_url'), '') else website_url end
  where id = app.org_id();
  perform app.audit('config.lead_settings_changed', 'orgs', app.org_id()::text, p);
end $$;

-- ---- ingest_lead: as 0016 (+0023 search_path); students take Class 1-12 or a qualification; course of interest
create or replace function app.ingest_lead(p_event uuid, p_lead jsonb) returns jsonb
language plpgsql security definer set search_path = public, app, extensions, pg_temp as $$
declare
  e public.inbound_events; l public.leads; o public.orgs; v_phone text := p_lead->>'phone'; v_identity uuid; v_first public.leads;
  v_owner uuid; v_outcome text; v_list uuid := nullif(p_lead->>'list_id', '')::uuid; v_list_row public.lists; s jsonb;
  v_rechurn boolean; v_consent text := coalesce(p_lead#>>'{consent,status}', 'unknown');
  v_centre uuid; v_district uuid; v_route jsonb; v_ref uuid; m jsonb := p_lead->'migration'; v_mig boolean; v_created timestamptz; v_lc public.lifecycle;
begin
  select * into e from public.inbound_events where id = p_event for update;
  if e.id is null or not (app.is_worker() or (app.uid() is not null and not app.read_only() and e.org_id = app.org_id()
       and (e.created_by = app.uid() or app.can_see(e.org_id, e.district_id, e.centre_id)))) then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if e.processing_status = 'processed' then        -- IDEMPOTENCY
    return jsonb_build_object('outcome', e.outcome, 'lead_id', e.lead_id, 'replayed', true);
  end if;
  v_mig := e.channel = 'migration' and m is not null;      -- only import batches created by app.create_import_batch(kind salesmax) carry this channel

  if v_phone is null or v_phone !~ '^\+[1-9][0-9]{7,14}$' then v_outcome := 'invalid';                       -- VALIDATE
  elsif exists (select from public.dnc where org_id = e.org_id and phone_e164 = v_phone) then v_outcome := 'dnc';   -- DNC
  end if;
  if v_outcome is not null then
    update public.inbound_events set processing_status = 'processed', processed_at = now(), outcome = v_outcome, locked_at = null, error = null where id = e.id;
    return jsonb_build_object('outcome', v_outcome, 'lead_id', null);
  end if;

  select * into o from public.orgs where id = e.org_id;
  if v_list is not null then
    select * into v_list_row from public.lists where id = v_list and org_id = e.org_id;
    if v_list_row.id is null then v_list := null; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(e.org_id::text || v_phone, 0));

  insert into public.parent_identities (org_id, phone_e164, phone_hash, email_hash)
  values (e.org_id, v_phone, encode(digest(v_phone, 'sha256'), 'hex'),
          case when nullif(p_lead->>'email', '') is not null then encode(digest(lower(trim(p_lead->>'email')), 'sha256'), 'hex') end)
  on conflict (org_id, phone_e164) do update set email_hash = coalesce(public.parent_identities.email_hash, excluded.email_hash)
  returning id into v_identity;

  -- ASSIGN CENTRE. Order: the source's own centre (page -> centre, manual entry) > referral credit > HQ routing rules > HQ pool.
  v_centre := e.centre_id; v_district := e.district_id;
  if v_mig and v_centre is null and nullif(m->>'centre_code', '') is not null then      -- Salesmax team/page mapped to a centre code
    select id into v_centre from public.centres where org_id = e.org_id and code = upper(trim(m->>'centre_code'));
  end if;
  if v_centre is null and nullif(p_lead->>'referral_code', '') is not null then
    v_ref := app.resolve_referral(e.org_id, v_identity, p_lead->>'referral_code');
    v_centre := v_ref;
  end if;
  if v_centre is null then
    v_route := app.route_lead(e.org_id, p_lead, true);
    v_centre := (v_route->>'centre_id')::uuid; v_owner := (v_route->>'owner_user_id')::uuid;
  end if;
  if v_centre is not null and v_district is null then select district_id into v_district from public.centres where id = v_centre; end if;

  insert into public.sources (org_id, l1, l2, hq_scoped) values (e.org_id, coalesce(nullif(p_lead#>>'{source,l1}', ''), e.channel), coalesce(p_lead#>>'{source,l2}', ''), e.centre_id is null and v_ref is null)
  on conflict (org_id, l1, l2, hq_scoped) do update set last_seen_at = now(), lead_count = public.sources.lead_count + 1;

  -- DEDUPE, strict within the centre
  select x.* into l from public.leads x where x.parent_identity_id = v_identity and x.current_centre_id is not distinct from v_centre for update;
  if l.id is null then
    select x.* into l from public.lead_phones p join public.leads x on x.id = p.lead_id
     where p.phone_e164 = v_phone and x.org_id = e.org_id and x.current_centre_id is not distinct from v_centre order by x.created_at limit 1 for update of x;
  end if;

  if l.id is not null then
    v_rechurn := coalesce((p_lead->>'repeat_enquiry')::boolean, e.channel not in ('manual','bulk_upload','migration'));
    if v_rechurn then
      perform app.write_activity(l, 'repeat_enquiry', jsonb_build_object('channel', e.channel, 'event_id', e.id, 'source', p_lead->'source'));
      if l.lifecycle in ('DEAD','ENROLLED') and not coalesce(v_list_row.disallow_auto_rechurn, false) then
        perform app.set_lifecycle(l, 'ENQUIRY', null);
        if l.owner_user_id is not null then
          insert into public.tasks (org_id, district_id, centre_id, lead_id, type, title, due_at, owner_user_id, origin)
          values (l.org_id, l.district_id, l.current_centre_id, l.id, 'followup', 'Repeat enquiry: call', now(), l.owner_user_id, 'system');
          perform app.refresh_next_followup(l.id);
          perform app.notify(l.owner_user_id, 'repeat_enquiry', 'Repeat enquiry: ' || coalesce(l.name, 'a parent'), 'A closed lead enquired again.', l.id);
        end if;
        v_outcome := 'rechurned';
      end if;
    end if;
    v_outcome := coalesce(v_outcome, 'duplicate');
  else
    -- ASSIGN OWNER
    if v_owner is null then v_owner := nullif(p_lead->>'owner_user_id', '')::uuid; end if;
    if v_mig and m->>'owner_username' is not null then
      select u.id into v_owner from public.users u where u.org_id = e.org_id and u.username = lower(m->>'owner_username') and u.centre_id is not distinct from v_centre and u.is_active;
    end if;
    if v_owner is not null and not exists (select from public.users u where u.id = v_owner and u.is_active and u.org_id = e.org_id
                                           and (u.centre_id is not distinct from v_centre or (v_route is not null and u.centre_id is null))) then v_owner := null; end if;
    if v_owner is null and e.channel = 'manual' and v_centre is not null
       and exists (select from public.users u where u.id = e.created_by and u.centre_id = v_centre) then v_owner := e.created_by; end if;
    if v_owner is null and v_centre is not null then v_owner := app.pick_owner(v_centre); end if;
    v_created := case when v_mig then coalesce((m->>'created_at')::timestamptz, now()) else now() end;       -- MG-2

    insert into public.leads (org_id, district_id, current_centre_id, origin_centre_id, parent_identity_id, owner_user_id, assigned_at, assign_status,
        name, primary_phone, email, country, state, city, timezone, language, consent_status, consent_at,
        source_l1, source_l2, source_l3, source_l4, page_id, form_id, campaign_id, ad_id, added_by, import_batch_id, referral_code, tags, custom, created_at)
    values (e.org_id, v_district, v_centre, v_centre, v_identity, v_owner, case when v_owner is not null then now() end,
        case when v_owner is null then 'unassigned' else 'assigned' end,
        nullif(trim(p_lead->>'name'), ''), v_phone, nullif(lower(trim(p_lead->>'email')), ''), nullif(p_lead->>'country', ''),
        nullif(p_lead->>'state', ''), nullif(p_lead->>'city', ''), coalesce(nullif(p_lead->>'timezone', ''), 'Asia/Kolkata'), nullif(p_lead->>'language', ''),
        v_consent, case when v_consent <> 'unknown' then now() end,
        coalesce(nullif(p_lead#>>'{source,l1}', ''), e.channel), nullif(p_lead#>>'{source,l2}', ''), nullif(p_lead#>>'{source,l3}', ''), nullif(p_lead#>>'{source,l4}', ''),
        nullif(p_lead#>>'{meta,page_id}', ''), nullif(p_lead#>>'{meta,form_id}', ''), nullif(p_lead#>>'{meta,campaign_id}', ''), nullif(p_lead#>>'{meta,ad_id}', ''),
        e.created_by, e.import_batch_id, case when v_ref is not null or e.centre_id is not null then nullif(upper(p_lead->>'referral_code'), '') end,
        coalesce((select array_agg(distinct lower(t)) from jsonb_array_elements_text(coalesce(p_lead->'tags', '[]')) t), '{}'),
        case when jsonb_typeof(p_lead->'custom') = 'object' then p_lead->'custom' else '{}' end, v_created)
    returning * into l;
    insert into public.lead_phones (lead_id, phone_e164, is_primary) values (l.id, v_phone, true);
    insert into public.consents (org_id, lead_id, status, source, evidence)
    values (e.org_id, l.id, v_consent, coalesce(p_lead#>>'{consent,source}', e.channel), coalesce(p_lead#>'{consent,evidence}', '{}'));
    perform app.write_activity(l, 'lead_created', jsonb_build_object('channel', e.channel, 'event_id', e.id, 'routed_by', v_route->>'rule', 'referral', v_ref is not null));
    if v_owner is not null then
      perform app.write_activity(l, 'lead_assigned', jsonb_build_object('owner_user_id', v_owner, 'by', coalesce(v_route->>'rule', 'ingestion')));
    end if;

    if v_mig then
      -- MG-2: carry the Salesmax rollups; one marker event stands in for unexportable history
      perform app.write_activity(l, 'migrated', jsonb_build_object('note', 'Migrated from Salesmax', 'salesmax_id', m->>'id', 'last_disposition', m->>'last_disposition'));
      v_lc := case upper(coalesce(m->>'lifecycle', '')) when 'PROSPECT' then 'PROSPECT' when 'INTERESTED' then 'INTERESTED' when 'DEAD' then 'DEAD' when 'ENROLLED' then 'ENROLLED' else 'ENQUIRY' end;
      perform app.set_lifecycle(l, v_lc, nullif(m->>'closed_reason', ''));
      update public.leads set attempts = coalesce((m->>'attempts')::int, case when v_lc = 'ENQUIRY' then 0 else 1 end),
             first_touch_at = case when v_lc <> 'ENQUIRY' then v_created end,
             last_disposition_id = (select d.id from public.dispositions d where d.org_id = e.org_id and lower(d.name) = lower(m->>'last_disposition')) where id = l.id;
      if v_lc not in ('DEAD','ENROLLED') and (m->>'next_followup_at') is not null and v_owner is not null then
        insert into public.tasks (org_id, district_id, centre_id, lead_id, type, title, due_at, owner_user_id, origin)
        values (l.org_id, l.district_id, l.current_centre_id, l.id, 'followup', 'Follow up (from Salesmax)', (m->>'next_followup_at')::timestamptz, v_owner, 'user');
      end if;
      perform app.refresh_next_followup(l.id);
    elsif v_owner is not null then
      insert into public.tasks (org_id, district_id, centre_id, lead_id, type, title, due_at, owner_user_id, origin)
      values (l.org_id, l.district_id, l.current_centre_id, l.id, 'followup', 'First call', now(), v_owner, 'system');     -- cadence day 0
      perform app.refresh_next_followup(l.id);
      if v_owner is distinct from e.created_by then
        perform app.notify(v_owner, 'new_lead', 'New lead: ' || coalesce(l.name, 'unnamed parent'), coalesce(l.source_l1, '') || coalesce(' · ' || l.source_l2, ''), l.id);
      end if;
    end if;

    select x.* into v_first from public.leads x where x.parent_identity_id = v_identity and x.id <> l.id order by x.created_at, x.id limit 1;   -- CROSS-CENTRE CONFLICT
    if v_first.id is not null then
      insert into public.conflicts (org_id, parent_identity_id, first_lead_id, new_lead_id, status, resolution, credited_centre_ids)
      values (e.org_id, v_identity, v_first.id, l.id,
              case o.cross_centre_policy when 'first_touch_wins' then 'auto_resolved' else 'open' end,
              case o.cross_centre_policy when 'first_touch_wins' then 'keep_first' end,
              case when o.cross_centre_policy = 'first_touch_wins' and v_first.current_centre_id is not null then array[v_first.current_centre_id] else '{}'::uuid[] end);
    end if;
    v_outcome := 'created';
  end if;

  for s in select * from jsonb_array_elements(coalesce(p_lead->'students', '[]')) loop
    if nullif(trim(s->>'name'), '') is not null and not exists (select from public.students st where st.lead_id = l.id and lower(st.name) = lower(trim(s->>'name'))) then
      insert into public.students (org_id, district_id, centre_id, lead_id, name, grade, qualification, stream, school, board, subjects)
      values (l.org_id, l.district_id, l.current_centre_id, l.id, trim(s->>'name'),
              case when (s->>'grade') ~ '^([1-9]|1[0-2])$' then (s->>'grade')::int end,
              case when (s->>'grade') !~ '^([1-9]|1[0-2])$' or s->>'grade' is null then
                case when s->>'qualification' in ('Diploma','Degree','Post-graduate','Working professional','Other') then s->>'qualification' end end,
              case when (s->>'grade') in ('11','12') and s->>'stream' in ('PCMB','PCMC','Commerce') then s->>'stream' end,
              nullif(s->>'school', ''), nullif(s->>'board', ''),
              coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(s->'subjects', '[]')) x), '{}'));
    end if;
  end loop;
  if v_list is not null then insert into public.list_members (list_id, lead_id) values (v_list, l.id) on conflict do nothing; end if;
  -- the latest enquiry's course wins; ignored unless it is this org's catalogue item
  if (p_lead->>'course_item_id') ~ '^[0-9a-fA-F-]{36}$' then
    update public.leads set course_item_id = i.id from public.catalogue_items i
    where leads.id = l.id and i.id = (p_lead->>'course_item_id')::uuid and i.org_id = l.org_id;
  end if;

  update public.inbound_events set processing_status = 'processed', processed_at = now(), outcome = v_outcome, lead_id = l.id, locked_at = null, error = null where id = e.id;
  return jsonb_build_object('outcome', v_outcome, 'lead_id', l.id, 'centre_id', l.current_centre_id, 'routed_by', v_route->>'rule');
end $$;
