-- Fewer, plainer call outcomes. The rest are switched off, not deleted (old calls still point at them);
-- an admin can turn any back on in Lead configuration.
update public.dispositions set is_active = name in (
  'Interested', 'Demo requested', 'Visited centre', 'Enrolled',
  'Call back later', 'Not reachable', 'Busy', 'Details shared',
  'Not interested', 'Wrong number', 'Other');
-- "Other": the counsellor types what happened in the note; follow up on the normal schedule.
insert into public.dispositions (org_id, name, sentiment, effect, followup, note_required, sort)
select id, 'Other', 'neutral', 'none', 'cadence', true, 99 from public.orgs
on conflict (org_id, name) do update set is_active = true, note_required = true;
