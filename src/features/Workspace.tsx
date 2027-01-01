import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, m } from 'motion/react'
import { CircleCheck, X } from 'lucide-react'
import { accounts, read, write, type Role } from '@/lib/session'
import { useConditions } from '@/lib/readiness'
import { Context, sections, type Section } from '@/lib/dashboard'
import { defaults, filtered, summarize, type Filters, type Student } from '@/lib/records'
import { db } from '@/lib/db'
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
        ['2025', '2026'].includes(saved.year) &&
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
  const active = name as Section | undefined
  const masked = role === 'Viewer'
  const canLog = role === 'Admin' || role === 'Coordinator'
  const roster = useLiveQuery(async () => {
    let query = db.students.toCollection()
    if (role === 'Instructor') query = query.and((r) => r.instructor === accounts.Instructor.name)
    return query.sortBy('order')
  }, [role])
  const all = useMemo(() => roster?.filter((r) => r.year === filters.year), [roster, filters.year])
  const rows = useMemo(() => filtered(all ?? [], filters), [all, filters])
  const stats = useMemo(() => summarize(rows), [rows])
  const selected = all?.find((r) => (masked ? String(r.order) : r.id) === studentId)
  function open(section?: Section, row?: Student) {
    const path =
      '/dashboard' + (section ? '/' + section : '') + (row ? '/' + (masked ? row.order : row.id) : '')
    if (!section && active && state?.fromDashboard) {
      go(-1)
      return
    }
    if (path !== pathname)
      go(path, { replace: !!active, state: { fromDashboard: !active || !!state?.fromDashboard } })
    if (!section && !active) window.scrollTo({ top: 0, behavior: compact ? 'instant' : 'smooth' })
  }
  useEffect(() => {
    if (!text) return
    const id = setTimeout(() => toast(''), 3500)
    return () => clearTimeout(id)
  }, [text])
  useEffect(() => {
    document.title =
      (active && Object.hasOwn(sections, active) ? sections[active] : role + ' Dashboard') +
      ' | LMS Placement System'
  }, [active, role])
  if (
    active &&
    (!Object.hasOwn(sections, active) ||
      rest.length ||
      (studentId && active !== 'student' && active !== 'log'))
  )
    return <Navigate to="/404" replace />
  if ((active === 'users' && role !== 'Admin') || (active === 'log' && !canLog))
    return <Navigate to="/dashboard" replace />
  if (!all)
    return (
      <div className="mx-auto max-w-7xl p-6">
        <Placeholder />
      </div>
    )
  if ((active === 'log' || active === 'student') && !selected)
    return <Navigate to="/dashboard" replace />
  return (
    <Context.Provider
      value={{
        role,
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
            <Heading />
            <Metrics />
            <Suspense fallback={<Placeholder chart />}>
              <Charts />
            </Suspense>
            <Recent />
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
