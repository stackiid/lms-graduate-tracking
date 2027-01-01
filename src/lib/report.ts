import { format } from 'date-fns'
import { outcomes, type Summary, type Filters, type Student } from './records'
import { pct } from './utils'
export function monthly(s: Summary) {
  return Array.from({ length: 12 }, (_, i) => ({
    month: format(new Date(2026, i, 1), 'MMM'),
    Graduates: s.grads.filter((r) => r.month <= i).length,
    Placements: s.jobs.filter((r) => r.job!.month <= i).length,
  }))
}
export function performance(s: Summary, org: string) {
  return [s.grads.filter((r) => r.org === org).length, s.jobs.filter((r) => r.org === org).length]
}
export function encode(value: string | number) {
  const str = String(value)
  return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(str) ? "'" : '') + str.replaceAll('"', '""') + '"'
}
export function reportCsv(s: Summary, filters: Filters, rows: Student[]) {
  const g = s.grads.length,
    p = s.jobs.length
  const lines = [
    ['LMS Graduate Tracking & Placement System', 'Demonstration data'],
    ['Academic year', filters.year],
    ['Organization', filters.org || 'All'],
    ['Course', filters.course || 'All'],
    ['Instructor', filters.instructor || 'All'],
    ['Batch', filters.batch || 'All'],
    [],
    ['Metric', 'Value'],
    ['Enrolled', s.total],
    ['Active batches', s.batches],
    ['Graduated', g],
    ['Dropped', s.dropped],
    ['Placed', p],
    ['Verified', s.verified],
    ['Pending verification', p - s.verified],
    ['Placement rate', pct(p, g)],
    ['Graduates checked', s.checks],
    ['Follow-up coverage', pct(s.checks, g)],
    ['Overdue', s.overdue],
    [],
    ['Organization', 'Graduated', 'Placed', 'Placement rate'],
    ...Array.from(new Set(rows.map((r) => r.org))).map((org) => {
      const [gr, j] = performance(s, org)
      return [org, gr, j, pct(j, gr)]
    }),
    [],
    ['Course', 'Enrolled'],
    ...Array.from(new Set(rows.map((r) => r.course))).map((c) => [
      c,
      rows.filter((r) => r.course === c).length,
    ]),
    [],
    ['Outcome', 'Graduates'],
    ...outcomes.map((o) => [o, s.grads.filter((r) => r.outcome === o).length]),
    [],
    ['Month', 'Cumulative graduates', 'Cumulative placements'],
    ...monthly(s).map((m) => [m.month, m.Graduates, m.Placements]),
  ]
  return '\uFEFF' + lines.map((line) => line.map(encode).join(',')).join('\r\n')
}
export function downloadReport(s: Summary, filters: Filters, rows: Student[]) {
  const url = URL.createObjectURL(
    new Blob([reportCsv(s, filters, rows)], { type: 'text/csv;charset=utf-8;' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'LMS-Dashboard-' + filters.year + '.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
