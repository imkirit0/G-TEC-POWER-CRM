-- Call outcome: course details were shared (WhatsApp, email, brochure); follow up in 2 days.
insert into public.dispositions (org_id, name, sentiment, effect, followup, followup_days, note_required, sort)
select id, 'Details shared', 'neutral', 'none', 'days', 2, false, 26 from public.orgs
on conflict (org_id, name) do nothing;
