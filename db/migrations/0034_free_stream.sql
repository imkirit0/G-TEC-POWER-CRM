-- A student's stream is free text (PCMB, Humanities, B.Com, Computer Science...) at any class or qualification.
-- Catalogue items keep their fixed streams.
alter table public.students drop constraint students_check, drop constraint students_stream_check,
  add constraint students_stream_length check (char_length(stream) <= 60);

create or replace function app.update_student(p_student uuid, p_name text, p_grade int, p_stream text, p_school text, p_board text,
                                              p_qualification text, p_age int, p_gender text)
returns void language plpgsql security definer set search_path = public, app, pg_temp as $$
declare s public.students; l public.leads;
begin
  select * into s from public.students where id = p_student;
  if s.id is null then raise exception 'NOT_FOUND' using errcode = 'P0002'; end if;
  l := app.lead_for_write(s.lead_id);
  update public.students set name = trim(p_name), grade = p_grade, qualification = nullif(p_qualification, ''),
         stream = nullif(trim(p_stream), ''), school = nullif(trim(p_school), ''),
         board = nullif(trim(p_board), ''), age = p_age, gender = nullif(p_gender, '')
   where id = p_student;
  perform app.write_activity(l, 'student_edited', jsonb_build_object('name', trim(p_name)), s.id);
end $$;
