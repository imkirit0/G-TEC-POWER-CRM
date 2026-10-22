-- Call outcomes right after "Interested": the lead was added to a broadcast / sent a message; follow up in 2 days.
-- Shift the later outcomes down two places so these sit directly under Interested.
update public.dispositions d set sort = d.sort + 2
 where d.sort > (select i.sort from public.dispositions i where i.org_id = d.org_id and i.name = 'Interested');
insert into public.dispositions (org_id, name, sentiment, effect, followup, followup_days, note_required, sort)
select i.org_id, v.name, 'positive', 'to_interested', 'days', 2, false, i.sort + v.n
  from public.dispositions i cross join (values ('Broadcasted', 1), ('Messaged', 2)) v(name, n)
 where i.name = 'Interested'
on conflict (org_id, name) do nothing;
