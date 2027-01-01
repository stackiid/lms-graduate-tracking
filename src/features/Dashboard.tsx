import { useRef, useEffect, useState } from 'react'
import { m } from 'motion/react'
import { animate } from 'animejs'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faDownload,
  faUserPlus,
  faAward,
  faUserSlash,
  faBriefcase,
  faArrowTrendUp,
  faClipboardCheck,
} from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { Choice, Empty } from '@/components/common'
import { useDashboard } from '@/lib/dashboard'
import { defaults, displayName, filtered, type FilterKey, type Student } from '@/lib/records'
import { number, pct } from '@/lib/utils'
import { yearsIn } from '@/academics/model'
import { accounts } from '@/lib/session'

const fields: [FilterKey, string][] = [
  ['year', 'Year'],
  ['org', 'Organization'],
  ['course', 'Course'],
  ['instructor', 'Instructor'],
  ['batch', 'Batch'],
]
export function Heading() {
  const { open, role, filters, setFilters, all, stats, toast, school } = useDashboard()
  return (
    <>
      <div className="headline">
        <div>
          <h1>{role} Dashboard</h1>
          <p>
            {role === 'Instructor'
              ? 'Enrollment, graduation, and career outcomes for your assigned batches.'
              : role === 'Viewer'
                ? 'Explore training and placement outcomes. Student identities are masked.'
                : 'Monitor enrollment, graduation, verified placements, and 30/90/180-day follow-up coverage across partner institutions.'}
          </p>
        </div>
        <Button className="primary" onClick={() => open('export')}>
          <Icon icon={faDownload} />
          Export Report
        </Button>
      </div>
      <section className="filters panel" aria-label="Dashboard filters">
        {fields.map(([key, label], i) => {
          const scope =
            key === 'year'
              ? all
              : filtered(
                  all,
                  Object.fromEntries(fields.slice(1, i).map(([field]) => [field, filters[field]]))
                )
          const options =
            key === 'year'
              ? yearsIn(school)
              : Array.from(new Set(scope.map((r) => r[key]).filter(Boolean))).sort()
          const allLabel =
            key === 'year'
              ? undefined
              : key === 'batch'
                ? 'All Batches (' + options.length + ')'
                : 'All ' + label + 's'
          return (
            <Choice
              key={key}
              label={label}
              all={allLabel}
              value={filters[key]}
              options={options}
              change={(v) => {
                if (filters[key] === v) return
                const next = { ...filters, [key]: v }
                fields.slice(i + 1).forEach(([k]) => {
                  next[k] = ''
                })
                setFilters(next)
              }}
            />
          )
        })}
        <Button
          variant="outline"
          onClick={() => {
            setFilters(defaults)
            toast('Dashboard filters reset')
          }}
        >
          Reset Filters
        </Button>
      </section>
      <span className="sr-only" role="status">
        {number(stats.total)} matching students in {filters.year}
      </span>
    </>
  )
}
function Counter({ value, percent = false }: { value: number; percent?: boolean }) {
  const { compact } = useDashboard()
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(0)
  const format = (x: number) => (percent ? x.toFixed(1) + '%' : number(Math.round(x)))
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const state = { current: last.current }
    last.current = value
    if (compact || state.current === value) {
      node.textContent = format(value)
      return
    }
    const animation = animate(state, {
      current: value,
      duration: 620,
      ease: 'outCubic',
      onUpdate: () => {
        node.textContent = format(state.current)
      },
      onComplete: () => {
        node.textContent = format(value)
      },
    })
    return () => {
      animation.cancel()
    }
  }, [value, compact, percent])
  return <span ref={ref}>{format(value)}</span>
}
export function Metrics() {
  const { stats, compact } = useDashboard()
  const { total, dropped, checks, batches, verified } = stats
  const g = stats.grads.length,
    p = stats.jobs.length
  const metrics = [
    {
      label: 'Enrolled',
      value: total,
      desc: batches + ' active ' + (batches === 1 ? 'batch' : 'batches'),
      icon: faUserPlus,
      tone: 'blue',
    },
    {
      label: 'Graduated',
      value: g,
      desc: pct(g, total) + ' (' + number(g) + ' / ' + number(total) + ')',
      icon: faAward,
      tone: 'green',
    },
    {
      label: 'Dropped',
      value: dropped,
      desc: pct(dropped, total) + ' (' + number(dropped) + ' / ' + number(total) + ')',
      icon: faUserSlash,
      tone: 'red',
    },
    {
      label: 'Placed',
      value: p,
      desc: number(verified) + ' verified · ' + number(p - verified) + ' pending',
      icon: faBriefcase,
      tone: 'leaf',
    },
    {
      label: 'Placement Rate',
      value: g ? (p / g) * 100 : 0,
      desc: number(p) + ' placed / ' + number(g) + ' grads',
      icon: faArrowTrendUp,
      tone: 'blue',
    },
    {
      label: 'Follow-up Coverage',
      value: g ? (checks / g) * 100 : 0,
      desc: number(checks) + ' / ' + number(g) + ' graduates',
      icon: faClipboardCheck,
      tone: 'cyan',
    },
  ]
  return (
    <section aria-label="Key metrics" className="metrics">
      {metrics.map((v, i) => (
        <m.article
          className="panel metric"
          key={v.label}
          initial={compact ? false : { opacity: 0, y: 9 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: compact ? 0 : i * 0.045 }}
        >
          <div className={'tile ' + v.tone}>
            <Icon icon={v.icon} />
          </div>
          <h2>{v.label}</h2>
          <strong>
            <Counter value={v.value} percent={i >= 4} />
          </strong>
          <p>{v.desc}</p>
        </m.article>
      ))}
    </section>
  )
}
export function Badge({ label }: { label: string }) {
  const color = [
    'Graduated',
    'Verified',
    'Completed',
    'Formal job',
    'Running',
    'Active',
    'Placed',
    'Available',
    'Retained',
    'Applied',
    'Ready',
  ].includes(label)
    ? 'green'
    : label.endsWith(' overdue') ||
        ['Dropped', 'Overdue', 'Cancelled', 'Archived', 'Left job', 'Ended', 'Unreachable'].includes(
          label
        )
      ? 'red'
      : ['Due soon', 'Due today', 'Unverified', 'Inactive', 'Unavailable', 'Full', 'Paused'].includes(
            label
          )
        ? 'amber'
        : 'blue'
  return <span className={'badge ' + color}>{label}</span>
}
export function Person({ row, detail }: { row: Student; detail?: boolean }) {
  const { masked, open } = useDashboard()
  return (
    <button className="person" onClick={() => open('student', row)}>
      <b>{displayName(row, masked)}</b>
      {detail && (
        <small>
          {row.city}
          {!masked && ' · ' + row.id}
        </small>
      )}
    </button>
  )
}
export function DueList({ rows }: { rows: Student[] }) {
  const { canLog, open, masked } = useDashboard()
  return (
    <div className="list">
      {rows.length === 0 && <Empty>All caught up. No checks due.</Empty>}
      {rows.map((r) => (
        <div key={r.id} className="due-row">
          <div>
            <Person row={r} />
            <small>
              {r.days}-day check · {r.org} {r.city}
            </small>
          </div>
          <div className="actions">
            <Badge label={r.due!} />
            <Button
              size="xs"
              variant="outline"
              aria-label={(canLog ? 'Log check for ' : 'View check for ') + displayName(r, masked)}
              onClick={() => open(canLog ? 'log' : 'student', r)}
            >
              {canLog ? 'Log' : 'View'}
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
export const jobType = (row: Student) =>
  row.outcome === 'Placed (Formal)'
    ? 'Formal job'
    : row.outcome === 'Freelancing'
      ? 'Freelance'
      : 'Self-employed'
export function Recent() {
  const { stats, rows, open, masked, role, filters } = useDashboard()
  const [showAll, setShowAll] = useState(false)
  return (
    <div className="recent-grid">
      <section className="panel table-panel">
        <div className="block-title">
          <div>
            <h2>Recent Student Registrations</h2>
            <p>
              {role === 'Instructor'
                ? 'Latest enrollments in your batches'
                : Object.values(filters).slice(1).some(Boolean)
                  ? 'Latest enrollments matching your filters'
                  : 'Latest enrollments across Lahore, Karachi, and Islamabad'}
            </p>
          </div>
          <button className="link" onClick={() => open('students')}>
            View All
          </button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Org</th>
              <th>Course</th>
              <th>Batch</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 4).map((r) => (
              <tr key={r.id}>
                <td>
                  <Person row={r} detail />
                </td>
                <td data-label="Org">{r.org}</td>
                <td data-label="Course">{r.course}</td>
                <td data-label="Batch" className="code">
                  {r.batch}
                </td>
                <td data-label="Status">
                  <Badge label={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty>No registrations in this selection.</Empty>}
      </section>
      <section className="panel table-panel">
        <div className="block-title">
          <div>
            <h2>Due Follow-ups</h2>
            <p>30, 90, and 180-day retention checks</p>
          </div>
          <button onClick={() => open('follow-ups')} className="shrink-0">
            <Badge label={stats.overdue ? stats.overdue + ' overdue' : 'View all'} />
          </button>
        </div>
        <DueList rows={stats.due.slice(0, 4)} />
      </section>
      <section className="panel table-panel wide">
        <div className="block-title">
          <div>
            <h2>Recent Placements</h2>
            <p>
              {masked
                ? 'Graduate outcomes by employment type'
                : 'Graduate outcomes and starting compensation in PKR'}
            </p>
          </div>
          <button className="link" onClick={() => open('placements')}>
            View Placements
          </button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Graduate</th>
              <th>Company / Client</th>
              <th>Job Title</th>
              <th>Type</th>
              {!masked && <th>Salary (PKR)</th>}
              <th>Verification</th>
            </tr>
          </thead>
          <tbody>
            {stats.jobs.slice(0, showAll ? 10 : 3).map((r) => (
              <tr key={r.id}>
                <td>
                  <Person row={r} />
                </td>
                <td data-label="Company / Client">{masked ? 'Private' : r.job!.company}</td>
                <td data-label="Job title">{r.job!.title}</td>
                <td data-label="Type">
                  <Badge label={jobType(r)} />
                </td>
                {!masked && <td data-label="Salary (PKR)">PKR {number(r.job!.salary)}</td>}
                <td data-label="Verification">
                  <Badge label={r.job!.verified ? 'Verified' : 'Unverified'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!stats.jobs.length ? (
          <Empty>No placements in this selection.</Empty>
        ) : (
          stats.jobs.length > 3 && (
            <button className="more link" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : 'Show more placements'}
            </button>
          )
        )}
      </section>
      {(role === 'Instructor' || masked) && (
        <small className="wide text-muted-foreground">{accounts[role].access}</small>
      )}
    </div>
  )
}
