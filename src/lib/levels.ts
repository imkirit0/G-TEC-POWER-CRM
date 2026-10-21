// A student's level: a school class (stored as students.grade 1-12) or a post-school qualification
// (students.qualification). One picker in the UI; the DB keeps them apart so grade-based routing and reports still work.
export const QUALIFICATIONS = ['Diploma', 'Degree', 'Post-graduate', 'Working professional', 'Other'] as const
// Suggestions only: a student's stream is free text.
export const STREAMS = ['PCMB', 'PCMC', 'Commerce', 'Humanities', 'Biology Science', 'Computer Science', 'Engineering', 'Medical', 'Arts']
export const LEVELS = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), ...QUALIFICATIONS]

export const levelLabel = (grade: number | null | undefined, qualification?: string | null) =>
  grade ? `Class ${grade}` : qualification ?? ''

// '10', 'Class 10', '10th', 'Grade 10' -> grade; 'degree' -> 'Degree'; anything else -> neither
export function splitLevel(v: unknown): { grade?: string; qualification?: string } {
  const s = String(v ?? '').trim()
  const n = /^(?:class|grade|std\.?)?\s*(\d{1,2})(?:st|nd|rd|th)?$/i.exec(s)?.[1]
  if (n && +n >= 1 && +n <= 12) return { grade: String(+n) }
  const q = QUALIFICATIONS.find((x) => x.toLowerCase() === s.toLowerCase())
  return q ? { qualification: q } : {}
}
