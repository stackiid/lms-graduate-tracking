import { useEffect, useState } from 'react'
import {
  PanelLeft,
  PanelLeftClose,
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  ContactRound,
  Layers2,
  ClipboardList,
  BriefcaseBusiness,
  Phone,
  ChartColumn,
  FileSpreadsheet,
  Settings,
  UserCog,
  ChevronRight,
  Menu,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faArrowRightFromBracket,
  faMagnifyingGlass,
  faUser,
  faGear,
  faCircleQuestion,
  faCircleCheck,
} from '@fortawesome/free-solid-svg-icons'
import { faBell } from '@fortawesome/free-regular-svg-icons'
import { usePrefs } from '@/system/preferences'
import { read, useSession, write } from '@/lib/session'
import { useDashboard, sections, type Section } from '@/lib/dashboard'
import { initials } from '@/lib/utils'
import { useConditions } from '@/lib/readiness'
import { Brand, Hint } from '@/components/common'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'

type Destination = Section | 'dashboard' | 'import'
const groups: [string, [Destination, LucideIcon][]][] = [
  ['Overview', [['dashboard', LayoutDashboard]]],
  [
    'Training & Academics',
    [
      ['students', Users],
      ['organizations', Building2],
      ['courses', BookOpen],
      ['instructors', ContactRound],
      ['batches', Layers2],
      ['enrollments', ClipboardList],
    ],
  ],
  [
    'Graduate Outcomes',
    [
      ['placements', BriefcaseBusiness],
      ['follow-ups', Phone],
    ],
  ],
  [
    'Analytics & Data',
    [
      ['reports', ChartColumn],
      ['import', FileSpreadsheet],
    ],
  ],
  [
    'System',
    [
      ['users', UserCog],
      ['settings', Settings],
    ],
  ],
]
function Nav({ small = false, close }: { small?: boolean; close?: () => void }) {
  const reminders = usePrefs((s) => s.reminders)
  const { open, page, role, stats, masked, canLog } = useDashboard()
  const active = page === 'student' ? 'students' : page
  return (
    <nav aria-label="Main navigation">
      {groups.map(([heading, items]) => (
        <div className="navgroup" key={heading}>
          <h2>{heading}</h2>
          {items.map(([path, Symbol]) => {
            if (
              (path === 'users' && (role !== 'Admin' || masked)) ||
              (path === 'instructors' && role === 'Instructor') ||
              (path === 'import' && !canLog)
            )
              return null
            const label =
              path === 'dashboard' ? 'Dashboard' : path === 'import' ? 'Excel Import' : sections[path]
            const selected =
              path === active ||
              (path === 'dashboard' &&
                (!active || !groups.some(([, g]) => g.some(([k]) => k === active))))
            const button = (
              <button
                key={path}
                className="navlink"
                aria-label={small ? label : undefined}
                aria-current={selected ? 'page' : undefined}

                onClick={() => {
                  close?.()
                  open(path === 'dashboard' ? undefined : path)
                }}
              >
                <Symbol size={18} />
                <span>{label}</span>
                {path === 'follow-ups' && reminders && stats.overdue > 0 && <b>{stats.overdue}</b>}
              </button>
            )
            return small ? (
              <Hint key={path} label={label}>
                {button}
              </Hint>
            ) : (
              button
            )
          })}
        </div>
      ))}
    </nav>
  )
}
export function Sidebar() {
  const [small, collapse] = useState(read('lms:rail') === 'true')
  function change() {
    write('lms:rail', String(!small))
    collapse(!small)
  }
  const title = small ? 'Expand sidebar' : 'Collapse sidebar'
  return (
    <aside className={'rail' + (small ? ' mini' : '')}>
      <div className="rail-top">
        <Brand />
        <Hint label={title}>
          <button className="rail-toggle" onClick={change} aria-label={title}>
            {small ? <PanelLeft size={18} /> : <PanelLeftClose size={17} />}
          </button>
        </Hint>
      </div>
      <Nav small={small} />
      <footer>Partners: NAVTTC · PSEB · Bano Qabil</footer>
    </aside>
  )
}
export function Header() {
  const { role, open, active, masked, stats, page, user } = useDashboard()
  const logout = useSession((s) => s.logout)
  const { offline } = useConditions()
  const [drawer, set] = useState(false)
  const account = user
  const reminders = usePrefs((s) => s.reminders)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !active &&
        !document.querySelector('[role="dialog"]') &&
        !(e.target as HTMLElement).closest('input,textarea,[contenteditable],select,[role="combobox"]')
      ) {
        const dest: Record<string, Section> = { '?': 'help', '/': 'search' }
        const links: Record<string, Section> = {
          s: 'students',
          f: 'follow-ups',
          r: 'reports',
          p: 'placements',
        }
        const target = e.altKey
          ? links[e.key.toLowerCase()]
          : !e.ctrlKey && !e.metaKey
            ? dest[e.key]
            : undefined
        if (target) {
          e.preventDefault()
          set(false)
          open(target)
          return
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!active && !document.querySelector('[role="dialog"]')) {
          set(false)
          open('search')
        }
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, open])
  return (
    <header className="topbar">
      <button className="drawer-toggle tool" aria-label="Open navigation" onClick={() => set(true)}>
        <Menu size={21} />
      </button>
      <Dialog open={drawer} onOpenChange={set}>
        <DialogContent className="drawer" aria-describedby="mobile-hint">
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <DialogDescription className="sr-only" id="mobile-hint">
            Browse dashboard views.
          </DialogDescription>
          <div className="rail-top">
            <Brand />
          </div>
          <Nav close={() => set(false)} />
        </DialogContent>
      </Dialog>
      <div className="crumbs">
        <span>LMS</span>
        <ChevronRight />
        <span>
          {page === 'student'
            ? 'Training & Academics'
            : (groups.find(([, items]) => items.some(([key]) => key === page))?.[0] ?? 'Overview')}
        </span>
        <ChevronRight />
        <strong>{page ? sections[page] : 'Dashboard'}</strong>
      </div>
      <div className="tools">
        {offline && (
          <Hint label="Offline - using local data">
            <WifiOff size={18} aria-label="Offline" />
          </Hint>
        )}
        <Hint label="Search records (Ctrl + K)">
          <button
            className="searchbox tool"
            aria-label={
              masked
                ? 'Search records: Search courses or batches'
                : 'Search records: Search students, CNIC, or batch.'
            }
            onClick={() => open('search')}
          >
            <Icon icon={faMagnifyingGlass} />
            <span>{masked ? 'Search courses or batches' : 'Search students, CNIC, or batch.'}</span>
          </button>
        </Hint>
        <Hint label="Help & shortcuts (?)">
          <button
            className="help-tool tool"
            aria-label="Help and shortcuts"
            onClick={() => open('help')}
          >
            <Icon icon={faCircleQuestion} />
          </button>
        </Hint>
        <Hint label="Notifications">
          <button
            className="notifications tool"
            aria-label={'Notifications, ' + stats.overdue + ' overdue'}
            onClick={() => open('notifications')}
          >
            <Icon icon={faBell} />
            {reminders && stats.overdue > 0 && <b>{stats.overdue}</b>}
          </button>
        </Hint>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="profile">
              <span className="sr-only">User menu </span>
              <span className="avatar">{initials(account.name)}</span>
              <span>
                {account.name}
                <small>{role}</small>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60" sideOffset={10}>
            <DropdownMenuLabel>
              {account.name}
              <small className="block font-normal text-muted-foreground">{account.email}</small>
              <small className="block font-normal">
                <Icon icon={faCircleCheck} /> {offline ? 'Offline - local data' : 'Online - local data'}
              </small>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => open('profile')}>
              <Icon icon={faUser} />
              My profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => open('help')}>
              <Icon icon={faCircleQuestion} />
              Help & shortcuts
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => open('settings')}>
              <Icon icon={faGear} />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={logout}>
              <Icon icon={faArrowRightFromBracket} />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Hint label="Sign out">
          <button className="logout tool" onClick={logout} aria-label="Sign out">
            <Icon icon={faArrowRightFromBracket} />
          </button>
        </Hint>
      </div>
    </header>
  )
}
