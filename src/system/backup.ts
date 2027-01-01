import { z } from 'zod'
import { roles } from '@/lib/session'
import { outcomes } from '@/lib/records'
import { validDate } from '@/academics/commands'
import { names, type School } from '@/academics/model'
import { job as currentJob } from '@/outcomes/tracking'
const text = z.string().max(2400)
const id = text.min(1).max(150)
const day = text.refine(validDate)
const time = text.refine((v) => !isNaN(Date.parse(v)))
const user = z.object({
  id,
  name: id,
  role: z.enum(roles),
  email: z.string().email(),
  active: z.boolean(),
  assigned: id.optional(),
  last: time.optional(),
})
const catalog = z
  .object({
    id,
    kind: z.enum(Object.keys(names) as (keyof typeof names)[]),
    name: id,
    active: z.enum(['yes', 'no']),
  })
  .catchall(text)
const entry = z.object({
  batchId: id,
  date: day,
  state: z.enum(['Enrolled', 'Dropped', 'Graduated', 'Transferred']),
  attendance: z.int().min(0).max(100),
  score: z.int().min(0).max(100).optional(),
  reason: text.optional(),
  certificate: text.optional(),
  ended: day.optional(),
})
const check = z.object({ time, method: text, note: text, staff: text })
const job = z.object({
  company: id,
  title: id,
  salary: z.int().positive(),
  verified: z.boolean(),
  month: z.int().min(0).max(11),
  order: z.number(),
})
const record = z.object({
  id,
  name: id,
  alias: z.int().positive(),
  phone: id,
  year: z.string().regex(/^\d{4}$/),
  cnic: text.regex(/^\d{5}-\d{7}-\d$/),
  city: id,
  order: z.number(),
  org: text,
  course: text,
  instructor: text,
  batch: text,
  contact: z.object({ registered: day }).catchall(text),
  checked: z.boolean(),
  outcome: z.enum(outcomes).optional(),
  status: z.enum(['Enrolled', 'Graduated', 'Dropped', 'Registered']),
  days: z.number(),
  month: z.number(),
  archived: z.boolean().optional(),
  unavailable: z.boolean().optional(),
  next: day.optional(),
  method: text.optional(),
  reminder: text.optional(),
  log: check.optional(),
  job: job.optional(),
  enrollments: z.array(entry),
  checks: z.array(check.extend({ days: z.int(), outcome: text, workId: text.optional() })),
  work: z.array(
    job.extend({
      key: id,
      date: day,
      mode: id,
      source: id,
      relevance: id,
      type: id,
      location: id,
      ended: day.optional(),
      reason: text.optional(),
    })
  ),
})
const schema = z.object({
  format: z.literal('LMS-3'),
  users: z.array(user).min(4),
  students: z.array(record).max(50000),
  items: z.array(catalog),
})
export function snapshot(s: School) {
  return JSON.stringify({
    format: 'LMS-3',
    created: new Date().toISOString(),
    students: s.students,
    items: s.items,
    users: s.users,
  })
}
export function decode(raw: string): School {
  const parsed = schema.safeParse(JSON.parse(raw))
  if (!parsed.success) throw Error('Invalid or incompatible backup. Use an LMS JSON backup from Phase 3 or 4.')
  const { users, items, students } = parsed.data
  function unique(keys: (number | string)[]) {
    if (new Set(keys).size !== keys.length) throw Error('Backup contains duplicate records.')
  }
  unique(users.map((x) => x.id))
  unique(users.map((x) => x.email.toLowerCase()))
  unique(students.map((x) => x.id))
  unique(students.map((x) => x.cnic))
  unique(students.map((x) => x.alias))
  unique(items.map((i) => i.id))
  const lookup = new Map(items.map((item) => [item.id, item]))
  for (const role of roles)
    if (!users.some((u) => u.id === role && u.role === role && (role !== 'Admin' || u.active)))
      throw Error('The built-in accounts are missing.')
  for (const u of users)
    if (u.role === 'Instructor' && lookup.get(u.assigned ?? '')?.kind !== 'instructors')
      throw Error('Invalid instructor assignment.')
  const school: School = { users, students, items, revision: 0 }
  for (const i of items) {
    if (i.kind !== 'instructors' && !i.code) throw Error('Missing catalog code.')
    if (i.kind === 'courses' && !i.title) throw Error('Missing course title.')
    if (
      i.kind === 'batches' &&
      (!validDate(i.start) ||
        !validDate(i.end) ||
        !Number.isInteger(Number(i.seats)) ||
        Number(i.seats) < 1 ||
        ['organizations', 'courses', 'instructors'].some((k) => lookup.get(i[k])?.kind !== k))
    )
      throw Error('A linked batch is invalid.')
  }
  for (const r of school.students) {
    if (
      !/^LMS-\d{4}-\d+$/.test(r.id) ||
      r.enrollments.some((e) => lookup.get(e.batchId)?.kind !== 'batches') ||
      (r.enrollments.at(-1)?.state ?? 'Registered') !== r.status
    )
      throw Error('An enrollment is invalid.')
    unique(r.work.map((j) => j.key!))
    r.job = currentJob(r)
  }
  return school
}
