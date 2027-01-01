import { useState } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faDownload,
  faPrint,
  faFileExcel,
  faFilePdf,
  faFileCsv,
} from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from '@/components/ui/dialog'
import { useDashboard } from '@/lib/dashboard'
import { Filter, PageTitle, unique } from '@/academics/shared'
import { latest, type Learner } from '@/academics/model'
import { pct, number } from '@/lib/utils'
import { metrics, mean, job, types } from './tracking'
import { csv, saveAs, Tabs, Tiles, type Card } from './widgets'
import type { Sheet } from './sheets'
import { usePrefs } from '@/system/preferences'
const tabs = ['Overview & Organizations', 'Employer Report', 'Dropout Analysis', 'Metric Definitions']
const formulas: Sheet = {
  name: 'Metric Definitions',
  rows: [
    ['Metric', 'How it is calculated'],
    [
      'Graduation rate',
      'Graduates / (graduates + dropouts). Current training, transfers and unassigned registrations are excluded from the denominator.',
    ],
    [
      'Placement rate',
      'Graduates with an active placement / all graduates. Multiple roles count once, using the latest active start date. Verification is reported separately.',
    ],
    [
      'Follow-up coverage',
      'Graduates with at least one completed check / all graduates. Unreachable and no response attempts do not count as completed checks.',
    ],
    [
      'Not checked',
      'Graduates with no completed check, including paused contacts. Never contacted means no attempts at all among available graduates.',
    ],
    [
      'Average time to placement',
      'Average calendar days from graduation to the first recorded job, including ended roles.',
    ],
    [
      '90-day and 180-day retention',
      'Latest explicit retained outcomes / (retained + left job) for the selected milestone on current placements. Pending and generic contacts are excluded.',
    ],
    [
      'In-field relevance',
      'Latest active placements marked In field / graduates with an active placement.',
    ],
    [
      'Verified outcomes',
      'Active placements with evidence checked / graduates with an active placement.',
    ],
    [
      'Monthly salary',
      'Arithmetic mean and median of reported monthly PKR amounts across the latest active roles.',
    ],
    [
      'Dropout rate',
      'Dropped students / students with a current or finished enrollment. Each student is counted once in their latest batch.',
    ],
    [
      'Scope',
      'Year follows batch start. Archived records are excluded. Zero denominators display as 0.0%. Ranking requires at least 15 graduates.',
    ],
  ],
}
function grid(s: Sheet) {
  return (
    <section className="panel report-grid" key={s.name}>
      <h2>{s.name}</h2>
      <table aria-label={s.name}>
        <thead>
          <tr>
            {s.rows[0].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.rows.slice(1).map((r, i) => (
            <tr key={i}>
              {r.map((v, k) => (
                <td key={k} data-label={s.rows[0][k]}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {s.rows.length < 2 && <p className="empty">No records in this selection.</p>}
    </section>
  )
}
function groups(rows: Learner[], key: (r: Learner) => string) {
  const grouped = new Map<string, Learner[]>()
  for (const row of rows) {
    const k = key(row)
    if (!grouped.has(k)) grouped.set(k, [])
    grouped.get(k)!.push(row)
  }
  return Array.from(grouped).sort((a, b) => b[1].length - a[1].length)
}
export default function Reports() {
  const { school, filters, masked, toast } = useDashboard()
  const [current, tab] = useState(tabs[0])
  const [show, dialog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [output, choose] = useState(usePrefs((s) => s.export))
  const [scope, limit] = useState('All reports')
  const [org, partner] = useState(filters.org)
  const [course, subject] = useState(filters.course)
  const [batch, cohort] = useState(filters.batch)
  const [instructor, teacher] = useState(filters.instructor)
  const base = school.students.filter(
    (r) => !r.archived && r.year === filters.year && r.status !== 'Registered'
  )
  const rows = base.filter(
    (r) =>
      (!org || r.org === org) &&
      (!course || r.course === course) &&
      (!batch || r.batch === batch) &&
      (!instructor || r.instructor === instructor)
  )
  const m = metrics(rows),
    n = m.grads.length,
    p = m.jobs.length,
    d = m.drops.length
  const overall: Card[] = [
    ['Graduation Rate', pct(n, n + d), n + ' / ' + number(n + d) + ' finished'],
    ['Placement Rate', pct(p, n), p + ' / ' + n + ' graduates'],
    ['Not-Checked Graduates', n - m.checked, pct(n - m.checked, n) + ' of ' + n + ' graduates'],
    ['Avg Time to Placement', m.delay + ' days', m.sample + ' first placements'],
  ]
  const report: Sheet = {
    name: 'Organization performance',
    rows: [
      [
        'Organization',
        'Enrolled',
        'Graduates',
        'Dropped',
        'Placed',
        'Placement rate',
        'Verified',
        'Coverage',
      ],
      ...groups(rows, (r) => r.org).map(([name, group]) => {
        const g = metrics(group)
        return [
          name,
          group.length,
          g.grads.length,
          g.drops.length,
          g.jobs.length,
          pct(g.jobs.length, g.grads.length),
          g.verified,
          pct(g.checked, g.grads.length),
        ]
      }),
    ],
  }
  const courses: Sheet = {
    name: 'Course ranking',
    rows: [
      ['Course', 'Graduated', 'Placed', 'Placement rate', 'Avg days to placement'],
      ...groups(rows, (r) => r.course)
        .map(([name, group]) => ({ name, ...metrics(group) }))
        .filter((r) => r.grads.length >= 15)
        .sort((a, b) => b.jobs.length / b.grads.length - a.jobs.length / a.grads.length)
        .map((r) => [
          r.name,
          r.grads.length,
          r.jobs.length,
          pct(r.jobs.length, r.grads.length),
          r.delay,
        ]),
    ],
  }
  const employer: Sheet = {
    name: 'Employer outcomes',
    rows: [
      [
        'Company or client',
        'Placements',
        'Verified',
        'In field',
        'Average PKR',
        '90-day retention',
        '180-day retention',
      ],
      ...groups(m.jobs, (r) => (masked ? 'Private employers' : r.job!.company.split(' · ')[0])).map(
        ([name, group]) => {
          const e = metrics(group)
          return [
            name,
            group.length,
            e.verified,
            e.field,
            masked ? 'Masked' : e.avg,
            ...[90, 180].map((days) => {
              const check = e.retained(days)
              return pct(check.yes, check.total) + ' (' + check.yes + '/' + check.total + ')'
            }),
          ]
        }
      ),
    ],
  }
  const distribution: Sheet = {
    name: 'Employment types',
    rows: [
      ['Type', 'Graduates', 'Share of placements', 'Mean PKR'],
      ...types.map((type) => {
        const set = m.jobs.filter((r) => job(r)?.type === type)
        return [
          type,
          set.length,
          pct(set.length, p),
          masked ? 'Masked' : mean(set.map((r) => r.job!.salary)),
        ]
      }),
    ],
  }
  const churn: Sheet = {
    name: 'Dropout by course',
    rows: [
      ['Course', 'Enrolled', 'Dropped', 'Dropout rate'],
      ...groups(rows, (r) => r.course).map(([name, group]) => {
        const count = group.filter((r) => r.status === 'Dropped').length
        return [name, group.length, count, pct(count, group.length)]
      }),
    ],
  }
  const reasons: Sheet = {
    name: 'Reasons for leaving',
    rows: [
      ['Reason group', 'Students', 'Share of dropouts'],
      ...groups(m.drops, (r) => {
        const reason = latest(r)?.reason?.toLowerCase() ?? ''
        return /financial|cost|money|fee/.test(reason)
          ? 'Financial'
          : /health|medical/.test(reason)
            ? 'Health'
            : /work|job/.test(reason)
              ? 'Employment'
              : /personal|family/.test(reason)
                ? 'Personal or family'
                : /relocat|travel|transport/.test(reason)
                  ? 'Travel or relocation'
                  : 'Other'
      }).map(([reason, group]) => [reason, group.length, pct(group.length, d)]),
    ],
  }
  const sections = [[report, courses], [employer, distribution], [churn, reasons], [formulas]]
  const shown = sections[tabs.indexOf(current)]
  const title = [filters.year, org, course, instructor, batch].filter(Boolean).join(' / ')
  const summary: Sheet = {
    name: 'Summary',
    rows: [
      ['Selection', title, 'Basis'],
      ...overall.map(([k, v, sub]) => [k, v, sub ?? '']),
      ['Follow-up coverage', pct(m.checked, n), m.checked + ' / ' + n],
      ['In field', pct(m.field, p), m.field + ' / ' + p],
      ['Verified', pct(m.verified, p), m.verified + ' / ' + p],
    ],
  }
  const tables = [summary, ...(scope === 'All reports' ? sections.flat() : shown)]
  async function download() {
    if (busy) return
    setBusy(true)
    const name = 'LMS-Partner-' + filters.year
    try {
      if (output === 'CSV')
        csv(
          name,
          tables.flatMap((t) => [[t.name], ...t.rows, []])
        )
      else if (output === 'Excel') saveAs(name + '.xlsx', (await import('./sheets')).workbook(tables))
      else if (output === 'PDF') saveAs(name + '.pdf', (await import('./pdf')).reportPDF(title, tables))
      else {
        dialog(false)
        setTimeout(() => window.print(), 340)
        return
      }
      dialog(false)
      toast(output + ' report prepared')
    } catch {
      toast('Unable to export. Reload and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <PageTitle
        title="Reports & Metric Definitions"
        hint="Review institutional outcomes, graduate counts, and the formulas behind each metric."
      >
        <Button onClick={() => dialog(true)}>
          <Icon icon={faDownload} />
          Partner Export
        </Button>
      </PageTitle>
      <Tabs items={tabs} current={current} change={tab} />
      <Tiles cards={overall} />
      <div className="ops-filters panel">
        <Filter
          label="Organization"
          all="All organizations"
          options={unique(base.map((r) => r.org))}
          value={org}
          change={(v) => {
            partner(v)
            cohort('')
          }}
        />
        <Filter
          label="Course"
          all="All courses"
          options={unique(base.map((r) => r.course))}
          value={course}
          change={(v) => {
            subject(v)
            cohort('')
          }}
        />
        <Filter
          label="Instructor"
          all="All instructors"
          options={unique(base.map((r) => r.instructor))}
          value={instructor}
          change={(v) => {
            teacher(v)
            cohort('')
          }}
        />
        <Filter
          label="Batch"
          all="All batches"
          options={unique(
            base
              .filter(
                (r) =>
                  (!org || r.org === org) &&
                  (!course || r.course === course) &&
                  (!instructor || r.instructor === instructor)
              )
              .map((r) => r.batch)
          )}
          value={batch}
          change={cohort}
        />
        <button
          className="link"
          onClick={() => {
            partner('')
            subject('')
            teacher('')
            cohort('')
          }}
        >
          Clear filters
        </button>
      </div>
      <div key={current} className="report-screen">
        {shown.map(grid)}
        {current === tabs[0] && (
          <p className="ops-note">
            Course rankings require a minimum of 15 graduates. Partner totals include all eligible
            cohorts.
          </p>
        )}
      </div>
      <div className="print-reports">
        <h1>Graduate outcomes - {title}</h1>
        {tables.map(grid)}
      </div>
      <Dialog open={show} onOpenChange={dialog}>
        <DialogContent className="editor export-dialog">
          <DialogHeader>
            <DialogTitle>Partner Export</DialogTitle>
            <DialogDescription>
              {title} · {number(rows.length)} students. No student identifiers or personal notes are
              included.
            </DialogDescription>
          </DialogHeader>
          <div className="editor-body space-y-4">
            <Tabs items={['All reports', 'Current tab']} current={scope} change={limit} />
            <div className="formats">
              {['Excel', 'PDF', 'CSV', 'Print'].map((v, i) => (
                <button key={v} aria-pressed={v === output} onClick={() => choose(v)}>
                  <Icon icon={[faFileExcel, faFilePdf, faFileCsv, faPrint][i]} />
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="form-actions">
            <Button variant="outline" onClick={() => dialog(false)}>
              Cancel
            </Button>
            <Button onClick={download} disabled={busy}>
              {busy ? 'Preparing...' : output === 'Print' ? 'Print report' : 'Download ' + output}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
