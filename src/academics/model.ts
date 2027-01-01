import { read } from '@/lib/session'
import type { User } from '@/lib/users'
import { format, parseISO, isValid } from 'date-fns'
import { courses, instructors, orgs, type Student } from '@/lib/records'
import type { Role } from '@/lib/session'

export const names = {
  organizations: 'Organization',
  courses: 'Course',
  instructors: 'Instructor',
  batches: 'Batch',
} as const
export type Kind = keyof typeof names
export type Fields = Record<string, string>
export type Item = Fields & { kind: Kind; id: string; name: string; active: string }
export type Enrollment = {
  batchId: string
  date: string
  state: 'Enrolled' | 'Graduated' | 'Dropped' | 'Transferred'
  attendance: number
  score?: number
  certificate?: string
  reason?: string
  ended?: string
}
export type Check = NonNullable<Student['log']> & { days: number; outcome: string; workId?: string }
export type Work = NonNullable<Student['job']> & {
  date: string
  mode: string
  source: string
  relevance: string
  type: string
  location: string
  key?: string
  ended?: string
  reason?: string
}
export type Learner = Student & {
  contact: Fields
  phone: string
  alias: number
  enrollments: Enrollment[]
  checks: Check[]
  work: Work[]
  next?: string
  method?: string
  reminder?: string
}
export type School = {
  items: Item[]
  students: Learner[]
  revision: number
  users?: User[]
  assigned?: string
}
export type Action =
  | Kind
  | 'student'
  | 'archive'
  | 'restore'
  | 'availability'
  | 'enroll'
  | 'progress'
  | 'graduate'
  | 'drop'
  | 'transfer'
  | 'placement'
  | 'check'
  | 'schedule'
  | 'verify'
  | 'endWork'
  | 'user'
export type Task = {
  type: Action
  id?: string
  workKey?: string
  replaceKey?: string
  ids?: string[]
  batchId?: string
}
export const academicPages = [
  'students',
  'student',
  'organizations',
  'courses',
  'instructors',
  'batches',
  'enrollments',
  'placements',
  'follow-ups',
  'reports',
  'settings',
  'import',
  'users',
]
export const isAcademic = (page?: string) => !!page && academicPages.includes(page)
export const today = () => format(new Date(), 'yyyy-MM-dd')
export function prettyDate(value?: string) {
  if (!value) return 'Not recorded'
  const d = parseISO(value)
  const pattern = read('lms:date')
  return isValid(d)
    ? format(d, pattern === 'dd/MM/yyyy' || pattern === 'yyyy-MM-dd' ? pattern : 'dd MMM yyyy')
    : 'Invalid date'
}
export function formalCNIC(value: string) {
  const n = value.replace(/\D/g, '').slice(0, 13)
  return [n.slice(0, 5), n.slice(5, 12), n.slice(12)].filter(Boolean).join('-')
}
export function digits(value: string) {
  return value.replace(/\D/g, '').replace(/^(0092|92|0)/, '')
}
export function phoneNumber(value: string) {
  const n = digits(value)
  if (!n) return value
  const split = n.startsWith('3') ? 3 : 2
  return '+92 ' + n.slice(0, split) + ' ' + n.slice(split)
}
export const latest = (r: Learner) => r.enrollments.at(-1)
export const byId = (school: School, id: string) => school.items.find((i) => i.id === id)
export const ofKind = (school: School, kind: Kind) => school.items.filter((i) => i.kind === kind)
export function belongsTo(batch: Item, item: Item) {
  return item.kind === 'batches' ? batch.id === item.id : batch[item.kind] === item.id
}
export function capacity(school: School, batch: Item) {
  const taken = school.students.filter(
    (r) =>
      !r.archived &&
      r.enrollments.some((e) => e.batchId === batch.id && ['Enrolled', 'Graduated'].includes(e.state))
  ).length
  return { taken, free: Number(batch.seats) - taken }
}
export const linked = (s: School, b: Item) =>
  ['organizations', 'courses', 'instructors'].every((k) => byId(s, b[k])?.active === 'yes')
export const openBatch = (s: School, b: Item) =>
  ['Running', 'Scheduled'].includes(b.status) && linked(s, b)
export const instructorId = 'instructor-0'
export function scopeSchool(data: School, role: Role, assigned = instructorId): School {
  if (role === 'Admin') return data
  data = { ...data, users: undefined, assigned }
  if (role !== 'Instructor') return data
  const batches = ofKind(data, 'batches').filter((i) => i.instructors === assigned)
  const ids = new Set(batches.flatMap((b) => [b.id, b.organizations, b.courses, b.instructors]))
  const students = data.students
    .filter((r) => ids.has(latest(r)?.batchId ?? '') && !r.archived)
    .map((r) => ({ ...r, enrollments: r.enrollments.filter((e) => ids.has(e.batchId)) }))
  return { ...data, items: data.items.filter((i) => ids.has(i.id)), students }
}
export const yearsIn = (s: School) =>
  Array.from(
    new Set([
      '2026',
      '2025',
      ...ofKind(s, 'batches').map((b) => b.start.slice(0, 4)),
      ...s.students.map((r) => r.year),
    ])
  )
    .sort()
    .reverse()
export const classLabel = (b: Item, s: School) =>
  b.code + ' · ' + byId(s, b.courses)?.name + ' (' + byId(s, b.organizations)?.name + ')'
export const trainingCities = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Multan',
  'Peshawar',
  'Quetta',
  'Faisalabad',
  'Hyderabad',
  'Sialkot',
  'Gujranwala',
  'Sukkur',
  'Bahawalpur',
  'Abbottabad',
  'Gujrat',
  'Sargodha',
  'Mardan',
  'Other',
]
export const education = [
  'Matric',
  'Intermediate',
  'DAE',
  'Diploma',
  'BS Computer Science',
  'BS Software Engineering',
  'Bachelors',
  'Masters',
  'PhD',
  'Other',
]
export const modeList = ['On-campus', 'Online', 'Hybrid']
export const titleFor = (s: School, r: Learner) =>
  byId(s, byId(s, latest(r)?.batchId ?? '')?.courses ?? '')?.title || r.course
export const courseCodes = ['MERN', 'PY', 'MOB', 'AIC', 'DM', 'GD']
const titles = [
  'MERN Stack Development',
  'Python Development',
  'Mobile App Development',
  'AI & Cloud Computing',
  'Digital Marketing',
  'Graphic Design',
]
const categories = [
  'Software Engineering',
  'Data Science',
  'Software Engineering',
  'Cloud Computing',
  'Business',
  'Design',
]
export const baseSchool = (roster: Student[]): School => {
  const items: Item[] = []
  orgs.forEach((name, i) =>
    items.push({
      kind: 'organizations',
      id: 'org-' + i,
      name,
      code: ['NAV', 'PSEB', 'BQ', 'INT'][i],
      partner: ['Government', 'Government', 'NGO', 'Internal'][i],
      agreement: 'MOU-2026-0' + (i + 1),
      person: ['Tariq Mahmood', 'Asim Khan', 'Saleha Akhtar', 'Rehman Ali'][i],
      phone: '+92 300 000101' + i,
      email: 'training' + i + '@example.org',
      active: 'yes',
    })
  )
  courses.forEach((name, i) =>
    items.push({
      kind: 'courses',
      id: 'course-' + i,
      name,
      title: titles[i],
      code: 'WEB-' + courseCodes[i] + '-30' + i,
      category: categories[i],
      weeks: String([16, 12, 16, 24, 10, 14][i]),
      hours: String([320, 240, 320, 480, 200, 280][i]),
      description: [
        'React, Node.js, MongoDB, REST APIs and deployment.',
        'Python programming, data analysis and APIs.',
        'Build, test and publish mobile applications.',
        'Cloud infrastructure and applied machine learning.',
        'Content strategy, SEO and reporting.',
        'Typography, visual identity and layout.',
      ][i],
      active: 'yes',
    })
  )
  instructors.forEach((name, i) =>
    items.push({
      kind: 'instructors',
      id: 'instructor-' + i,
      name,
      qualification: i === 3 ? 'MS Software Engineering (NUST)' : 'MS Computer Science',
      specializations: titles[i % 6] + ', ' + titles[(i + 1) % 6],
      city: trainingCities[i % 8],
      employment: i % 4 === 2 ? 'Visiting' : 'Full-time',
      phone: '+92 300 00010' + String(20 + i),
      email: 'instructor' + i + '@example.org',
      active: 'yes',
    })
  )
  const batches = new Map<string, Item>()
  const counts = new Map<string, number>()
  const students = roster.map((r): Learner => {
    const n = r.order
    const year = r.year
    const bid = year + '-' + r.batch
    const maryam = r.id === 'LMS-2026-0417'
    counts.set(bid, (counts.get(bid) ?? 0) + 1)
    if (!batches.has(bid)) {
      const batch: Item = {
        kind: 'batches',
        id: bid,
        name: r.course + ' Cohort ' + r.batch.slice(-2),
        code: r.batch + (year === '2025' ? '-25' : ''),
        organizations: 'org-' + orgs.indexOf(r.org),
        courses: 'course-' + courses.indexOf(r.course),
        instructors: 'instructor-' + instructors.indexOf(r.instructor),
        centre: r.city,
        start: year + '-01-15',
        end: year + '-12-31',
        seats: '35',
        mode: modeList[n % 3],
        status: year === '2025' ? 'Completed' : 'Running',
        notes: '',
        active: 'yes',
      }
      batches.set(bid, batch)
    }
    const date = year + '-01-' + String(15 - (n % 14)).padStart(2, '0')
    const phone = '+92 300 ' + String((year === '2026' ? 1000000 : 2000000) + n)
    const grad = r.status === 'Graduated'
    const e: Enrollment = {
      batchId: bid,
      date: year + '-01-15',
      state: grad ? 'Graduated' : r.status === 'Dropped' ? 'Dropped' : 'Enrolled',
      attendance: maryam ? 94 : 70 + (n % 31),
      score: grad ? (maryam ? 91 : 60 + (n % 41)) : undefined,
      certificate: grad ? (maryam ? 'PSEB-26-8812' : 'CERT-' + r.id.slice(4)) : undefined,
      reason: r.status === 'Dropped' ? 'Personal circumstances' : undefined,
      ended: grad
        ? year + '-' + String(r.month + 1).padStart(2, '0') + '-24'
        : r.status === 'Dropped'
          ? year + '-04-17'
          : undefined,
    }
    const work: Work[] = r.job
      ? [
          {
            ...r.job,
            date: year + '-' + String(r.job.month + 1).padStart(2, '0') + '-27',
            mode: maryam ? 'Remote' : ['On-site', 'Remote', 'Hybrid'][n % 3],
            type:
              r.outcome === 'Placed (Formal)'
                ? 'Formal job'
                : r.outcome === 'Freelancing'
                  ? 'Freelance'
                  : 'Self-employed',
            source: 'Company referral',
            relevance: 'In field',
            location: r.city,
          },
        ]
      : []
    const checks: Check[] = r.log
      ? [{ ...r.log, days: r.days, outcome: 'Completed' }]
      : r.checked
        ? [
            {
              days: 90,
              outcome: 'Completed',
              time: year + '-12-29T10:00:00',
              method: 'WhatsApp',
              staff: 'Ayesha Siddiqui',
              note: r.job ? 'Confirmed current employment.' : 'Graduate status reviewed.',
            },
          ]
        : []
    if (maryam)
      checks.push({
        days: 30,
        outcome: 'Placed',
        time: year + '-12-28T09:00:00',
        method: 'Call',
        staff: 'Salman Tariq',
        note: 'Verified the offer letter.',
      })
    return {
      ...r,
      phone,
      alias: (year === '2025' ? 2000 : 0) + n + 1,
      contact: {
        guardian: '',
        whatsapp: phone,
        email: maryam ? 'maryam.tahir@example.pk' : 'student' + year + n + '@example.org',
        education: maryam ? 'BS Computer Science' : education[4 + (n % 4)],
        registered: date,
        notes: '',
      },
      enrollments: [e],
      checks,
      work,
    }
  })
  for (const [id, b] of batches) {
    b.seats = String(Math.max(35, (counts.get(id) ?? 0) + 5))
    items.push(b)
  }
  return { items, students, revision: 0 }
}
// Join names by stable IDs so edits propagate to every screen and historical reference.
export function project(r: Learner, lookup: Map<string, Item>): Learner {
  const e = latest(r)
  if (!e) return r
  const b = lookup.get(e.batchId)!
  return {
    ...r,
    org: lookup.get(b.organizations)!.name,
    course: lookup.get(b.courses)!.name,
    instructor: lookup.get(b.instructors)!.name,
    batch: b.code,
    year: b.start.slice(0, 4),
    status: e.state === 'Transferred' ? 'Registered' : e.state,
  }
}
