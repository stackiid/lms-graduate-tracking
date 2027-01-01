import { useColumns } from '@/system/SavedViews'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from 'lucide-react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faPlus, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Choice } from '@/components/common'
import { useDashboard } from '@/lib/dashboard'
import { number, initials } from '@/lib/utils'
import { defaults, displayName } from '@/lib/records'
import { encode } from '@/lib/report'
import { yearsIn, type Task, type Learner } from './model'

export const EditorContext = createContext<(task: Task) => void>(() => {})
export const useEditor = () => useContext(EditorContext)
export function PageTitle({
  title,
  hint,
  action,
  label,
  children,
}: {
  title: string
  hint: string
  action?: Task
  label?: string
  children?: ReactNode
}) {
  const { canLog, school, filters, setFilters } = useDashboard()
  const edit = useEditor()
  return (
    <div className="headline academic-title">
      <div>
        <h1>{title}</h1>
        <p>{hint}</p>
      </div>
      <div className="academic-tools">
        <Choice
          label="Academic year"
          value={filters.year}
          options={yearsIn(school)}
          change={(year) => setFilters({ ...defaults, year })}
        />
        {children}
        {canLog && action && (
          <Button className="primary" onClick={() => edit(action)}>
            <Icon icon={action.type === 'student' ? faUserPlus : faPlus} />
            {label}
          </Button>
        )}
      </div>
    </div>
  )
}
export function SearchBox({
  value,
  set,
  placeholder,
}: {
  value: string
  set: (value: string) => void
  placeholder: string
}) {
  return (
    <div className="search-field">
      <Search size={16} />
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => set('')}>
          <X size={15} />
        </button>
      )}
    </div>
  )
}
export function Filter({
  label,
  value,
  change,
  options,
  all,
}: {
  label: string
  value: string
  change: (v: string) => void
  options: string[]
  all: string
}) {
  return <Choice label={label} value={value} change={change} options={options} all={all} />
}
export type Column<T> = {
  label: string
  render: (item: T) => ReactNode
  sort?: (item: T) => string | number
  className?: string
}
export function Listing<T extends { id: string }>({
  rows,
  columns,
  reset,
  empty,
  unit,
  select,
  chosen = [],
  size = 10,
  identity,
}: {
  rows: T[]
  columns: Column<T>[]
  reset: string
  empty: string
  unit: string
  select?: (ids: string[]) => void
  chosen?: string[]
  size?: number
  identity?: (r: T) => string
}) {
  const { hidden, render } = useColumns(unit)
  const customizable = columns
    .slice(1)
    .filter((c) => !c.className?.includes('action-cell') && c.label !== 'Actions')
    .map((c) => c.label)
  const visibleColumns = columns.filter(
    (c) => !customizable.includes(c.label) || !hidden.includes(c.label)
  )
  const [limit, setLimit] = useState(size)
  const [index, go] = useState(0)
  const [order, sort] = useState({ name: '', dir: 1 })
  useEffect(() => {
    go(0)
  }, [reset, limit, order])
  const sorter = visibleColumns.find((c) => c.label === order.name)?.sort
  const sorted = sorter
    ? [...rows].sort((a, b) => {
        const l = sorter(a),
          r = sorter(b)
        return (
          order.dir *
          (typeof l === 'number' && typeof r === 'number'
            ? l - r
            : String(l).localeCompare(String(r), 'en', { numeric: true }))
        )
      })
    : rows
  const pages = Math.max(1, Math.ceil(rows.length / limit))
  const page = Math.min(pages - 1, index)
  const start = page * limit
  const visible = sorted.slice(start, start + limit)
  const checked = visible.filter((r) => chosen.includes(r.id)).length
  const offset = Math.max(0, Math.min(page - 1, pages - 3))
  return (
    <section className="panel listing">
      <table aria-label={unit}>
        <thead>
          <tr>
            {select && (
              <th className="select-cell">
                <CheckboxLabel
                  label="Select this page"
                  value={checked === 0 ? false : checked === visible.length ? true : 'indeterminate'}
                  toggle={(v) =>
                    select(
                      v
                        ? [...new Set([...chosen, ...visible.map((r) => r.id)])]
                        : chosen.filter((id) => !visible.some((r) => r.id === id))
                    )
                  }
                />
              </th>
            )}
            {visibleColumns.map((c) => (
              <th
                key={c.label}
                className={c.className}
                aria-sort={
                  c.label === order.name ? (order.dir === 1 ? 'ascending' : 'descending') : undefined
                }
              >
                {c.sort ? (
                  <button
                    onClick={() => sort({ name: c.label, dir: order.name === c.label ? -order.dir : 1 })}
                  >
                    {c.label}
                    {c.label !== order.name ? (
                      <ArrowUpDown size={12} />
                    ) : order.dir === 1 ? (
                      <ArrowUp size={12} />
                    ) : (
                      <ArrowDown size={12} />
                    )}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody key={page + '-' + order.name + '-' + order.dir}>
          {visible.map((r) => (
            <tr key={r.id} className={chosen.includes(r.id) ? 'selected' : ''}>
              {select && (
                <td className="select-cell">
                  <CheckboxLabel
                    label={'Select ' + (identity ? identity(r) : r.id)}
                    value={chosen.includes(r.id)}
                    toggle={(v) => select(v ? [...chosen, r.id] : chosen.filter((id) => id !== r.id))}
                  />
                </td>
              )}
              {visibleColumns.map((c) => (
                <td className={c.className} key={c.label} data-label={c.label}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="empty">{empty}</p>}
      <footer className="listing-footer">
        <span role="status">
          Showing {rows.length ? number(start + 1) : 0}-{number(start + visible.length)} of{' '}
          {number(rows.length)} {unit}
        </span>
        <div className="row-actions">{render(customizable)}</div>
        <div className="listing-controls">
          <Choice
            label="Rows per page"
            options={['3', '10', '25', '50', '100']}
            value={String(limit)}
            change={(v) => setLimit(Number(v))}
          />
          <Button size="sm" variant="outline" disabled={!page} onClick={() => go(page - 1)}>
            Previous
          </Button>
          {Array.from({ length: Math.min(3, pages) }, (_, i) => offset + i).map((n) => (
            <Button
              key={n}
              aria-current={page === n ? 'page' : undefined}
              variant={page === n ? 'default' : 'ghost'}
              size="sm"
              onClick={() => go(n)}
            >
              {n + 1}
            </Button>
          ))}
          <Button size="sm" variant="outline" disabled={page === pages - 1} onClick={() => go(page + 1)}>
            Next
          </Button>
        </div>
      </footer>
    </section>
  )
}
import { Checkbox } from '@/components/ui/checkbox'
export function CheckboxLabel({
  label,
  value,
  toggle,
}: {
  label: string
  value: boolean | 'indeterminate'
  toggle: (v: boolean) => void
}) {
  return <Checkbox aria-label={label} checked={value} onCheckedChange={(v) => toggle(v === true)} />
}
export function StudentName({ r }: { r: Learner }) {
  const { masked, open } = useDashboard()
  return (
    <button className="student-name" onClick={() => open('student', r)}>
      <span className={'monogram ' + ['blue', 'green', 'cyan'][Math.abs(r.order) % 3]}>
        {masked ? 'ST' : initials(r.name)}
      </span>
      <span>
        <b>{displayName(r, masked)}</b>
        <small>
          {!masked && r.id + ' · '}
          {r.city}
        </small>
      </span>
    </button>
  )
}
export const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean))).sort()
export function exportStudents(rows: Learner[], masked: boolean) {
  const columns = [
    'Student',
    'City',
    'Organization',
    'Course',
    'Batch',
    'Instructor',
    'Enrollment',
    'Outcome',
    'Archived',
  ]
  if (!masked) columns.push('Student ID', 'CNIC', 'Phone', 'Email', 'Registration date', 'Education')
  const body = rows.map((r) => {
    const data = [
      displayName(r, masked),
      r.city,
      r.org,
      r.course,
      r.batch,
      r.instructor,
      r.status,
      r.outcome || 'Not checked',
      r.archived ? 'Yes' : 'No',
    ]
    if (!masked)
      data.push(r.id, r.cnic, r.phone, r.contact.email, r.contact.registered, r.contact.education)
    return data
  })
  const link = document.createElement('a')
  const payload =
    '\uFEFF' + [columns, ...body].map((r) => r.map((v) => encode(v || '')).join(',')).join('\r\n')
  link.href = URL.createObjectURL(new Blob([payload], { type: 'text/csv;charset=utf-8' }))
  link.download = 'LMS-Students-' + rows.length + '.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
