-- The interested course and students' details can be changed at any time from the lead drawer.

-- ---- course of interest: one free-text box. A catalogue course (matched by name, or "Programme · Name") is stored as
-- course_item_id; anything else as custom.course_interest. Setting one clears the other; empty clears both.
create function app.course_id(p_org uuid, p_text text) returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select id from public.catalogue_items where org_id = p_org and is_active
     and lower(trim(p_text)) in (lower(name), lower(programme || ' · ' || name)) order by programme = 'eLessons', created_at limit 1
$$;
revoke all on function app.course_id(uuid, text) from public;
grant execute on function app.course_id(uuid, text) to authenticated;

create function app.set_lead_course(p_lead uuid, p_text text) returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare l public.leads := app.lead_for_write(p_lead); v_text text := left(nullif(trim(p_text), ''), 120); v_item uuid := app.course_id(l.org_id, v_text);
begin
  update public.leads set course_item_id = v_item,
         custom = case when v_item is null and v_text is not null then custom || jsonb_build_object('course_interest', v_text) else custom - 'course_interest' end,
         updated_at = now()
   where id = p_lead;
  perform app.write_activity(l, 'course_changed', jsonb_build_object('course', v_text));
end $$;
revoke all on function app.set_lead_course(uuid, text) from public;
grant execute on function app.set_lead_course(uuid, text) to authenticated;

-- ---- edit a student: same rules as add_student (Class 1-12 or a qualification; stream for 11-12 only)
create function app.update_student(p_student uuid, p_name text, p_grade int, p_stream text, p_school text, p_board text,
                                   p_qualification text, p_age int, p_gender text)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare s public.students; l public.leads;
begin
  select * into s from public.students where id = p_student;
  if s.id is null then raise exception 'NOT_FOUND' using errcode = 'P0002'; end if;
  l := app.lead_for_write(s.lead_id);
  update public.students set name = trim(p_name), grade = p_grade, qualification = nullif(p_qualification, ''),
         stream = case when p_grade in (11, 12) then nullif(p_stream, '') end, school = nullif(trim(p_school), ''),
         board = nullif(trim(p_board), ''), age = p_age, gender = nullif(p_gender, '')
   where id = p_student;
  perform app.write_activity(l, 'student_edited', jsonb_build_object('name', trim(p_name)), s.id);
end $$;
revoke all on function app.update_student(uuid, text, int, text, text, text, text, int, text) from public;
grant execute on function app.update_student(uuid, text, int, text, text, text, text, int, text) to authenticated;
