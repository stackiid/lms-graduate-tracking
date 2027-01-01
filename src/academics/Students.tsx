import { SavedViews } from '@/system/SavedViews'
import { useState } from 'react'
import { Archive, Download, RotateCcw, UserRoundPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/features/Dashboard'
import { useDashboard } from '@/lib/dashboard'
import { matchStudent } from '@/lib/records'
import { titleFor, type Learner } from './model'
import {
  PageTitle,
  Listing,
  SearchBox,
  Filter,
  StudentName,
  useEditor,
  unique,
  exportStudents,
  type Column,
} from './shared'

const initial = { query: '', org: '', course: '', instructor: '', status: '', outcome: '', city: '' }
const placement = (r: Learner) =>
  r.outcome === 'Placed (Formal)' ? 'Placed' : (r.outcome ?? 'Not checked')
export default function Students() {
  const { school, masked, filters, role, setPrivacy, open, canLog, toast } = useDashboard()
  const edit = useEditor()
  const [f, set] = useState(initial)
  const [archived, showArchive] = useState(false)
  const [chosen, select] = useState<string[]>([])
  const base = school.students.filter((r) => r.year === filters.year && !!r.archived === archived)
  const fields = [
    ['org', 'Organization', 'All Orgs', unique(base.map((r) => r.org))],
    ['course', 'Course', 'All Courses', unique(base.map((r) => r.course))],
    ['instructor', 'Instructor', 'All Instructors', unique(base.map((r) => r.instructor))],
    ['status', 'Enrollment', 'All Enrollment', ['Registered', 'Enrolled', 'Graduated', 'Dropped']],
    [
      'outcome',
      'Placement',
      'All Placement',
      [
        'Placed',
        'Freelancing',
        'Self-employed',
        'Seeking',
        'Higher study',
        'Unreachable',
        'Not checked',
      ],
    ],
    ['city', 'City', 'All Cities', unique(base.map((r) => r.city))],
  ] as const
  const rows = base.filter(
    (r) =>
      matchStudent(r, f.query, masked) &&
      fields.every(([k]) => !f[k] || f[k] === (k === 'outcome' ? placement(r) : r[k]))
  )
  const marked = rows.filter((r) => chosen.includes(r.id))
  const ids = marked.map((r) => r.id)
  const columns: Column<Learner>[] = [
    {
      label: 'Student',
      className: 'lead-cell',
      render: (r) => <StudentName r={r} />,
      sort: (r) => (masked ? r.alias : r.name),
    },
    {
      label: 'Phone & CNIC',
      render: (r) =>
        masked ? (
          <span className="private">Masked</span>
        ) : (
          <div className="identity-numbers">
            {r.phone}
            <small>{r.cnic}</small>
          </div>
        ),
      sort: masked ? undefined : (r) => r.phone,
    },
    { label: 'Organization', render: (r) => r.org || 'Unassigned', sort: (r) => r.org },
    {
      label: 'Course & Batch',
      render: (r) =>
        r.batch ? (
          <div>
            {titleFor(school, r)}
            <small>{r.batch}</small>
          </div>
        ) : (
          'No batch'
        ),
      sort: (r) => r.course,
    },
    { label: 'Enrollment', render: (r) => <Badge label={r.status} />, sort: (r) => r.status },
    { label: 'Placement', render: (r) => <Badge label={placement(r)} />, sort: placement },
    {
      label: 'Actions',
      className: 'action-cell',
      render: (r) => (
        <div className="row-actions">
          <Button size="sm" variant="outline" onClick={() => open('student', r)}>
            View
          </Button>
          {canLog && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => edit({ type: archived ? 'restore' : 'student', id: r.id })}
            >
              {archived ? 'Restore' : 'Edit'}
            </Button>
          )}
        </div>
      ),
    },
  ]
  function reset() {
    set(initial)
    select([])
  }
  function change(key: string, value: string) {
    select([])
    set({ ...f, [key]: value })
  }
  return (
    <>
      <PageTitle
        title="Students Directory"
        hint="Manage student profiles, enrollments, CNIC verification and placement statuses."
        action={{ type: 'student' }}
        label="Add Student"
      >
        <label className="privacy-control">
          <Checkbox
            disabled={role === 'Viewer'}
            checked={masked}
            onCheckedChange={(v) => {
              reset()
              showArchive(false)
              setPrivacy(v === true)
            }}
          />
          Viewer Privacy Mask
        </label>
      </PageTitle>
      <section className="panel directory-filters" aria-label="Filter students">
        <SearchBox
          value={f.query}
          set={(v) => change('query', v)}
          placeholder={masked ? 'Search city or batch' : 'Name, ID, CNIC or phone'}
        />
        {fields.map(([k, label, all, options]) => (
          <Filter
            label={label}
            key={k}
            options={[...options]}
            all={all}
            value={f[k]}
            change={(v) => change(k, v)}
          />
        ))}
      </section>
      <div className="table-tools">
        <div className="segmented">
          <button
            aria-pressed={!archived}
            onClick={() => {
              showArchive(false)
              reset()
            }}
          >
            Current
          </button>
          {role !== 'Instructor' && (
            <button
              aria-pressed={archived}
              onClick={() => {
                showArchive(true)
                reset()
              }}
            >
              Archived
            </button>
          )}
        </div>
        <SavedViews
          key={String(masked)}
          data={f}
          load={(data) => {
            set(data)
            select([])
          }}
        />
        {Object.values(f).some(Boolean) && (
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        )}
        <div className="bulk-bar">
          {ids.length > 0 && (
            <>
              <strong>{ids.length} selected</strong>
              {ids.length < rows.length && (
                <button className="link" onClick={() => select(rows.map((r) => r.id))}>
                  Select all {rows.length}
                </button>
              )}
              <button className="link" onClick={() => select([])}>
                Clear
              </button>
              {canLog &&
                !archived &&
                marked.every((r) => ['Registered', 'Dropped'].includes(r.status)) && (
                  <Button size="sm" variant="outline" onClick={() => edit({ type: 'enroll', ids })}>
                    <UserRoundPlus />
                    Enroll
                  </Button>
                )}
              {canLog && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    edit({ type: archived ? 'restore' : 'archive', ids })
                    select([])
                  }}
                >
                  {archived ? <RotateCcw /> : <Archive />}
                  {archived ? 'Restore' : 'Archive'}
                </Button>
              )}
            </>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={!rows.length}
            onClick={() => {
              exportStudents(marked.length ? marked : rows, masked)
              toast('Student CSV prepared')
            }}
          >
            <Download />
            {ids.length ? 'Export selected' : 'Export CSV'}
          </Button>
        </div>
      </div>
      <Listing
        unit="students"
        reset={JSON.stringify([f, archived, filters.year])}
        rows={rows}
        columns={columns}
        chosen={ids}
        select={select}
        identity={masked ? (r) => 'Student ' + r.alias : undefined}
        empty={
          archived
            ? 'No archived students match this view.'
            : 'No students found. Check the year or clear your filters.'
        }
      />
    </>
  )
}
