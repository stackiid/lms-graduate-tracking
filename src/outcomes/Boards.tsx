import { useState } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faPhone,
  faEllipsis,
  faCalendarDays,
  faClockRotateLeft,
} from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { useDashboard } from '@/lib/dashboard'
import { Badge } from '@/features/Dashboard'
import {
  useEditor,
  PageTitle,
  Filter,
  Listing,
  SearchBox,
  unique,
  type Column,
} from '@/academics/shared'
import { prettyDate, type Learner } from '@/academics/model'
import { matchStudent, displayName } from '@/lib/records'
import { number, pct } from '@/lib/utils'
import { job, methods, relevance, retention, types, metrics, done, modes } from './tracking'
import { csv, Tabs, Tiles, Tools } from './widgets'

function Person({ r, phone = false }: { r: Learner; phone?: boolean }) {
  const { open, masked } = useDashboard()
  return (
    <button className="student-name" onClick={() => open('student', r)}>
      <span>
        <b>{displayName(r, masked)}</b>
        <small>
          {r.org} · {r.city}
          {phone && !masked && ' · ' + r.phone}
        </small>
      </span>
    </button>
  )
}
function JobMenu({ r }: { r: Learner }) {
  const { open, canLog } = useDashboard()
  const edit = useEditor(),
    id = r.id,
    j = job(r)!
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label="Placement actions">
          <Icon icon={faEllipsis} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => open('student', r)}>
          <Icon icon={faClockRotateLeft} />
          View history
        </DropdownMenuItem>
        {canLog && (
          <>
            <DropdownMenuItem onSelect={() => edit({ type: 'placement', id, workKey: j.key })}>
              Edit placement
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => edit({ type: 'placement', id, replaceKey: j.key })}>
              Change job
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => edit({ type: 'endWork', id, workKey: j.key })}>
              End placement
            </DropdownMenuItem>
            {!r.unavailable && (
              <DropdownMenuItem onSelect={() => edit({ type: 'check', id })}>
                Log follow-up
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export function PlacementBoard() {
  const { school, filters, masked, canLog } = useDashboard()
  const stats = metrics(school.students.filter((r) => r.year === filters.year && !r.archived))
  const { jobs, field, verified, avg, median } = stats,
    n = jobs.length
  const [type, pick] = useState('All')
  const empty = { q: '', org: '', verify: '', rel: '', mode: '' }
  const [f, set] = useState(empty)
  const [chosen, select] = useState<string[]>([])
  const edit = useEditor()
  const check = stats.retained(90)
  const tabs = ['All', ...types].map(
    (t, i) =>
      t.replace('Formal job', 'Formal Job').replace('Self-employed', 'Self-Employed') +
      ' (' +
      (i ? jobs.filter((r) => job(r)?.type === t).length : n) +
      ')'
  )
  const rows = jobs.filter((r) => {
    const j = job(r)!
    return (
      (type === 'All' || j.type === type) &&
      (!f.org || r.org === f.org) &&
      (!f.rel || j.relevance === f.rel) &&
      (!f.mode || j.mode === f.mode) &&
      (!f.verify || j.verified === (f.verify === 'Verified')) &&
      (matchStudent(r, f.q, masked) ||
        [j.title, masked ? '' : j.company].join(' ').toLowerCase().includes(f.q.trim().toLowerCase()))
    )
  })
  const ids = rows.filter((r) => chosen.includes(r.id)).map((r) => r.id)
  function change(k: string, v: string) {
    set({ ...f, [k]: v })
    select([])
  }
  const columns: Column<Learner>[] = [
    {
      label: 'Graduate',
      className: 'lead-cell',
      render: (r) => <Person r={r} />,
      sort: (r) => displayName(r, masked),
    },
    {
      label: 'Company & Role',
      render: (r) => (
        <div>
          <b>{masked ? 'Private employer' : r.job!.company}</b>
          <small>
            {r.job!.title} · {job(r)?.mode}
          </small>
        </div>
      ),
      sort: masked ? undefined : (r) => r.job!.company,
    },
    {
      label: 'Type & Source',
      render: (r) => (
        <div>
          <Badge label={job(r)!.type} />
          <small>{job(r)?.source}</small>
        </div>
      ),
      sort: (r) => job(r)!.type,
    },
    {
      label: 'Salary (PKR)',
      render: (r) => <span className="money">{masked ? 'Masked' : 'PKR ' + number(r.job!.salary)}</span>,
      sort: masked ? undefined : (r) => r.job!.salary,
    },
    {
      label: 'Relevance',
      render: (r) => <Badge label={job(r)!.relevance} />,
      sort: (r) => job(r)!.relevance,
    },
    {
      label: '90-Day Check',
      render: (r) => <Badge label={retention(r, 90)} />,
      sort: (r) => retention(r, 90),
    },
    {
      label: 'Verification',
      render: (r) => <Badge label={r.job!.verified ? 'Verified' : 'Unverified'} />,
      sort: (r) => Number(r.job!.verified),
    },
    { label: 'Actions', className: 'action-cell', render: (r) => <JobMenu r={r} /> },
  ]
  return (
    <>
      <PageTitle
        title="Placements & Retention"
        hint="Verify graduate employment, freelance income, in-field relevance, and 90/180-day retention checks."
        label="Add Placement"
        action={{ type: 'placement' }}
      />
      <Tiles
        cards={[
          [
            'Average Salary',
            masked ? 'Masked' : 'PKR ' + number(avg),
            masked ? 'Private compensation' : 'Median PKR ' + number(median),
          ],
          [
            '90-Day Retention',
            pct(check.yes, check.total),
            check.yes + ' / ' + check.total + ' checked',
          ],
          ['In-Field Relevance', pct(field, n), field + ' / ' + n + ' placements'],
          ['Verified Outcomes', pct(verified, n), verified + ' / ' + n + ' placements'],
        ]}
      />
      <div className="board-tools">
        <Tabs
          items={tabs}
          current={tabs[['All', ...types].indexOf(type)]}
          change={(t) => {
            pick(['All', ...types][tabs.indexOf(t)])
            select([])
          }}
        />
        <Tools
          count={rows.length}
          active={Object.values(f).some(Boolean)}
          download={() =>
            csv('LMS-Placements-' + filters.year, [
              [
                'Graduate',
                'Partner',
                'Batch',
                'Company',
                'Role',
                'Type',
                'Source',
                'Salary (PKR)',
                'Relevance',
                '90-day retention',
                '180-day retention',
                'Verified',
                'Start date',
              ],
              ...rows
                .filter((r) => !ids.length || ids.includes(r.id))
                .map((r) => {
                  const j = job(r)!
                  return [
                    displayName(r, masked),
                    r.org,
                    r.batch,
                    masked ? 'Masked' : j.company,
                    j.title,
                    j.type,
                    j.source,
                    masked ? 'Masked' : j.salary,
                    j.relevance,
                    retention(r, 90),
                    retention(r, 180),
                    j.verified ? 'Yes' : 'No',
                    j.date,
                  ]
                }),
            ])
          }
        >
          <SearchBox
            value={f.q}
            set={(v) => change('q', v)}
            placeholder={masked ? 'Student alias or role' : 'Graduate, company or role'}
          />
          <Filter
            label="Partner"
            value={f.org}
            all="All partners"
            change={(v) => change('org', v)}
            options={unique(jobs.map((r) => r.org))}
          />
          <Filter
            label="Verification"
            value={f.verify}
            all="All verification"
            change={(v) => change('verify', v)}
            options={['Verified', 'Unverified']}
          />
          <Filter
            label="Relevance"
            value={f.rel}
            all="All relevance"
            change={(v) => change('rel', v)}
            options={relevance}
          />
          <Filter
            label="Work mode"
            value={f.mode}
            all="All modes"
            change={(v) => change('mode', v)}
            options={modes}
          />
          <button
            className="link"
            onClick={() => {
              set(empty)
              select([])
            }}
          >
            Clear filters
          </button>
        </Tools>
      </div>
      {ids.length > 0 && (
        <div className="row-actions">
          <b>{ids.length} selected</b>
          <Button
            onClick={() => {
              edit({ type: 'verify', ids })
              select([])
            }}
          >
            Verify selected
          </Button>
          <button className="link" onClick={() => select([])}>
            Clear selection
          </button>
        </div>
      )}
      <Listing
        rows={rows}
        reset={type + JSON.stringify(f)}
        columns={columns}
        unit="placements"
        empty="No active placements match these filters."
        chosen={chosen}
        select={canLog ? select : undefined}
        identity={(r) => displayName(r, masked)}
      />
    </>
  )
}
export function FollowUps() {
  const { school, filters, masked, canLog, open } = useDashboard()
  const edit = useEditor()
  const [tab, setTab] = useState('Due queue')
  const [chosen, select] = useState<string[]>([])
  const empty = { q: '', partner: '', method: '', days: '' }
  const [f, set] = useState(empty)
  const grads = school.students.filter(
    (r) => r.year === filters.year && !r.archived && r.status === 'Graduated'
  )
  const enabled = grads.filter((r) => !r.unavailable)
  const scopes: Record<string, Learner[]> = {
    'Due queue': enabled.filter((r) => r.due),
    Overdue: enabled.filter((r) => r.due === 'Overdue'),
    'Due Today': enabled.filter((r) => r.due === 'Due today'),
    'Due Soon': enabled.filter((r) => r.due === 'Due soon'),
    'Never Contacted': enabled.filter((r) => !r.checks.length),
    Scheduled: enabled.filter((r) => r.next && !r.due),
    Completed: grads.filter((r) => r.checked),
    'All graduates': grads,
    Paused: grads.filter((r) => r.unavailable),
  }
  function focus(t: string) {
    setTab(t || 'Due queue')
    select([])
  }
  function change(k: string, v: string) {
    set({ ...f, [k]: v })
    select([])
  }
  const completed = tab === 'Completed'
  const info = (r: Learner) => (completed ? r.checks.find(done) : undefined)
  const rows = scopes[tab].filter(
    (r) =>
      matchStudent(r, f.q, masked) &&
      (!f.partner || f.partner === r.org) &&
      (!f.days || String(info(r)?.days ?? r.days) === f.days) &&
      (!f.method || f.method === (info(r)?.method ?? r.method ?? 'Call'))
  )
  if (tab === 'Due queue' || tab === 'Scheduled')
    rows.sort((a, b) => (a.next ?? '').localeCompare(b.next ?? ''))
  if (completed)
    rows.sort(
      (a, b) => Number(!!b.log) - Number(!!a.log) || (b.log?.time ?? '').localeCompare(a.log?.time ?? '')
    )
  const ids = rows.filter((r) => chosen.includes(r.id) && !r.unavailable).map((r) => r.id)
  const status = (r: Learner) =>
    completed
      ? 'Completed'
      : r.unavailable
        ? 'Paused'
        : (r.due ?? (r.next ? 'Scheduled' : r.checked ? 'Completed' : 'Unscheduled'))
  const columns: Column<Learner>[] = [
    {
      label: 'Student',
      className: 'lead-cell',
      render: (r) => <Person r={r} phone />,
      sort: (r) => displayName(r, masked),
    },
    {
      label: completed ? 'Completed check' : 'Schedule',
      render: (r) => (
        <div>
          {info(r)?.days ?? r.days}-day check
          <small>
            {completed ? prettyDate(info(r)?.time) : r.next ? prettyDate(r.next) : 'No reminder'}
          </small>
        </div>
      ),
      sort: (r) => info(r)?.time ?? r.next ?? '',
    },
    {
      label: 'Method',
      render: (r) => info(r)?.method ?? r.method ?? 'Call',
      sort: (r) => info(r)?.method ?? r.method ?? 'Call',
    },
    {
      label: 'Last Outcome',
      render: (r) => (
        <div>
          <Badge label={r.checks[0]?.outcome ?? r.outcome ?? 'Not checked'} />
          {!masked && r.reminder && !completed && <small>{r.reminder}</small>}
        </div>
      ),
    },
    { label: 'Due Status', render: (r) => <Badge label={status(r)} />, sort: status },
    {
      label: 'Action',
      className: 'action-cell',
      render: (r) => (
        <div className="row-actions">
          {canLog && !r.unavailable ? (
            <>
              <Button variant="outline" onClick={() => edit({ type: 'check', id: r.id })}>
                Log
              </Button>
              <Button variant="outline" onClick={() => edit({ type: 'schedule', id: r.id })}>
                <Icon icon={faCalendarDays} />
                {r.next ? 'Reschedule' : 'Schedule'}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => open('student', r)}>
              View
            </Button>
          )}
        </div>
      ),
    },
  ]
  return (
    <>
      <PageTitle
        title="Follow-up Work Queue"
        hint="Manage 30, 90, and 180-day graduate check-ins via Call, WhatsApp, Email, or Visit."
      >
        {canLog && (
          <Button onClick={() => edit({ type: 'check' })}>
            <Icon icon={faPhone} />
            Log Follow-up
          </Button>
        )}
      </PageTitle>
      <Tiles
        cards={['Never Contacted', 'Overdue', 'Due Today', 'Due Soon', 'Completed'].map((key, i) => [
          key,
          scopes[key].length,
          undefined,
          ['', 'red', 'amber', 'blue', 'green'][i],
        ])}
        pick={focus}
        chosen={tab}
      />
      <div className="board-tools">
        <Tabs
          items={['Due queue', 'Scheduled', 'Completed', 'Paused', 'All graduates']}
          current={tab}
          change={focus}
        />
        <Tools
          count={rows.length}
          active={Object.values(f).some(Boolean)}
          download={() =>
            csv('LMS-Checks-' + filters.year, [
              ['Student', 'Partner', 'Batch', 'Days', 'Date', 'Method', 'Status', 'Outcome'],
              ...rows.map((r) => [
                displayName(r, masked),
                r.org,
                r.batch,
                info(r)?.days ?? r.days,
                info(r)?.time ?? r.next ?? '',
                info(r)?.method ?? r.method ?? 'Call',
                status(r),
                r.checks[0]?.outcome ?? 'Not checked',
              ]),
            ])
          }
        >
          <SearchBox value={f.q} set={(v) => change('q', v)} placeholder="Find a graduate or batch" />
          <Filter
            label="Partner"
            all="All partners"
            options={unique(grads.map((r) => r.org))}
            value={f.partner}
            change={(v) => change('partner', v)}
          />
          <Filter
            label="Contact method"
            all="All methods"
            options={methods}
            value={f.method}
            change={(v) => change('method', v)}
          />
          <Filter
            label="Milestone"
            all="All checks"
            options={['30', '90', '180']}
            value={f.days}
            change={(v) => change('days', v)}
          />
          <button
            className="link"
            onClick={() => {
              set(empty)
              select([])
            }}
          >
            Clear filters
          </button>
        </Tools>
      </div>
      {ids.length > 0 && (
        <div className="row-actions">
          <b>{ids.length} available</b>
          <Button
            onClick={() => {
              edit({ type: 'schedule', ids })
              select([])
            }}
          >
            Schedule selected
          </Button>
          <button className="link" onClick={() => select([])}>
            Clear selection
          </button>
        </div>
      )}
      <Listing
        rows={rows}
        columns={columns}
        reset={tab + JSON.stringify(f)}
        unit="graduates"
        empty="No follow-ups match this selection."
        chosen={chosen}
        select={canLog && tab !== 'Paused' ? select : undefined}
        identity={(r) => displayName(r, masked)}
      />
      {canLog && (
        <p className="ops-note">
          Completed contact advances the next milestone. No response or an unreachable number schedules a
          retry in three days. Reminders stay in this browser.
        </p>
      )}
    </>
  )
}
