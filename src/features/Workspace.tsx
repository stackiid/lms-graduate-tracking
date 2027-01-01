import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, m } from 'motion/react'
import { CircleCheck, X } from 'lucide-react'
import { read, write, type Role } from '@/lib/session'
import { useConditions } from '@/lib/readiness'
import { Context, sections, type Section } from '@/lib/dashboard'
import { defaults, filtered, summarize, type Filters, type Student } from '@/lib/records'
import { readSchool } from '@/lib/db'
import { isAcademic, scopeSchool, ofKind, byId, openBatch } from '@/academics/model'
const Academy = lazy(() => import('@/academics/Academy'))
import { Placeholder } from '@/components/common'
import { Header, Sidebar } from './Navigation'
import { Heading, Metrics, Recent } from './Dashboard'
const Charts = lazy(() => import('./Charts'))
import Panel from './Panel'

export default function Workspace({ role }: { role: Role }) {
  const [filters, setFilters] = useState<Filters>(() => {
    try {
      const saved = JSON.parse(read('lms:filters:' + role, true) ?? 'null') as Filters | null
      if (
        saved &&
        /^\d{4}$/.test(saved.year) &&
        Object.keys(defaults).every((k) => typeof saved[k as keyof Filters] === 'string')
      )
        return saved
    } catch {
      /* Invalid preferences fall back to the initial cohort. */
    }
    return defaults
  })
  useEffect(() => {
    write('lms:filters:' + role, JSON.stringify(filters), true)
  }, [filters, role])
  const [text, toast] = useState('')
  const { compact } = useConditions()
  const { pathname, state } = useLocation()
  const go = useNavigate()
  const [, , name, studentId, ...rest] = pathname.split('/')
  const section = name as Section | undefined
  const active = isAcademic(section) ? undefined : section
  const page = (active ? state?.background : section) as Section | undefined
  const [privacy, setHidden] = useState(read('lms:mask:' + role, true) === 'yes')
  function setPrivacy(value: boolean) {
    write('lms:mask:' + role, value ? 'yes' : null, true)
    setHidden(value)
  }
  const masked = role === 'Viewer' || privacy
  const canLog = !masked && (role === 'Admin' || role === 'Coordinator')
  const data = useLiveQuery(readSchool, [])
  const school = useMemo(() => (data ? scopeSchool(data, role) : undefined), [data, role])
  const all = useMemo(
    () => school?.students.filter((r) => r.year === filters.year && !r.archived),
    [school, filters.year]
  )
  const rows = useMemo(
    () => filtered(all?.filter((r) => r.status !== 'Registered') ?? [], filters),
    [all, filters]
  )
  const stats = useMemo(() => {
    const summary = summarize(rows)
    if (school)
      summary.batches = ofKind(school, 'batches').filter(
        (b) =>
          b.start.startsWith(filters.year) &&
          openBatch(school, b) &&
          (!filters.org || byId(school, b.organizations)?.name === filters.org) &&
          (!filters.course || byId(school, b.courses)?.name === filters.course) &&
          (!filters.instructor || byId(school, b.instructors)?.name === filters.instructor) &&
          (!filters.batch || filters.batch === b.code)
      ).length
    return summary
  }, [rows, filters, school])
  function find(id?: string) {
    return school?.students.find((r) => (role === 'Viewer' ? String(r.alias) : r.id) === id)
  }
  const selected = find(studentId)
  const baseId = active ? state?.baseId : studentId
  function open(next?: Section, row?: Student) {
    const path =
      '/dashboard' +
      (next ? '/' + next : '') +
      (row ? '/' + (role === 'Viewer' ? row.alias : row.id) : '')
    if (!next && active && state?.fromDashboard) {
      go(-1)
      return
    }
    if (path !== pathname) {
      const overlay = next && !isAcademic(next)
      go(path, {
        replace: !!active,
        state: overlay
          ? { fromDashboard: !active || !!state?.fromDashboard, background: page, baseId }
          : null,
      })
    } else if (!active) window.scrollTo({ top: 0, behavior: compact ? 'instant' : 'smooth' })
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page, baseId])
  useEffect(() => {
    if (
      all &&
      all.length &&
      Object.entries(filters).some(
        ([k, v]) => k !== 'year' && v && !all.some((r) => r[k as keyof Filters] === v)
      )
    )
      setFilters({ ...defaults, year: filters.year })
  }, [all, filters])
  useEffect(() => {
    if (!text) return
    const id = setTimeout(() => toast(''), 3500)
    return () => clearTimeout(id)
  }, [text])
  useEffect(() => {
    document.title =
      (section && Object.hasOwn(sections, section) ? sections[section] : role + ' Dashboard') +
      ' | LMS Placement System'
  }, [section, role])
  if (section && isAcademic(section) && (rest.length || (studentId && section !== 'student')))
    return <Navigate to="/404" replace />
  if (
    active &&
    (!Object.hasOwn(sections, active) ||
      rest.length ||
      (studentId && active !== 'preview' && active !== 'log'))
  )
    return <Navigate to="/404" replace />
  if ((active === 'users' && role !== 'Admin') || (active === 'log' && !canLog))
    return <Navigate to="/dashboard" replace />
  if (!all || !school)
    return (
      <div className="mx-auto max-w-7xl p-6">
        <Placeholder />
      </div>
    )
  if ((active === 'log' || active === 'preview' || section === 'student') && !selected)
    return <Navigate to="/dashboard" replace />
  return (
    <Context.Provider
      value={{
        role,
        school,
        page,
        setPrivacy,
        masked,
        canLog,
        compact,
        all,
        filters,
        setFilters,
        stats,
        rows,
        active,
        selected,
        toast,
        open,
      }}
    >
      <div className="workspace">
        <a
          className="skip"
          href="#content"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('content')?.focus()
          }}
        >
          Skip to content
        </a>
        <Sidebar />
        <div className="workspace-body">
          <Header />
          <main className="dashboard" tabIndex={-1} id="content">
            {page && isAcademic(page) ? (
              <Suspense fallback={<Placeholder />}>
                <Academy key={page} page={page} student={find(baseId)} />
              </Suspense>
            ) : (
              <>
                <Heading />
                <Metrics />
                <Suspense fallback={<Placeholder chart />}>
                  <Charts />
                </Suspense>
                <Recent />
              </>
            )}
          </main>
        </div>
        <Panel />
        <AnimatePresence>
          {text && (
            <m.div
              key={text}
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
            >
              <CircleCheck size={18} />
              {text}
              <button onClick={() => toast('')} aria-label="Dismiss">
                <X size={16} />
              </button>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </Context.Provider>
  )
}
