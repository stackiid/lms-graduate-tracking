import { useState } from 'react'
import {
  BarChart3,
  Building2,
  BookOpen,
  ContactRound,
  Layers,
  ArrowUpRight,
  UserPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/features/Dashboard'
import { useDashboard } from '@/lib/dashboard'
import { defaults } from '@/lib/records'
import { number, pct } from '@/lib/utils'
import {
  names,
  byId,
  ofKind,
  belongsTo,
  capacity,
  prettyDate,
  openBatch,
  linked,
  latest,
  type Item,
  type Kind,
} from './model'
import { PageTitle, Listing, SearchBox, Filter, useEditor, unique, type Column } from './shared'
const copy = {
  organizations: 'Manage training partners, agreements, contacts and graduate outcomes.',
  instructors: 'Manage teaching assignments, areas of expertise and student results.',
  courses: 'Manage curriculum, course codes, training hours and assigned instructors.',
  batches: 'Schedule training, assign instructors and monitor available seats.',
}
const icons = { organizations: Building2, courses: BookOpen, instructors: ContactRound, batches: Layers }
export default function Catalog({ kind }: { kind: Kind }) {
  const { school, masked, filters, canLog, open, setFilters } = useDashboard()
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const [category, choose] = useState('')
  const [selected, view] = useState('')
  const edit = useEditor()
  const batches = ofKind(school, 'batches').filter((i) => i.start.startsWith(filters.year))
  const base = (kind === 'batches' ? batches : ofKind(school, kind)).sort(
    (a, b) => Number(b.created || 0) - Number(a.created || 0)
  )
  const label = names[kind]
  const Symbol = icons[kind]
  const categoryName = {
    organizations: 'Partner type',
    courses: 'Category',
    instructors: 'Employment type',
    batches: 'Organization',
  }[kind]
  const lookup = (id: string) => byId(school, id)?.name ?? ''
  const group = (i: Item) => i.partner || i.category || i.employment || lookup(i.organizations)
  const state = (i: Item) => i.status || (i.active === 'yes' ? 'Active' : 'Inactive')
  const title = (i: Item) => i.title || i.name
  const candidates = school.students.filter((r) => !r.archived && r.year === filters.year)
  const assigned = (i: Item) => batches.filter((b) => belongsTo(b, i))
  const stats = (i: Item) => {
    const cohort = new Set(assigned(i).map((b) => b.id))
    const people = candidates.filter((r) => cohort.has(latest(r)?.batchId ?? ''))
    const grads = people.filter((r) => r.status === 'Graduated')
    const jobs = grads.filter((r) => r.job)
    return {
      count: people.length,
      grads: grads.length,
      rate: pct(jobs.length, grads.length),
      mean: grads.length
        ? Math.round(grads.reduce((a, r) => a + (latest(r)?.score ?? 0), 0) / grads.length)
        : 0,
    }
  }
  const rows = base.filter(
    (i) =>
      (!category || group(i) === category) &&
      (!status || state(i) === status) &&
      [
        i.name,
        i.code,
        i.title,
        i.centre,
        group(i),
        i.specializations,
        lookup(i.courses),
        lookup(i.instructors),
        ...(masked ? [] : [i.email, i.phone, i.person]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  )
  const extra: Record<Kind, Column<Item>[]> = {
    organizations: [
      { label: 'Partner Type', render: (i) => i.partner, sort: (i) => i.partner },
      {
        label: 'Contact',
        render: (i) =>
          masked ? (
            'Masked'
          ) : (
            <div>
              {i.person}
              <small>{i.phone}</small>
            </div>
          ),
      },
      { label: 'Batches', render: (i) => assigned(i).length, sort: (i) => assigned(i).length },
      { label: 'Students', render: (i) => number(stats(i).count), sort: (i) => stats(i).count },
      { label: 'Placement Rate', render: (i) => <b>{stats(i).rate}</b> },
    ],
    courses: [
      { label: 'Category', render: (i) => i.category, sort: (i) => i.category },
      { label: 'Duration', render: (i) => i.weeks + ' weeks', sort: (i) => Number(i.weeks) },
      { label: 'Hours', render: (i) => i.hours, sort: (i) => Number(i.hours) },
      { label: 'Batches', render: (i) => assigned(i).length },
      { label: 'Students', render: (i) => number(stats(i).count), sort: (i) => stats(i).count },
    ],
    instructors: [
      { label: 'Expertise', render: (i) => <span>{i.specializations}</span> },
      { label: 'Employment', render: (i) => i.employment, sort: (i) => i.employment },
      { label: 'Batches', render: (i) => assigned(i).length },
      { label: 'Students', render: (i) => stats(i).count, sort: (i) => stats(i).count },
      {
        label: 'Avg. Final Score',
        render: (i) => (stats(i).grads ? stats(i).mean + ' / 100' : 'No graduates'),
      },
    ],
    batches: [
      {
        label: 'Organization',
        render: (i) => lookup(i.organizations),
        sort: (i) => lookup(i.organizations),
      },
      {
        label: 'Course & Instructor',
        render: (i) => (
          <div>
            {lookup(i.courses)}
            <small>{lookup(i.instructors)}</small>
          </div>
        ),
      },
      {
        label: 'Schedule',
        render: (i) => (
          <div>
            {prettyDate(i.start)}
            <small>to {prettyDate(i.end)}</small>
          </div>
        ),
        sort: (i) => i.start,
      },
      {
        label: 'Seats',
        render: (i) => {
          const n = capacity(school, i)
          return (
            <div className="seats">
              <b>
                {n.taken} / {i.seats}
              </b>
              <i>
                <span style={{ width: (100 * n.taken) / Number(i.seats) + '%' }} />
              </i>
              <small>{n.free} available</small>
            </div>
          )
        },
        sort: (i) => capacity(school, i).free,
      },
    ],
  }
  const columns: Column<Item>[] = [
    {
      label,
      className: 'lead-cell',
      sort: title,
      render: (i) => (
        <button onClick={() => view(i.id)} className="student-name">
          <span className="monogram blue">
            <Symbol size={17} />
          </span>
          <span>
            <b>{title(i)}</b>
            <small>
              {i.code === i.name ? i.agreement || i.partner : i.code || i.city}
              {kind === 'batches' && ' · ' + i.mode}
            </small>
          </span>
        </button>
      ),
    },
    ...extra[kind],
    {
      label: 'Status',
      render: (i) => (
        <div>
          <Badge label={state(i)} />
          {kind === 'batches' && !linked(school, i) && <small>Intake paused</small>}
        </div>
      ),
      sort: state,
    },
    {
      label: 'Actions',
      className: 'action-cell',
      render: (i) => (
        <div className="row-actions">
          <Button variant="outline" size="sm" onClick={() => view(i.id)}>
            View
          </Button>
          {canLog && (
            <Button variant="outline" size="sm" onClick={() => edit({ type: kind, id: i.id })}>
              Edit
            </Button>
          )}
        </div>
      ),
    },
  ]
  const item = base.find((i) => i.id === selected)
  function dashboard(i: Item) {
    const k = { organizations: 'org', courses: 'course', instructors: 'instructor', batches: 'batch' }[
      kind
    ]
    setFilters({ ...defaults, year: filters.year, [k]: kind === 'batches' ? i.code : i.name })
    open()
  }
  const summary = item ? stats(item) : null
  const related = item ? assigned(item) : []
  const detailValues = (i: Item): [string, string][] => {
    const entries: Record<Kind, [string, string][]> = {
      organizations: [
        ['Partner type', i.partner],
        ['Agreement', i.agreement],
        ['Contact person', i.person],
        ['Official email', i.email],
        ['Phone', i.phone],
      ],
      courses: [
        ['Category', i.category],
        ['Duration', i.weeks + ' weeks'],
        ['Contact hours', i.hours],
        ['Description', i.description],
        ['Instructors', unique(related.map((b) => lookup(b.instructors))).join(', ')],
      ],
      instructors: [
        ['Qualification', i.qualification],
        ['Specializations', i.specializations],
        ['Employment', i.employment],
        ['City', i.city],
        ['Phone', i.phone],
        ['Official email', i.email],
        ['Courses', unique(related.map((b) => lookup(b.courses))).join(', ')],
      ],
      batches: [
        ['Training partner', lookup(i.organizations)],
        ['Course', lookup(i.courses)],
        ['Instructor', lookup(i.instructors)],
        ['Centre / City', i.centre],
        ['Schedule', prettyDate(i.start) + ' to ' + prettyDate(i.end)],
        ['Mode', i.mode],
        ['Seats available', String(capacity(school, i).free) + ' of ' + i.seats],
        ['Batch notes', i.notes],
      ],
    }
    return entries[kind].filter(
      ([key]) =>
        !masked ||
        !['Agreement', 'Contact person', 'Official email', 'Phone', 'Batch notes'].includes(key)
    )
  }
  return (
    <>
      <PageTitle
        title={label + (kind === 'batches' ? 'es' : 's')}
        hint={copy[kind]}
        label={'Add ' + label}
        action={{ type: kind }}
      />
      <div className="panel directory-filters catalog-filters">
        <SearchBox placeholder={'Search ' + kind + '...'} value={query} set={search} />
        <Filter
          label={categoryName}
          value={category}
          change={choose}
          all={'All ' + categoryName.toLowerCase() + 's'}
          options={unique(base.map(group))}
        />
        <Filter
          label="Status"
          value={status}
          change={filter}
          all="All statuses"
          options={unique(base.map(state))}
        />
        <Button
          variant="outline"
          onClick={() => {
            search('')
            filter('')
            choose('')
          }}
        >
          Reset Filters
        </Button>
      </div>
      <Listing
        columns={columns}
        rows={rows}
        reset={JSON.stringify([query, status, category])}
        empty={'No matching ' + kind + '.'}
        unit={kind}
      />
      <Dialog
        open={!!item}
        onOpenChange={(v) => {
          if (!v) view('')
        }}
      >
        {item && summary && (
          <DialogContent className="detail-panel catalog-detail">
            <DialogHeader>
              <DialogTitle>{title(item)}</DialogTitle>
              <DialogDescription>
                {item.code || item.qualification} · {state(item)}
              </DialogDescription>
            </DialogHeader>
            <div className="dialog-body details">
              <div className="summary-strip">
                {[
                  [summary.count, 'Students'],
                  [summary.grads, 'Graduates'],
                  [summary.rate, 'Placement rate'],
                ].map(([v, key]) => (
                  <div key={key}>
                    <b>{v}</b>
                    <small>{key}</small>
                  </div>
                ))}
              </div>
              <dl>
                {detailValues(item).map(([k, v]) => (
                  <div className="contents" key={k}>
                    <dt>{k}</dt>
                    <dd>{v || 'Not recorded'}</dd>
                  </div>
                ))}
              </dl>
              {kind !== 'batches' && (
                <section className="linked-batches">
                  <h3>Assigned batches · {filters.year}</h3>
                  {related.map((b) => (
                    <div key={b.id}>
                      <b>{b.code}</b>
                      <span>
                        {lookup(b.courses)} · {lookup(b.instructors)}
                      </span>
                    </div>
                  ))}
                  {!related.length && <p>No batches assigned for this year.</p>}
                </section>
              )}
              <div className="dialog-actions">
                {summary.count > 0 && (
                  <Button variant="outline" onClick={() => dashboard(item)}>
                    <BarChart3 />
                    View on dashboard
                  </Button>
                )}
                {kind === 'batches' && canLog && openBatch(school, item) && (
                  <Button
                    disabled={!capacity(school, item).free}
                    onClick={() => {
                      view('')
                      edit({ type: 'enroll', batchId: item.id })
                    }}
                  >
                    <UserPlus />
                    Enroll Student
                  </Button>
                )}
                {canLog && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      view('')
                      edit({ type: kind, id: item.id })
                    }}
                  >
                    Edit {label}
                    <ArrowUpRight />
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
