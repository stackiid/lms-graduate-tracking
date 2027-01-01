import { apply } from '@/academics/commands'
import {
  formalCNIC,
  ofKind,
  trainingCities,
  education,
  type School,
  type Fields,
  type Learner,
} from '@/academics/model'
import type { User } from '@/lib/users'
import { offset } from './tracking'
export const formats = {
  Students: [
    ['name', 'Full Name', 'Amina Demo'],
    ['cnic', 'CNIC', '00000-9000001-0'],
    ['phone', 'Phone', '03001234567'],
    ['city', 'City', 'Lahore'],
    ['registered', 'Registration Date', '2026-02-01'],
    ['batch', 'Batch Code', 'NAV-LHR-09', 'optional'],
    ['email', 'Email', 'amina@example.org', 'optional'],
    ['guardian', 'Guardian', '', 'optional'],
    ['education', 'Education', 'Bachelors', 'optional'],
    ['whatsapp', 'WhatsApp', '', 'optional'],
    ['notes', 'Notes', '', 'optional'],
  ],
  Enrollments: [
    ['studentId', 'Student ID', 'LMS-2026-0415'],
    ['batch', 'Batch Code', 'NAV-LHR-09'],
    ['date', 'Enrollment Date', '2026-06-14'],
  ],
  Placements: [
    ['studentId', 'Student ID', 'LMS-2026-0417'],
    ['type', 'Placement Type', 'Formal job'],
    ['company', 'Company', 'Demo Software'],
    ['title', 'Job Title', 'Cloud Developer'],
    ['salary', 'Monthly Salary', '85000'],
    ['location', 'City', 'Lahore'],
    ['mode', 'Work Mode', 'Remote'],
    ['date', 'Start Date', '2026-12-29'],
    ['source', 'Placement Source', 'Own effort'],
    ['relevance', 'Course Relevance', 'In field'],
    ['verified', 'Verified', 'No', 'optional'],
  ],
  'Follow-ups': [
    ['studentId', 'Student ID', 'LMS-2026-0412'],
    ['days', 'Retention Check', '90'],
    ['method', 'Method', 'Call'],
    ['outcome', 'Outcome', 'Completed'],
    ['note', 'Notes', 'Checked status with the graduate.'],
  ],
}
export type Mode = keyof typeof formats
export type Preview = { id: string; label: string; summary: string; issue: string; student?: Learner }
function standard(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}
export function matchHeaders(mode: Mode, columns: string[]) {
  const aliases: Record<string, string[]> = {
    name: ['studentname', 'student'],
    phone: ['mobile', 'phonenumber', 'mobilenumber'],
    batch: ['batchid', 'batch'],
    studentId: ['graduateid', 'lmsid'],
    salary: ['salarypkr', 'monthlysalarypkr'],
    company: ['companyclient'],
    registered: ['registrationdate', 'registeredon'],
    title: ['jobtitlerole'],
  }
  return Object.fromEntries(
    formats[mode].map(([k, label]) => [
      k,
      columns.find((c) => [standard(label), standard(k), ...(aliases[k] ?? [])].includes(standard(c))) ??
        '',
    ])
  )
}
export async function previewRows(
  school: School,
  user: User,
  mode: Mode,
  data: string[][],
  map: Fields,
  progress: (n: number) => void
) {
  const selected = Object.values(map).filter(Boolean)
  if (new Set(selected).size !== selected.length)
    throw Error('Each source column can be mapped only once.')
  const missing = formats[mode].find(([k, , , optional]) => !optional && !map[k])
  if (missing) throw Error('Map the ' + missing[1] + ' column to continue.')
  const batch = ofKind(school, 'batches')
  const draft = { ...school, students: school.students.slice() }
  const preview: Preview[] = []
  const seen = new Set<string>()
  for (let i = 1; i < data.length; i++) {
    const v: Fields = {}
    const row: Preview = { id: String(i + 1), label: '', summary: '', issue: '' }
    try {
      for (const [k, label, , optional] of formats[mode]) {
        const raw = data[i][data[0].indexOf(map[k])] ?? ''
        if (!raw && !optional) throw Error(label + ' is required.')
        if (raw.length > (['note', 'notes'].includes(k) ? 1200 : 120))
          throw Error(label + ' is too long.')
        if (/^[=@]/.test(raw)) throw Error('Only plain values are accepted.')
        v[k] =
          ['date', 'registered'].includes(k) && /^\d{5}$/.test(raw)
            ? offset('1899-12-30', Number(raw))
            : raw
      }
      row.label = v.name || v.studentId
      row.summary = v.cnic || v.company || v.batch || v.outcome
      if (v.batch) {
        const found = batch.find((b) => b.code === v.batch.toUpperCase())
        if (!found) throw Error('Unknown batch code.')
        v.batchId = found.id
      }
      if (mode === 'Students') {
        if (!/^(?:\d{13}|\d{5}-\d{7}-\d)$/.test(v.cnic)) throw Error('Enter exactly 13 CNIC digits.')
        v.cnic = formalCNIC(v.cnic)
        if (!trainingCities.includes(v.city)) throw Error('Choose an existing city or Other.')
        if (v.education && !education.includes(v.education))
          throw Error('Education is not in the directory list.')
      } else {
        v.studentId = v.studentId.toUpperCase()
        if (!draft.students.some((r) => r.id === v.studentId)) throw Error('Student ID was not found.')
        if (mode === 'Placements') {
          if (!/^(yes|no|1|0|true|false|)$/i.test(v.verified)) throw Error('Verified must be Yes or No.')
          v.verified = /^(yes|true|1)$/i.test(v.verified) ? 'yes' : 'no'
        }
        if (
          mode === 'Follow-ups' &&
          draft.students
            .find((r) => r.id === v.studentId)
            ?.checks.some(
              (c) =>
                c.days === Number(v.days) &&
                c.method === v.method &&
                c.note === v.note &&
                c.outcome === v.outcome
            )
        )
          throw Error('This entry already exists.')
      }
      const key = v.cnic || v.studentId
      if (seen.has(key)) throw Error('Duplicate student in file. Import one row per student.')
      const type = (
        {
          Students: 'student',
          Enrollments: 'enroll',
          Placements: 'placement',
          'Follow-ups': 'check',
        } as const
      )[mode]
      const r = apply(draft, { type }, v, user.role, user).students[0]
      seen.add(key)
      const index = draft.students.findIndex((s) => s.id === r.id)
      if (index === -1) draft.students.push(r)
      else draft.students[index] = r
      row.student = r
      row.label = r.name + ' · ' + r.id
    } catch (error) {
      row.issue = error instanceof Error ? error.message : 'Invalid record.'
    }
    preview.push(row)
    if (i % 20 === 0 || i === data.length - 1) {
      progress(Math.round((100 * i) / (data.length - 1)))
      await new Promise((resolve) => setTimeout(resolve, 1))
    }
  }
  return preview
}
