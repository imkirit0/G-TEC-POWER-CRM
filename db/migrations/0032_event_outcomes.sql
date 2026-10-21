-- More call outcomes: webinar and workshop leads, plus common everyday ones. Each org can still disable or add its own
-- in Lead configuration. Existing names are left alone (unique per org).
insert into public.dispositions (org_id, name, sentiment, effect, followup, followup_days, note_required, sort)
select o.id, v.name, v.sentiment, v.effect, v.followup, v.days, false, v.sort from public.orgs o cross join (values
    ('Registered for webinar', 'positive', 'to_interested', 'days', 1, 15),
    ('Attended webinar', 'positive', 'to_interested', 'days', 1, 16),
    ('Registered for workshop', 'positive', 'to_interested', 'days', 1, 17),
    ('Attended workshop', 'positive', 'to_interested', 'days', 1, 18),
    ('Visited centre', 'positive', 'to_interested', 'cadence', null, 19),
    ('Fees paid', 'positive', 'to_enrolled', 'none', null, 20),
    ('Missed webinar', 'neutral', 'none', 'cadence', null, 21),
    ('Missed workshop', 'neutral', 'none', 'cadence', null, 22),
    ('Switched off', 'neutral', 'none', 'cadence', null, 23),
    ('Busy', 'neutral', 'none', 'cadence', null, 24),
    ('Call after exams', 'neutral', 'none', 'user', null, 25)
  ) v (name, sentiment, effect, followup, days, sort)
on conflict (org_id, name) do nothing;
