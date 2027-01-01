import { addDays, differenceInCalendarDays, parseISO, format } from 'date-fns'
import { latest, today, type Check, type Learner } from '@/academics/model'
import type { Due } from '@/lib/records'

export const methods = ['Call', 'WhatsApp', 'Email', 'Visit']
export const types = ['Formal job', 'Freelance', 'Self-employed']
export const results = [
  'Completed',
  'Retained',
  'Left job',
  'Seeking',
  'Higher study',
  'No response',
  'Unreachable',
]
export const modes = ['On-site', 'Remote', 'Hybrid']
export const relevance = ['In field', 'Related', 'Outside field']
export const sources = ['Company referral', 'Own effort', 'Job fair', 'Training partner', 'Other']
export const days = [30, 90, 180]
export const offset = (date: string, d: number) => format(addDays(parseISO(date), d), 'yyyy-MM-dd')
export function urgency(date?: string, now = today()): Due | undefined {
  if (!date) return
  const d = differenceInCalendarDays(parseISO(date), parseISO(now))
  return d < 0 ? 'Overdue' : d === 0 ? 'Due today' : d <= 7 ? 'Due soon' : undefined
}
export const done = (c: Check) => !['No response', 'Unreachable'].includes(c.outcome)
export const job = (r: Learner) => r.work.find((j) => !j.ended)
export function schedule(r: Learner, d: number, date?: string, method = 'Call') {
  r.days = d
  r.method = method
  r.next = date
  r.due = urgency(date)
  r.reminder = undefined
}
export function advance(r: Learner, c: Check) {
  r.checks.unshift(c)
  r.log = c
  if (!done(c)) {
    if (!r.job && c.outcome === 'Unreachable') r.outcome = 'Unreachable'
    schedule(r, c.days, offset(today(), 3), c.method)
    return
  }
  r.checked = true
  if (!r.job && (c.outcome === 'Seeking' || c.outcome === 'Higher study')) r.outcome = c.outcome
  if (c.days === r.days || !r.next) {
    const next = days.find(
      (n) => n > c.days && !r.checks.some((p) => p.workId === c.workId && p.days === n && done(p))
    )
    const date = job(r)?.date ?? latest(r)?.ended
    // A late check should not immediately make the next reminder overdue.
    const target = next && date ? offset(date, next) : undefined
    const due = next && target && target <= today() ? offset(today(), next - c.days) : target
    schedule(r, next ?? c.days, due, c.method)
  }
}
export function sync(r: Learner) {
  r.work.sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order)
  const j = job(r)
  r.job = j
  r.outcome = !j
    ? 'Seeking'
    : j.type === 'Formal job'
      ? 'Placed (Formal)'
      : j.type === 'Freelance'
        ? 'Freelancing'
        : 'Self-employed'
}
export function retention(r: Learner, n: number) {
  const c = r.checks.find(
    (c) => c.days === n && c.workId === job(r)?.key && ['Retained', 'Left job'].includes(c.outcome)
  )
  return c?.outcome ?? (r.next && r.days === n && !r.unavailable ? (r.due ?? 'Scheduled') : 'Pending')
}
// Convert the old queue once. New records use absolute local calendar dates.
export function migrate(rows: Learner[], fresh = false) {
  const now = today()
  const jobs = rows.filter((r) => r.job && r.year === '2026').sort((a, b) => a.job!.order - b.job!.order)
  const unchecked = rows
    .filter((r) => r.status === 'Graduated' && !r.checked && r.year === '2026')
    .sort((a, b) => Number(!!b.due) - Number(!!a.due))
  for (const r of rows) {
    if (r.status !== 'Graduated') continue
    for (const j of r.work) j.key ??= r.id + '-' + j.order
    for (const c of r.checks) c.workId ??= job(r)?.key
    if (r.due)
      schedule(
        r,
        r.days,
        offset(now, r.due === 'Overdue' ? -3 : r.due === 'Due today' ? 0 : 4),
        r.order % 2 ? 'Call' : 'WhatsApp'
      )
    else if (!r.checked) schedule(r, 30, offset(now, 12 + (Math.abs(r.order) % 51)))
    if (!fresh) continue
    if (unchecked.indexOf(r) >= 28 && !r.checks.length)
      r.checks.push({
        time: offset(now, -10),
        days: r.days,
        method: 'Call',
        staff: 'Ahmed Raza',
        outcome: 'No response',
        note: 'Waiting for a return call.',
      })
  }
  if (!fresh || jobs.length !== 610) return
  let count = 0
  jobs.forEach((r, i) => {
    const j = r.work[0]
    r.job = j
    j.mode = i === 1 ? 'Remote' : i === 2 ? 'On-site' : j.mode
    j.source = i === 1 ? 'Own effort' : i === 2 ? 'Job fair' : sources[i % 4]
    j.relevance = i === 2 || i >= 497 ? (i % 3 ? 'Related' : 'Outside field') : 'In field'
    if (i >= 3) j.salary = i <= 304 ? 50000 + (i % 5) * 5000 : i <= 451 ? 70000 : 110000 + (i % 5) * 5000
    const e = latest(r)!
    e.ended = [offset(j.date, -(25 + (i % 23))), e.date].sort()[1]
    r.month = Number(e.ended.slice(5, 7)) - 1
    if (!r.checked || i === 1 || i === 2 || count >= 350) return
    const c = r.checks[0]
    c.outcome = count++ < 310 ? 'Retained' : 'Left job'
    c.note =
      c.outcome === 'Retained'
        ? 'Employment confirmed at 90 days.'
        : 'Original role ended by the 90-day check.'
  })
  const delta = 78500 * 610 - jobs.reduce((sum, r) => sum + r.job!.salary, 0)
  jobs.slice(-150).forEach((r, i) => {
    r.work[0].salary += Math.trunc(delta / 150) + (i < Math.abs(delta % 150) ? Math.sign(delta) : 0)
  })
  const moved = unchecked
    .slice()
    .reverse()
    .find((r) => r.due === 'Due soon')!
  schedule(moved, moved.days, offset(now, 9))
  schedule(jobs[1], 90, offset(now, 5))
}
export const mean = (a: number[]) => (a.length ? Math.round(a.reduce((s, n) => s + n, 0) / a.length) : 0)
export function metrics(rows: Learner[]) {
  const grads = rows.filter((r) => r.status === 'Graduated')
  const jobs = grads.filter((r) => job(r)).sort((a, b) => a.job!.order - b.job!.order)
  const pay = jobs.map((r) => r.job!.salary).sort((a, b) => a - b)
  const delays = grads.flatMap((r) => {
    const d = latest(r)?.ended
    return d && r.work.length
      ? [differenceInCalendarDays(parseISO(r.work.at(-1)!.date), parseISO(d))]
      : []
  })
  function retained(n: number) {
    const all = jobs.map((r) => retention(r, n))
    return {
      yes: all.filter((x) => x === 'Retained').length,
      total: all.filter((x) => x === 'Retained' || x === 'Left job').length,
    }
  }
  return {
    grads,
    jobs,
    drops: rows.filter((r) => r.status === 'Dropped'),
    verified: jobs.filter((r) => r.job!.verified).length,
    field: jobs.filter((r) => job(r)?.relevance === 'In field').length,
    checked: grads.filter((r) => r.checked).length,
    delay: mean(delays),
    sample: delays.length,
    avg: mean(pay),
    median: pay.length
      ? (pay[Math.floor(pay.length / 2)] + pay[Math.floor((pay.length - 1) / 2)]) / 2
      : 0,
    retained,
  }
}
