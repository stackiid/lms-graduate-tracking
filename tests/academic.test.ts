import { describe, test, expect } from 'vitest'
import {
  baseSchool,
  formalCNIC,
  phoneNumber,
  capacity,
  ofKind,
  scopeSchool,
  latest,
  byId,
  type School,
  type Fields,
  type Task,
} from '../src/academics/model'
import { seedYear } from '../src/lib/seed'
import { apply, validPhone, type Change } from '../src/academics/commands'

const admin = (s: School, t: Task, v: Fields = {}) => apply(s, t, v, 'Admin')
function update(s: School, c: Change): School {
  const ids = c.students.map((r) => r.id)
  return {
    ...s,
    items: c.item ? [...s.items.filter((i) => i.id !== c.item?.id), c.item] : s.items,
    students: [...s.students.filter((r) => !ids.includes(r.id)), ...c.students],
  }
}
const first = baseSchool(seedYear())
const details = {
  name: 'Test Learner',
  phone: '03001234567',
  cnic: '12345-6789012-3',
  city: 'Karachi',
  registered: '2026-01-02',
  education: 'Intermediate',
  notes: '',
  email: '',
  guardian: '',
  whatsapp: '',
}
const batchId = '2026-NAV-LHR-09'
const id = 'LMS-2026-1249'
function fresh(s = first) {
  return update(s, admin(s, { type: 'student' }, details))
}
function enrolled() {
  const s = fresh()
  return update(s, admin(s, { type: 'enroll', id }, { batchId, date: '2026-02-02' }))
}
describe('Academic records', () => {
  test('initializes both years, keeping existing check notes and links', () => {
    const old = seedYear()
    old[0].log = { method: 'Visit', note: 'Prior record', staff: 'Teacher', time: '2026-01-15' }
    const base = baseSchool([...old, ...seedYear('2025')])
    expect(base.students[0].checks[0].note).toBe('Prior record')
    expect(ofKind(base, 'batches')).toHaveLength(84)
    expect(base.students.every((r) => byId(base, latest(r)!.batchId))).toBe(true)
    expect(
      scopeSchool(first, 'Instructor').students.every((r) => r.instructor === 'Ayesha Siddiqui')
    ).toBe(true)
  })
  test('formats phone numbers and CNIC digits and checks reserved identities', () => {
    expect(formalCNIC('1234567890123')).toBe(details.cnic)
    expect(phoneNumber('03001234567')).toBe('+92 300 1234567')
    expect(validPhone('02001234567')).toBe(false)
    expect(validPhone('03a001234567')).toBe(false)
    const s = fresh()
    expect(s.students.at(-1)?.id).toBe(id)
    expect(s.students.at(-1)?.status).toBe('Registered')
    expect(() => fresh(s)).toThrow('CNIC')
    expect(() => admin(s, { type: 'student' }, { ...details, cnic: '123' })).toThrow('CNIC')
    expect(() => admin(s, { type: 'student' }, { ...details, phone: '123' })).toThrow('mobile')
  })
  test('archive frees one seat and restore preserves the enrollment', () => {
    const s = enrolled()
    const b = byId(s, batchId)!
    const archived = update(s, admin(s, { type: 'archive', ids: [id] }))
    expect(capacity(archived, b).free).toBe(capacity(s, b).free + 1)
    expect(admin(archived, { type: 'restore', id }).students[0].enrollments).toHaveLength(1)
  })
  test('checks duplicate enrollment, invalid schedule, full batch and inactive partners', () => {
    const s = enrolled()
    const b = byId(s, batchId)!
    expect(() => admin(s, { type: 'enroll', id }, { batchId, date: '2026-02-02' })).toThrow('already')
    expect(() => admin(s, { type: 'batches', id: b.id }, { ...b, end: b.start })).toThrow('End date')
    expect(() => admin(s, { type: 'batches', id: b.id }, { ...b, seats: '1' })).toThrow('occupied')
    const full = update(s, {
      students: [],
      item: { ...b, seats: String(capacity(s, b).taken) },
      message: '',
    })
    expect(() =>
      admin(full, { type: 'student' }, { ...details, cnic: '99999-9999999-9', batchId })
    ).toThrow('full')
    const off = update(s, {
      students: [],
      item: { ...byId(s, b.organizations)!, active: 'no' },
      message: '',
    })
    expect(() =>
      admin(off, { type: 'student' }, { ...details, cnic: '99999-9999999-9', batchId })
    ).toThrow('inactive')
  })
  test('validates grades and generates a stable certificate', () => {
    const s = enrolled()
    expect(() =>
      admin(s, { type: 'graduate', id }, { attendance: '123', score: '92', date: '2026-03-05' })
    ).toThrow('whole number')
    const graduated = admin(
      s,
      { type: 'graduate', id },
      { attendance: '90', score: '93', date: '2026-03-05' }
    ).students[0]
    expect(latest(graduated)?.certificate).toBe('CERT-2026-1249-01')
    expect(graduated.status).toBe('Graduated')
    expect(graduated.outcome).toBe('Seeking')
  })
  test('preserves prior results on transfer and dropout', () => {
    const s = enrolled()
    const transferred = admin(
      s,
      { type: 'transfer', id },
      { batchId: '2026-PSEB-KHI-14', date: '2026-05-02' }
    )
    const r = transferred.students[0]
    expect(r.batch).toBe('PSEB-KHI-14')
    expect(r.enrollments[0].state).toBe('Transferred')
    expect(latest(r)?.state).toBe('Enrolled')
    const moved = update(s, transferred)
    const dropped = admin(moved, { type: 'drop', id }, { date: '2026-09-02', reason: 'Relocation' })
      .students[0]
    expect(dropped.status).toBe('Dropped')
    expect(latest(dropped)?.reason).toBe('Relocation')
    expect(() => admin(moved, { type: 'transfer', id }, { batchId, date: '2026-05-03' })).toThrow(
      'already'
    )
  })
  test('instructors can grade assigned students only and viewers cannot edit', () => {
    const s = enrolled()
    const v = { attendance: '67', score: '0' }
    expect(latest(apply(s, { type: 'progress', id }, v, 'Instructor').students[0])?.score).toBe(0)
    const other = s.students.find((r) => r.status === 'Enrolled' && r.instructor !== 'Ayesha Siddiqui')!
    expect(() => apply(s, { type: 'progress', id: other.id }, v, 'Instructor')).toThrow('outside')
    expect(() => apply(s, { type: 'archive', id }, {}, 'Viewer')).toThrow('role')
    expect(() => apply(s, { type: 'graduate', id }, v, 'Instructor')).toThrow('role')
  })
  test('bulk enrollment is atomic when someone is ineligible', () => {
    const s = fresh()
    expect(() =>
      admin(s, { type: 'enroll', ids: [id, s.students[1].id] }, { batchId, date: '2026-03-01' })
    ).toThrow()
    expect(s.students.at(-1)?.status).toBe('Registered')
  })
})
