import { it, expect } from 'vitest'
import { baseSchool, today, type Learner, type Fields, type School } from '../src/academics/model'
import { seedYear } from '../src/lib/seed'
import { apply } from '../src/academics/commands'
import { metrics, migrate, offset, urgency, job, retention } from '../src/outcomes/tracking'
import { demoUsers } from '../src/lib/users'
import { decode, snapshot } from '../src/system/backup'
import { formats, matchHeaders, previewRows } from '../src/outcomes/imports'
import { workbook, parseTable } from '../src/outcomes/sheets'
import { unzipSync, strFromU8 } from 'fflate'
const school: School = { ...baseSchool([...seedYear(), ...seedYear('2025')]), users: demoUsers() }
migrate(school.students, true)
const rows = school.students.filter((r) => r.year === '2026')
const mary = rows[1]
const role = {
  title: 'Developer',
  salary: '99000',
  verified: 'yes',
  type: 'Formal job',
  location: 'Karachi',
  date: '2026-12-30',
  mode: 'Remote',
  company: 'Practice Co',
  source: 'Company referral',
  relevance: 'In field',
}
const change = (r: Learner, values: Fields) =>
  apply({ ...school, students: [r] }, { type: 'check', id: r.id }, values, 'Admin').students[0]
it('matches the instructor figures from the underlying data', () => {
  const s = metrics(rows)
  expect([s.jobs.length, s.avg, s.median, s.field, s.verified, s.checked, s.delay]).toEqual([
    610, 78500, 70000, 496, 480, 751, 34,
  ])
  expect(s.retained(90)).toEqual({ yes: 310, total: 350 })
  expect(s.grads.filter((r) => !r.checks.length)).toHaveLength(28)
  expect(
    ['Overdue', 'Due today', 'Due soon'].map((v) => rows.filter((r) => r.due === v).length)
  ).toEqual([14, 9, 23])
})
it('uses local calendar days with a seven day reminder window', () => {
  const now = '2026-12-31'
  expect([-1, 0, 1, 7, 8].map((n) => urgency(offset(now, n), now))).toEqual([
    'Overdue',
    'Due today',
    'Due soon',
    'Due soon',
    undefined,
  ])
})
it('advances the schedule only on completed contact', () => {
  const attempt = { note: 'Contact outcome', days: '90', method: 'Call', outcome: 'Unreachable' }
  const missed = change(rows[6], attempt)
  expect(missed.checked).toBe(false)
  expect(missed.next).toBe(offset(today(), 3))
  const reached = change(missed, { ...attempt, outcome: 'Completed' })
  expect(reached.days).toBe(180)
  expect(reached.checked).toBe(true)
  expect(change(reached, { ...attempt, days: '180', outcome: 'Completed' }).next).toBeUndefined()
})
it('keeps distinct jobs and retention results, rejects duplicates and ends the current job', () => {
  const r = apply(school, { type: 'placement', id: mary.id, replaceKey: job(mary)?.key }, role, 'Admin')
    .students[0]
  expect(r.work).toHaveLength(2)
  expect(r.work[1].ended).toBe(role.date)
  expect(retention(r, 90)).toBe('Pending')
  const next = { ...school, students: [r] }
  expect(() => apply(next, { type: 'placement', id: r.id }, role, 'Admin')).toThrow('already')
  const ended = apply(
    next,
    { type: 'endWork', id: r.id, workKey: r.work[0].key },
    { date: role.date, reason: 'Expired' },
    'Admin'
  ).students[0]
  expect(ended.job).toBeUndefined()
  expect(ended.work).toHaveLength(2)
})
it('round trips the catalog, accounts, enrollment, schedules and jobs', () => {
  const s = decode(snapshot(school))
  expect(s.students).toHaveLength(school.students.length)
  expect(s.students[1].job?.salary).toBe(95000)
  expect(() => decode(snapshot({ ...s, items: [] }))).toThrow()
  expect(() => decode(snapshot({ ...s, students: [mary, mary] }))).toThrow('duplicate')
})
it('preview validates all four template types and leaves source untouched', async () => {
  for (const mode of Object.keys(formats) as (keyof typeof formats)[]) {
    const fields = formats[mode]
    const headers = fields.map((f) => f[1]),
      sample = fields.map((f) => f[2])
    const r = await previewRows(
      school,
      demoUsers()[0],
      mode,
      [headers, sample, sample],
      matchHeaders(mode, headers),
      () => {}
    )
    expect(r[0].issue, mode).toBe('')
    expect(r[1].issue).toBeTruthy()
  }
  expect(mary.work).toHaveLength(1)
})
it('quotes spreadsheet text safely and rejects ambiguous CSV', async () => {
  const sheet = workbook([
    {
      name: 'A & B',
      rows: [
        ['Label', 'Count'],
        ['=2+1', 2],
      ],
    },
  ])
  const parts = unzipSync(new Uint8Array(await sheet.arrayBuffer()))
  expect(strFromU8(parts['xl/worksheets/sheet1.xml'])).toContain('<t xml:space="preserve">=2+1</t>')
  await expect(parseTable(new File(['First,First\nA,B'], 'input.csv'))).rejects.toThrow('distinct')
})
it('protects administrator and staff account scopes', () => {
  const u = { name: 'Design Test', email: 'other@example.org', role: 'Viewer', active: 'yes' }
  expect(() => apply(school, { type: 'user' }, u, 'Coordinator')).toThrow('administrators')
  expect(() => apply(school, { type: 'user', id: 'Admin' }, u, 'Admin')).toThrow('administrator')
  expect(() => apply(school, { type: 'user' }, { ...u, role: 'Instructor' }, 'Admin')).toThrow(
    'instructor'
  )
})
