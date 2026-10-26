-- One free-text "Other" per outcome group, so a custom entry still moves the lead the right way.
update public.dispositions set name = 'Other: call again' where name = 'Other';
insert into public.dispositions (org_id, name, sentiment, effect, followup, note_required, sort)
select o.id, v.name, v.sentiment, v.effect, v.followup, true, 99 from public.orgs o cross join (values
    ('Other: interested', 'positive', 'to_interested', 'cadence'),
    ('Other: call again', 'neutral', 'none', 'cadence'),
    ('Other: closed', 'negative', 'to_dead', 'none')
  ) v (name, sentiment, effect, followup)
on conflict (org_id, name) do update set is_active = true, note_required = true;
