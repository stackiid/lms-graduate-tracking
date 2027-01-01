// One read model per student and academic year. All values are synthetic.
export const orgs = ['NAVTTC', 'PSEB', 'Bano Qabil', 'Internal']
export const courses = [
  'MERN Stack',
  'Python Dev',
  'Mobile App Dev',
  'AI & Cloud',
  'Digital Marketing',
  'Graphic Design',
]
export const instructors = [
  'Ayesha Siddiqui',
  'Ali Akbar',
  'Nadia Shah',
  'Engr. Salman Tariq',
  'Fahad Aslam',
  'Saira Rana',
  'Rehan Ahmed',
  'Noman Iqbal',
  'Sania Bashir',
  'Kamran Qazi',
  'Hira Zafar',
  'Arsalan Saeed',
  'Fatima Noor',
  'Nasir Abbasi',
  'Sehrish Ahmed',
  'Shahid Malik',
  'Hassan Akram',
  'Zain Ali',
  'Khadija Nasir',
  'Sana Khan',
]
export const outcomes = [
  'Placed (Formal)',
  'Freelancing',
  'Self-employed',
  'Seeking',
  'Higher study',
  'Unreachable',
] as const
export type Outcome = (typeof outcomes)[number]
export type Due = 'Overdue' | 'Due today' | 'Due soon'
export type Student = {
  id: string
  name: string
  cnic: string
  city: string
  year: string
  order: number
  org: string
  course: string
  batch: string
  instructor: string
  status: 'Graduated' | 'Enrolled' | 'Dropped' | 'Registered'
  phone?: string
  alias?: number
  unavailable?: boolean
  archived?: boolean
  outcome?: Outcome
  month: number
  job?: {
    company: string
    title: string
    salary: number
    verified: boolean
    month: number
    order: number
  }
  checked: boolean
  due?: Due
  days: number
  log?: { note: string; method: string; time: string; staff: string }
}
export type FilterKey = 'year' | 'org' | 'course' | 'instructor' | 'batch'
export type Filters = Record<FilterKey, string>
export const defaults: Filters = { year: '2026', org: '', course: '', instructor: '', batch: '' }
export function filtered(rows: Student[], filters: Partial<Filters>) {
  const keys = Object.keys(filters) as FilterKey[]
  return rows.filter((r) => keys.every((k) => !filters[k] || r[k] === filters[k]))
}
export const matchStudent = (r: Student, query: string, privateView: boolean) => {
  const q = query.trim().toLowerCase()
  if (!privateView && /^[+()\s0-9-]+$/.test(q)) {
    const digits = q.replace(/\D/g, '')
    if (
      digits &&
      [
        (r.phone || '').replace(/\D/g, ''),
        (r.phone || '').replace('+92 ', '0').replace(/\D/g, ''),
        r.cnic.replaceAll('-', ''),
      ].some((v) => v.includes(digits))
    )
      return true
  }
  return [
    r.batch,
    r.course,
    r.org,
    r.city,
    ...(privateView ? [displayName(r, true)] : [r.id, r.name, r.cnic, r.phone || '']),
  ].some((v) => v.toLowerCase().includes(q))
}
export const displayName = (row: Student, privateView: boolean) =>
  privateView ? 'Student ' + String(row.alias ?? row.order + 1).padStart(4, '0') : row.name
export function summarize(rows: Student[]) {
  const grads = rows.filter((s) => s.status === 'Graduated')
  const jobs = grads.filter((s) => s.job).sort((a, b) => a.job!.order - b.job!.order)
  const checks = grads.filter((s) => s.checked).length
  const due = grads.filter((s) => s.due && !s.unavailable)
  const dropped = rows.filter((s) => s.status === 'Dropped').length
  const verified = jobs.filter((s) => s.job!.verified).length
  const overdue = due.filter((s) => s.due === 'Overdue').length
  const batches = new Set(rows.map((s) => s.batch)).size
  return { total: rows.length, grads, jobs, checks, due, dropped, verified, overdue, batches }
}
export type Summary = ReturnType<typeof summarize>
