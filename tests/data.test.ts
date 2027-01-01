import { describe, expect, it } from 'vitest'
import { seedYear } from '../src/lib/seed'
import { defaults, filtered, matchStudent, summarize } from '../src/lib/records'
import { monthly, performance, reportCsv } from '../src/lib/report'
import { pct } from '../src/lib/utils'
import { accounts, authenticate, demoPass, roles } from '../src/lib/session'

const rows = seedYear(),
  summary = summarize(rows)
describe('Figma dashboard', () => {
  it('reproduces the six figures from records', () => {
    expect([
      summary.total,
      summary.grads.length,
      summary.dropped,
      summary.jobs.length,
      pct(summary.jobs.length, summary.grads.length),
      pct(summary.checks, summary.grads.length),
    ]).toEqual([1248, 892, 114, 610, '68.4%', '84.2%'])
    expect([summary.overdue, summary.checks, summary.verified, summary.batches]).toEqual([
      14, 751, 480, 42,
    ])
    expect(summary.due.filter((r) => r.due === 'Due today')).toHaveLength(9)
    expect(summary.due.filter((r) => r.due === 'Due soon')).toHaveLength(23)
  })
  it('has consistent and unique records', () => {
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
    expect(new Set(rows.map((r) => r.cnic)).size).toBe(rows.length)
    expect(new Set(rows.map((r) => r.instructor)).size).toBe(20)
    expect(rows.every((r) => !r.job || (r.status === 'Graduated' && r.job.month >= r.month))).toBe(true)
    expect(rows.every((r) => !(r.checked && r.due))).toBe(true)
    expect(summary.grads.every((r) => r.outcome)).toBe(true)
    expect(rows[1].name).toBe('Maryam Tahir')
    expect(rows[1].id).toBe('LMS-2026-0417')
    expect(rows[1].job?.salary).toBe(95000)
  })
  it('matches partner and course breakdowns', () => {
    expect(['NAVTTC', 'PSEB', 'Bano Qabil', 'Internal'].map((org) => performance(summary, org))).toEqual(
      [
        [350, 252],
        [240, 181],
        [220, 134],
        [82, 43],
      ]
    )
    expect(filtered(rows, { course: 'MERN Stack' })).toHaveLength(350)
    expect(filtered(rows, { batch: 'NAV-LHR-09', org: 'PSEB' })).toHaveLength(0)
    expect(summarize(filtered(rows, { instructor: accounts.Instructor.name })).batches).toBe(3)
    expect(monthly(summary).at(-1)).toEqual({ month: 'Dec', Graduates: 892, Placements: 610 })
  })
  it('keeps years separate and handles empty data', () => {
    expect(filtered([...rows, ...seedYear('2025')], defaults)).toHaveLength(1248)
    expect(pct(0, 0)).toBe('0.0%')
    expect(reportCsv(summarize([]), defaults, [])).not.toMatch(/NaN|Infinity/)
  })
  it('exports the current aggregate only', () => {
    const filteredRows = filtered(rows, { org: 'NAVTTC' })
    const csv = reportCsv(summarize(filteredRows), { ...defaults, org: 'NAVTTC' }, filteredRows)
    expect(csv).toContain('"Placed","252"')
    expect(csv).toContain('"Placement rate","72.0%"')
    expect(csv).not.toContain(rows[0].name)
    expect(csv).not.toContain(rows[0].cnic)
  })
  it('respects demo account lookup and masking', () => {
    for (const role of roles) expect(authenticate(accounts[role].email, demoPass)).toBe(role)
    expect(authenticate(accounts.Admin.email, 'wrong')).toBeUndefined()
    expect(matchStudent(rows[1], 'Maryam', false)).toBe(true)
    expect(matchStudent(rows[1], 'Maryam', true)).toBe(false)
    expect(matchStudent(rows[1], rows[1].cnic, true)).toBe(false)
  })
})
