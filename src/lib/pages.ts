import { sections, type Section } from './dashboard'
import type { Role } from './session'

export const pages = {
  login: 'Sign in',
  dashboard: 'Dashboard',
  ...sections,
  missing: 'Page not found',
}
export type PageName = keyof typeof pages
export const descriptions: Record<PageName, string> = {
  login:
    'Manage enrollment, track placements and review graduate employment at 30, 90 and 180 days across courses and training partners.',
  dashboard:
    'Monitor student enrollment, graduation, placement rates and follow-up coverage by academic year.',
  students: 'Find student profiles, check enrollment status and manage student records.',
  organizations: 'Review partner institutions, training batches and placement performance.',
  courses: 'Manage course codes, training hours and outcomes for each program.',
  instructors: 'Review instructor assignments and teaching responsibilities.',
  batches: 'Check cohort dates, classroom capacity and enrollment status.',
  enrollments: 'Manage student transfers, attendance, graduation and dropout records.',
  placements: 'Track graduate employment, job changes and verification.',
  'follow-ups': 'Plan and record graduate check-ins at 30, 90 and 180 days.',
  reports: 'Compare training outcomes and prepare aggregate partner reports.',
  import: 'Map, validate and import spreadsheet records into this browser.',
  users: 'Manage demonstration accounts and their access to the workspace.',
  settings: 'Adjust display preferences, privacy choices and local backups.',
  student: 'Review the selected student’s academic history and career outcomes.',
  help: 'Learn workspace shortcuts and find help for the current module.',
  tour: 'Take a guided tour of enrollment, placements and reports.',
  search: 'Find a student, batch or module in the current workspace.',
  profile: 'Review your demonstration account and role.',
  notifications: 'Review overdue reminders and follow-up activity.',
  preview: 'See a summary of academic progress and placement history.',
  log: 'Record a graduate contact and the outcome of the check.',
  export: 'Review totals and download a filtered dashboard summary.',
  missing: 'The requested LMS page could not be found. Return to the placement system.',
}
export function currentPage(path: string, role?: Role): PageName {
  if (path === '/login') return 'login'
  if (role && path === '/dashboard') return 'dashboard'
  if (role && path.startsWith('/dashboard/')) {
    const slug = path.split('/')[2]
    if (Object.hasOwn(sections, slug)) return slug as Section
  }
  return 'missing'
}
const entryRobots =
  typeof document === 'undefined'
    ? 'index,follow'
    : (document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? 'index,follow')
export function updateHead(name: PageName, role?: Role) {
  const title =
    name === 'login'
      ? 'LMS Graduate Tracking & Placement System'
      : (name === 'dashboard' && role ? role + ' Dashboard' : pages[name]) + ' | LMS Placement System'
  document.title = title
  const fields = {
    'meta[name="description"]': descriptions[name],
    'meta[name="robots"]': name === 'login' ? entryRobots : 'noindex,nofollow',
    'meta[property="og:title"]': title,
    'meta[property="og:description"]': descriptions[name],
    'meta[name="twitter:title"]': title,
    'meta[name="twitter:description"]': descriptions[name],
  }
  for (const [selector, content] of Object.entries(fields))
    document.querySelector(selector)?.setAttribute('content', content)
}
