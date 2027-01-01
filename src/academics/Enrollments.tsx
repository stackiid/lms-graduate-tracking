import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/features/Dashboard'
import { useDashboard } from '@/lib/dashboard'
import { matchStudent } from '@/lib/records'
import { latest, prettyDate, type Learner } from './model'
import {
  StudentName,
  PageTitle,
  Listing,
  SearchBox,
  Filter,
  useEditor,
  unique,
  type Column,
} from './shared'

export function AcademicActions({ student: r }: { student: Learner }) {
  const { role, masked, canLog } = useDashboard()
  const edit = useEditor()
  const id = r.id
  if (masked || r.archived) return null
  if (r.status === 'Registered' || r.status === 'Dropped')
    return canLog ? (
      <Button variant="outline" size="sm" onClick={() => edit({ type: 'enroll', id })}>
        Enroll
      </Button>
    ) : null
  if (r.status !== 'Enrolled') return null
  return (
    <>
      {(canLog || role === 'Instructor') && (
        <Button size="sm" variant="outline" onClick={() => edit({ type: 'progress', id })}>
          Update Progress
        </Button>
      )}
      {canLog && (
        <>
          <Button size="sm" variant="outline" onClick={() => edit({ type: 'transfer', id })}>
            Transfer
          </Button>
          <Button size="sm" variant="outline" onClick={() => edit({ type: 'graduate', id })}>
            Graduate
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="danger-text"
            onClick={() => edit({ type: 'drop', id })}
          >
            Record Dropout
          </Button>
        </>
      )}
    </>
  )
}
export default function Enrollments() {
  const { all, masked, open } = useDashboard()
  const [query, set] = useState('')
  const [batch, choose] = useState('')
  const [status, filter] = useState('')
  const rows = (all as Learner[]).filter(
    (r) =>
      (!status || status === r.status) && (!batch || batch === r.batch) && matchStudent(r, query, masked)
  )
  const columns: Column<Learner>[] = [
    {
      label: 'Student',
      className: 'lead-cell',
      render: (r) => <StudentName r={r} />,
      sort: (r) => (masked ? r.alias : r.name),
    },
    {
      label: 'Course & Batch',
      render: (r) =>
        r.course ? (
          <div>
            {r.course}
            <small>
              {r.batch} · {r.org}
            </small>
          </div>
        ) : (
          'No batch'
        ),
      sort: (r) => r.course,
    },
    {
      label: 'Start Date',
      render: (r) => (latest(r) ? prettyDate(latest(r)?.date) : 'Unassigned'),
      sort: (r) => latest(r)?.date ?? '',
    },
    {
      label: 'Attendance',
      render: (r) => (latest(r) ? latest(r)?.attendance + '%' : 'N/A'),
      sort: (r) => latest(r)?.attendance ?? -1,
    },
    {
      label: 'Score',
      render: (r) => (latest(r)?.score != null ? latest(r)?.score + ' / 100' : 'Pending'),
      sort: (r) => latest(r)?.score ?? -1,
    },
    {
      label: 'Enrollment',
      render: (r) => (
        <div>
          <Badge label={r.status} />
          {!masked && latest(r)?.certificate && <small>{latest(r)?.certificate}</small>}
        </div>
      ),
      sort: (r) => r.status,
    },
    {
      label: 'Actions',
      className: 'action-cell enrollment-actions',
      render: (r) => (
        <div className="row-actions">
          <Button size="sm" variant="outline" onClick={() => open('student', r)}>
            View
          </Button>
          <AcademicActions student={r} />
        </div>
      ),
    },
  ]
  return (
    <>
      <PageTitle
        title="Enrollments"
        hint="Assign students to batches, update academic progress and record outcomes."
        label="Enroll Student"
        action={{ type: 'enroll' }}
      />
      <div className="panel directory-filters catalog-filters">
        <SearchBox
          placeholder={masked ? 'Search course, city or batch' : 'Search student, ID, CNIC or batch'}
          value={query}
          set={set}
        />
        <Filter
          label="Batch"
          all="All batches"
          value={batch}
          change={choose}
          options={unique(all.map((r) => r.batch))}
        />
        <Filter
          label="Enrollment"
          all="All enrollment"
          value={status}
          change={filter}
          options={['Registered', 'Enrolled', 'Graduated', 'Dropped']}
        />
        <Button
          variant="outline"
          onClick={() => {
            set('')
            choose('')
            filter('')
          }}
        >
          Reset Filters
        </Button>
      </div>
      <Listing
        unit="students"
        rows={rows}
        columns={columns}
        reset={JSON.stringify([query, status, batch])}
        empty="No students match this enrollment view."
      />
    </>
  )
}
