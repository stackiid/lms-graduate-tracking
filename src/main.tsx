import { Component, StrictMode, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Navigate, useLocation } from 'react-router-dom'
import { LazyMotion, domAnimation, m, MotionConfig, AnimatePresence } from 'motion/react'
import { useSession } from './lib/session'
import { useConditions } from './lib/readiness'
import { Busy } from './components/common'
import { Button } from './components/ui/button'
import { TooltipProvider } from './components/ui/tooltip'
import './style.css'

import SignIn from './features/SignIn'
import { currentPage, updateHead } from './lib/pages'
import { countView } from './lib/privacy'
import './release.css'
const Workspace = lazy(() => import('./features/Workspace'))
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="recovery">
        <img src="./favicon.svg" alt="LMS" width="50" height="50" />
        <h1>We couldn't open this view</h1>
        <p>
          Check your connection and allow site storage for this demo. Your saved records have not been
          reset.
        </p>
        <Button onClick={() => location.reload()}>Retry</Button>
        <Button
          variant="outline"
          onClick={() => {
            useSession.getState().logout()
            location.hash = '/login'
            location.reload()
          }}
        >
          Return to sign in
        </Button>
      </main>
    )
  }
}
function App() {
  const role = useSession((s) => s.role)
  const { pathname } = useLocation()
  const { compact } = useConditions()
  const dashboardPath = pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  const home = role ? '/dashboard' : '/login'
  const redirect = pathname === '/' || (!role && dashboardPath) || (!!role && pathname === '/login')
  const isDashboard = !!role && (redirect || dashboardPath)
  const signingIn = !role && (redirect || pathname === '/login')
  const page = signingIn ? 'Sign in' : isDashboard ? 'Dashboard' : 'Page not found'
  useEffect(() => {
    document.documentElement.classList.toggle('low-power', compact)
  }, [compact])
  const seen = useRef('')
  useEffect(() => {
    if (redirect) return
    const name = currentPage(pathname, role)
    updateHead(name, role)
    if (seen.current !== pathname) {
      countView(name)
      seen.current = pathname
    }
  }, [redirect, pathname, role])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  return (
    <MotionConfig
      reducedMotion={compact ? 'always' : 'user'}
      transition={{ duration: compact ? 0 : 0.2 }}
    >
      {redirect && <Navigate to={home} replace />}
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={page}
          initial={compact ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: compact ? 0 : 0.14 }}
        >
          <Suspense fallback={<Busy dashboard={isDashboard} />}>
            {isDashboard && role ? (
              <Workspace key={role} role={role} />
            ) : signingIn ? (
              <SignIn />
            ) : (
              <main className="recovery not-found">
                <img src="./favicon.svg" alt="LMS" width="50" height="50" />
                <h1>404 - Page not found</h1>
                <p>Check the address or return to the placement system to find your page.</p>
                <Button asChild>
                  <Link to={home}>Return to {role ? 'dashboard' : 'sign in'}</Link>
                </Button>
              </main>
            )}
          </Suspense>
        </m.div>
      </AnimatePresence>
    </MotionConfig>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>
      <HashRouter>
        <LazyMotion features={domAnimation}>
          <TooltipProvider delayDuration={350}>
            <App />
          </TooltipProvider>
        </LazyMotion>
      </HashRouter>
    </Boundary>
  </StrictMode>
)
