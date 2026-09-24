-- QA round 2: a receiving centre could see a transferred lead but none of the calls or notes that
-- explained it, so the counsellor picking it up started blind. Centre-side roles now see activity
-- stamped to the sending centre. COUNSELLOR is included because a transfer auto-assigns to one.
insert into public.permission_defaults (role, permission_key) values
  ('CENTRE_ADMIN', 'leads.view_other_centre_activity'),
  ('COUNSELLOR', 'leads.view_other_centre_activity')
on conflict do nothing;

update public.role_permissions set allowed = true
 where permission_key = 'leads.view_other_centre_activity' and role in ('CENTRE_ADMIN', 'COUNSELLOR');
