import { isValid, parseISO } from 'date-fns'
import { z } from 'zod'
import { accounts, type Role } from '@/lib/session'
import {
  byId,
  capacity,
  digits,
  formalCNIC,
  instructorId,
  latest,
  linked,
  names,
  openBatch,
  phoneNumber,
  project,
  type Fields,
  type Item,
  type Kind,
  type Learner,
  type School,
  type Task,
  type Work,
} from './model'

export class Invalid extends Error {
  constructor(
    message: string,
    readonly field?: string
  ) {
    super(message)
  }
}
function requireThat(ok: unknown, message: string, field?: string): asserts ok {
  if (!ok) throw new Invalid(message, field)
}
export const validDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  isValid(parseISO(date)) &&
  date >= '1900-01-01' &&
  date <= '2100-12-31'
const email = z.string().email()
export const validPhone = (v: string, mobile = true) =>
  /^(?:\+92|0092|92|0)?[\d\s()-]+$/.test(v.trim()) &&
  (mobile ? /^3\d{9}$/ : /^\d{9,10}$/).test(digits(v))
export const sameCNIC = (school: School, cnic: string, id?: string) =>
  school.students.find((s) => s.id !== id && s.cnic === formalCNIC(cnic))
export function canManage(role: Role) {
  return role === 'Admin' || role === 'Coordinator'
}
export function nextStudentId(s: School, year: string) {
  const next =
    s.students.reduce(
      (m, r) => (r.id.startsWith('LMS-' + year + '-') ? Math.max(m, Number(r.id.slice(9))) : m),
      0
    ) + 1
  return 'LMS-' + year + '-' + String(next).padStart(4, '0')
}
function uniqueCode(s: School, kind: Kind, v: Fields, id?: string) {
  const peers = s.items.filter((b) => b.id !== id && b.kind === kind)
  const normalize = (value: string) => value.trim().toLowerCase()
  if (kind !== 'instructors') {
    requireThat(
      /^[A-Z0-9][A-Z0-9_-]{1,29}$/.test(v.code),
      'Use 2 to 30 letters, numbers, hyphens or underscores.',
      'code'
    )
    requireThat(!peers.some((o) => o.code === v.code), 'This code is already in use.', 'code')
  }
  if (kind !== 'batches')
    requireThat(
      !peers.some(
        (o) =>
          normalize(o.name) === normalize(v.name) ||
          (kind === 'courses' && normalize(o.title) === normalize(v.title))
      ),
      'This name is already in use.',
      kind === 'courses' ? 'title' : 'name'
    )
  if (v.email)
    requireThat(
      !peers.some((o) => o.email?.toLowerCase() === v.email.toLowerCase()),
      'This email is already in use.',
      'email'
    )
}
function validNumber(v: Fields, key: string, min: number, max: number) {
  requireThat(
    /^\d+$/.test(v[key]) &&
      Number.isInteger(Number(v[key])) &&
      Number(v[key]) >= min &&
      Number(v[key]) <= max,
    'Enter a whole number from ' + min + ' to ' + max + '.',
    key
  )
  return Number(v[key])
}
function batchFor(s: School, v: Fields) {
  const b = byId(s, v.batchId)
  requireThat(b?.kind === 'batches', 'Choose an existing batch.', 'batchId')
  requireThat(openBatch(s, b), 'This batch or one of its partners is inactive.', 'batchId')
  return b
}
export type Change = { item?: Item; students: Learner[]; message: string; year?: string }
export function apply(s: School, t: Task, values: Fields, role: Role): Change {
  const v = Object.fromEntries(Object.entries(values).map(([k, val]) => [k, val.trim()]))
  const type = t.type
  const canGrade = type === 'progress' && role === 'Instructor'
  requireThat(canManage(role) || canGrade, 'This role cannot change this record.')
  for (const k of ['date', 'registered', 'start', 'end'])
    if (k in v) requireThat(validDate(v[k]), 'Enter a valid date in YYYY-MM-DD format.', k)
  if (v.email) requireThat(email.safeParse(v.email).success, 'Enter a valid email.', 'email')
  if (v.phone) {
    requireThat(
      validPhone(v.phone, type !== 'organizations'),
      type === 'organizations'
        ? 'Enter a Pakistani landline or mobile number.'
        : 'Enter a Pakistani mobile number, for example 0300 1234567.',
      'phone'
    )
    v.phone = phoneNumber(v.phone)
  }
  if (v.whatsapp) {
    requireThat(validPhone(v.whatsapp), 'Enter a valid Pakistani mobile number.', 'whatsapp')
    v.whatsapp = phoneNumber(v.whatsapp)
  }
  if (Object.hasOwn(names, type)) {
    const kind = type as Kind
    const old = t.id ? byId(s, t.id) : undefined
    if (t.id) requireThat(old?.kind === kind, 'The selected record no longer exists.')
    if (v.code) v.code = v.code.toUpperCase()
    if (kind === 'courses') {
      validNumber(v, 'weeks', 1, 520)
      validNumber(v, 'hours', 1, 10000)
      v.name = old?.title === v.title ? old.name : v.title
    }
    requireThat(
      v.name?.length >= 2,
      'Enter at least two characters.',
      kind === 'courses' ? 'title' : 'name'
    )
    uniqueCode(s, kind, v, t.id)
    const item: Item = {
      ...v,
      name: v.name,
      id: t.id ?? crypto.randomUUID(),
      kind,
      created: old?.created ?? (old ? '0' : String(s.revision + 1)),
      active: v.active || 'yes',
    }
    if (kind === 'batches') {
      item.active = ['Running', 'Scheduled'].includes(v.status) ? 'yes' : 'no'
      const seats = validNumber(v, 'seats', 1, 10000)
      requireThat(v.start < v.end, 'End date must follow the start date.', 'end')
      for (const k of ['organizations', 'courses', 'instructors']) {
        const parent = byId(s, v[k])
        requireThat(
          parent?.kind === k && (parent.active === 'yes' || old?.[k] === parent.id),
          'Select an active ' + names[k as Kind].toLowerCase() + '.',
          k
        )
      }
      if (old) {
        const taken = capacity(s, old).taken
        requireThat(seats >= taken, 'This batch already has ' + taken + ' occupied seats.', 'seats')
        const used = s.students.some((r) => r.enrollments.some((e) => e.batchId === old.id))
        if (used)
          requireThat(
            old.start.slice(0, 4) === v.start.slice(0, 4),
            'A batch with enrollment history must keep its academic year.',
            'start'
          )
        if (old.status !== v.status && item.active === 'yes')
          requireThat(linked(s, item), 'Activate the associated records before reopening the batch.')
      }
    }
    return {
      item,
      students: [],
      message: names[kind] + (old ? ' updated' : ' added'),
      year: kind === 'batches' ? item.start.slice(0, 4) : undefined,
    }
  }
  const ids = t.ids ?? (t.id ? [t.id] : v.studentId ? [v.studentId] : [])
  const targets = s.students.filter((r) => ids.includes(r.id))
  requireThat(targets.length === ids.length, 'A selected record no longer exists.')
  const map = new Map(s.items.map((i) => [i.id, i]))
  const update = (students: Learner[], message: string, year?: string): Change => ({
    students: students.map((r) => project(r, map)),
    message,
    year,
  })
  const one = targets[0]
  if (type === 'archive' || type === 'restore' || type === 'availability') {
    requireThat(targets.length, 'Choose at least one student.')
    if (type === 'restore') {
      const need = new Map<string, number>()
      for (const r of targets) {
        const e = latest(r)
        if (r.archived && e && e.state !== 'Dropped') need.set(e.batchId, (need.get(e.batchId) ?? 0) + 1)
      }
      for (const [id, n] of need) {
        const b = map.get(id)!
        requireThat(
          capacity(s, b).free >= n,
          'Increase seat capacity in ' + b.code + ' before restoring these students.'
        )
      }
    }
    return update(
      targets.map((r) =>
        type === 'availability'
          ? { ...r, unavailable: !r.unavailable }
          : { ...r, archived: type === 'archive' }
      ),
      type === 'availability'
        ? 'Contact availability updated'
        : targets.length +
            ' student' +
            (targets.length === 1 ? '' : 's') +
            (type === 'archive' ? ' archived' : ' restored')
    )
  }
  if (type === 'student') {
    requireThat(v.name.length >= 2, 'Enter the full student name.', 'name')
    requireThat(/^\d{5}-\d{7}-\d$/.test(v.cnic), 'Enter all 13 CNIC digits.', 'cnic')
    requireThat(!sameCNIC(s, v.cnic, t.id), 'This CNIC already belongs to another student.', 'cnic')
    requireThat(v.phone, 'Enter a phone number.', 'phone')
    const year = v.registered.slice(0, 4)
    const alias = Math.max(0, ...s.students.map((r) => r.alias)) + 1
    const row: Learner = {
      ...(one ?? {
        id: nextStudentId(s, year),
        order: Math.min(...s.students.map((r) => r.order), 0) - 1,
        alias,
        batch: '',
        course: '',
        org: '',
        instructor: '',
        month: 0,
        status: 'Registered',
        days: 30,
        checked: false,
        enrollments: [],
        work: [],
        checks: [],
      }),
      name: v.name,
      phone: v.phone,
      cnic: v.cnic,
      city: v.city,
      year,
      contact: {
        guardian: v.guardian,
        whatsapp: v.whatsapp,
        email: v.email,
        education: v.education,
        registered: v.registered,
        notes: v.notes,
      },
    }
    if (one?.enrollments.length)
      requireThat(
        v.registered <= one.enrollments[0].date,
        'Registration cannot be after first enrollment.',
        'registered'
      )
    if (!one && v.batchId) {
      const b = batchFor(s, v)
      requireThat(capacity(s, b).free > 0, 'This batch is full.', 'batchId')
      requireThat(v.registered <= b.end, 'Registration cannot be after the batch ends.', 'registered')
      row.enrollments = [
        {
          batchId: b.id,
          date: v.registered > b.start ? v.registered : b.start,
          attendance: 0,
          state: 'Enrolled',
        },
      ]
    }
    const current = project(row, map)
    return update(
      [current],
      one ? 'Student profile updated' : 'Student registered · ' + row.id,
      current.year
    )
  }
  requireThat(
    targets.length && targets.every((r) => !r.archived),
    'Choose an active student.',
    'studentId'
  )
  if (type === 'enroll' || type === 'transfer') {
    const b = batchFor(s, v)
    requireThat(
      targets.every((r) => !r.enrollments.some((e) => e.batchId === b.id)),
      'A selected student already has an enrollment in this batch.',
      'batchId'
    )
    requireThat(
      targets.every((r) =>
        type === 'transfer' ? r.status === 'Enrolled' : ['Registered', 'Dropped'].includes(r.status)
      ),
      type === 'transfer'
        ? 'Only current enrollments can transfer.'
        : 'Select unassigned or dropped students. Transfer an existing enrollment instead.',
      'studentId'
    )
    requireThat(
      capacity(s, b).free >= targets.length,
      'This batch has only ' + capacity(s, b).free + ' free seats.',
      'batchId'
    )
    requireThat(v.date <= b.end, 'Enrollment must be on or before the batch end date.', 'date')
    const students = targets.map((r) => {
      const all = structuredClone(r.enrollments)
      const e = all.at(-1)
      requireThat(
        v.date >= (e?.ended ?? e?.date ?? r.contact.registered),
        'Choose a date on or after registration and previous training.',
        'date'
      )
      if (type === 'transfer' && e) {
        e.state = 'Transferred'
        e.ended = v.date
        e.reason = 'Transferred to ' + b.code
      }
      all.push({
        batchId: b.id,
        date: v.date,
        state: 'Enrolled',
        attendance: type === 'transfer' ? (e?.attendance ?? 0) : 0,
      })
      return { ...r, enrollments: all }
    })
    return update(
      students,
      type === 'transfer'
        ? 'Transfer complete'
        : targets.length + ' enrollment' + (targets.length > 1 ? 's' : '') + ' saved',
      b.start.slice(0, 4)
    )
  }
  const row = structuredClone(one)
  const e = latest(row)
  if (canGrade)
    requireThat(
      e && map.get(e.batchId)?.instructors === instructorId,
      'This student is outside your assigned batches.'
    )
  if (type === 'placement') {
    requireThat(row.status === 'Graduated', 'Only graduates can have placements.')
    const job: Work = {
      title: v.title,
      company: v.company,
      salary: validNumber(v, 'salary', 1, 999999999),
      verified: v.verified === 'yes',
      mode: v.mode,
      type: v.type,
      location: v.location,
      date: v.date,
      month: Number(v.date.slice(5, 7)) - 1,
      source: v.source,
      relevance: v.relevance,
      order: Math.min(...s.students.map((r) => r.job?.order ?? 0)) - 1,
    }
    requireThat(
      v.date >= (e?.ended ?? e?.date ?? row.contact.registered),
      'Placement cannot predate graduation.',
      'date'
    )
    row.work.unshift(job)
    row.work.sort((a, b) => b.date.localeCompare(a.date))
    row.job = row.work[0]
    row.outcome =
      row.work[0].type === 'Formal job'
        ? 'Placed (Formal)'
        : row.work[0].type === 'Freelance'
          ? 'Freelancing'
          : 'Self-employed'
    return update([row], 'Placement recorded')
  }
  if (type === 'check') {
    requireThat(
      row.status === 'Graduated' && !row.unavailable,
      'Only available graduates can be contacted.'
    )
    requireThat(v.note?.length >= 3, 'Enter at least three characters about the outcome.', 'note')
    const entry = {
      note: v.note,
      staff: accounts[role].name,
      method: v.method,
      time: new Date().toISOString(),
      outcome: v.outcome,
      days: Number(v.days),
    }
    row.checks.unshift(entry)
    row.log = entry
    if (entry.outcome !== 'No response') {
      row.checked = true
      if (row.days === entry.days) row.due = undefined
    }
    return update([row], 'Follow-up saved for ' + row.name)
  }
  requireThat(e?.state === 'Enrolled', 'Select a current enrollment.')
  if (type !== 'drop') {
    e.attendance = validNumber(v, 'attendance', 0, 100)
    e.score = v.score || type === 'graduate' ? validNumber(v, 'score', 0, 100) : undefined
  }
  if (type === 'drop' || type === 'graduate') {
    requireThat(v.date >= e.date, 'The decision date cannot precede enrollment.', 'date')
    e.ended = v.date
    if (type === 'graduate') {
      e.state = 'Graduated'
      e.certificate = 'CERT-' + row.id.slice(4) + '-' + String(row.enrollments.length).padStart(2, '0')
      row.month = Number(v.date.slice(5, 7)) - 1
      row.outcome = 'Seeking'
    } else {
      requireThat(v.reason?.length >= 3, 'Enter a dropout reason.', 'reason')
      e.state = 'Dropped'
      e.reason = v.reason
    }
  }
  return update(
    [row],
    type === 'graduate'
      ? 'Graduated · ' + e.certificate
      : type === 'drop'
        ? 'Dropout recorded'
        : 'Academic progress saved'
  )
}
