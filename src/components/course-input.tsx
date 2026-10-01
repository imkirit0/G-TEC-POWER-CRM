// One box for the course of interest: suggestions come from the catalogue, but anything can be typed.
// The server matches catalogue names (app.course_id); anything else is kept as typed.
export function CourseInput({ id, courses, defaultValue = '', className = '' }: { id?: string; courses: { programme: string; name: string }[]; defaultValue?: string; className?: string }) {
  const list = `${id ?? 'course'}-options`
  return <>
    <input id={id} name="course" list={list} defaultValue={defaultValue} maxLength={120} autoComplete="off" className={`input ${className}`}
      placeholder="Pick or type, e.g. Python, Tally, Spoken English" aria-label={id ? undefined : 'Interested course'} />
    <datalist id={list}>{courses.map((c) => <option key={c.programme + c.name} value={c.name}>{c.programme}</option>)}</datalist>
  </>
}
