import { useEffect, useMemo, useState, lazy, Suspense, useRef, type ReactNode } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, m, useIsPresent } from 'motion/react'
import { CircleCheck, X } from 'lucide-react'
import { read, write, useSession, type Role } from '@/lib/session'
import { useConditions } from '@/lib/readiness'
import { Context, sections, type Section } from '@/lib/dashboard'
import { defaults, filtered, summarize, type Filters, type Student } from '@/lib/records'
import { readSchool } from '@/lib/db'
import { isAcademic, scopeSchool, ofKind, byId, openBatch } from '@/academics/model'
const Academy = lazy(() => import('@/academics/Academy'))
import { Placeholder } from '@/components/common'
import { today } from '@/academics/model'
import { usePrefs } from '@/system/preferences'
import '@/system/tools.css'
import { Header, Sidebar } from './Navigation'
import { Heading, Metrics, Recent } from './Dashboard'
const Charts = lazy(() => import('./Charts'))
import Panel from './Panel'
import { Consent } from '@/components/Privacy'

function PageFrame({
  children,
  compact,
  direction,
}: {
  children: ReactNode
  compact: boolean
  direction: number
}) {
  const present = useIsPresent()
  return (
    <m.div
      className="page-frame"
      inert={!present}
      custom={direction}
      variants={{
        start: (d: number) => ({ opacity: 0, x: 12 * d }),
        ready: {
          opacity: 1,
          x: 0,
          transition: { duration: compact ? 0 : 0.205, ease: [0.2, 0.72, 0.23, 1] },
        },
        leave: (d: number) => ({
          opacity: 0,
          x: -9 * d,
          transition: { duration: compact ? 0 : 0.105, ease: 'easeIn' },
        }),
      }}
      initial={compact ? false : 'start'}
      animate="ready"
      exit={compact ? undefined : 'leave'}
    >
      {children}
    </m.div>
  )
}
export default function Workspace({ role }: { role: Role }) {
  const uid = useSession((s) => s.uid)
  const [day, refresh] = useState(today)
  const prefs = usePrefs()
  useEffect(() => {
    const t = setInterval(() => refresh(today()), 30000)
    const focus = () => refresh(today())
    window.addEventListener('focus', focus)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', focus)
    }
  }, [])
  const [filters, setFilters] = useState<Filters>(() => {
    try {
      const saved = JSON.parse(read('lms:filters:' + uid, true) ?? 'null') as Filters | null
      if (
        saved &&
        /^\d{4}$/.test(saved.year) &&
        Object.keys(defaults).every((k) => typeof saved[k as keyof Filters] === 'string')
      )
        return saved
    } catch {
      /* Invalid preferences fall back to the initial cohort. */
    }
    return { ...defaults, year: read('lms:year:' + uid) ?? '2026' }
  })
  useEffect(() => {
    write('lms:filters:' + uid, JSON.stringify(filters), true)
  }, [filters, uid])
  const [text, toast] = useState('')
  const { compact } = useConditions()
  const { pathname, state } = useLocation()
  const go = useNavigate()
  const [, , name, studentId, ...rest] = pathname.split('/')
  const section = name as Section | undefined
  const active = isAcademic(section) ? undefined : section
  const page = (active ? state?.background : section) as Section | undefined
  const [privacy, setHidden] = useState(read('lms:mask:' + uid, true) === 'yes')
  function setPrivacy(value: boolean) {
    write('lms:mask:' + uid, value ? 'yes' : null, true)
    setHidden(value)
  }
  const masked = role === 'Viewer' || privacy
  const canLog = !masked && (role === 'Admin' || role === 'Coordinator')
  const data = useLiveQuery(readSchool, [day])
  const user = data?.users?.find((u) => u.id === uid && u.active && u.role === role)
  useEffect(() => {
    if (data && !user) useSession.getState().logout()
  }, [data, user])
  const school = useMemo(
    () => (data ? scopeSchool(data, role, user?.assigned) : undefined),
    [data, role, user]
  )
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
          ? {
              fromDashboard: !active || !!state?.fromDashboard,
              background: next === 'tour' ? 'students' : page,
              baseId,
            }
          : null,
      })
    } else if (!active) window.scrollTo({ top: 0, behavior: compact ? 'instant' : 'smooth' })
  }
  const order = page ? Object.keys(sections).indexOf(page) + 1 : 0
  const lastOrder = useRef(order)
  const direction = order < lastOrder.current ? -1 : 1
  const pageKey = page === 'student' ? 'student-' + baseId : page || 'dashboard'
  const previous = useRef(pageKey)
  useEffect(() => {
    lastOrder.current = order
    if (previous.current !== pageKey) {
      previous.current = pageKey
      if (!active) document.getElementById('content')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [pageKey, order, active])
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
  if (section && isAcademic(section) && (rest.length || (studentId && section !== 'student')))
    return <Navigate to="/404" replace />
  if (
    active &&
    (!Object.hasOwn(sections, active) ||
      rest.length ||
      (studentId && active !== 'preview' && active !== 'log'))
  )
    return <Navigate to="/404" replace />
  if (
    (page === 'users' && (role !== 'Admin' || masked)) ||
    (page === 'import' && !canLog) ||
    (active === 'log' && !canLog)
  )
    return <Navigate to="/dashboard" replace />
  if (!all || !school || !user)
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
        user,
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
      <div className={'workspace ' + (prefs.dense ? 'dense' : '')}>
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
            <AnimatePresence initial={false} mode="wait" custom={direction}>
              <PageFrame key={pageKey} direction={direction} compact={compact}>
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
              </PageFrame>
            </AnimatePresence>
          </main>
          <Consent workspace />
        </div>
        <Panel />
        <AnimatePresence>
          {text && (
            <m.div
              key={text}
              className="toast"
              role="status"
              initial={compact ? false : { opacity: 0, y: 12 }}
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
