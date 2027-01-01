import { createContext, useContext } from 'react'
import type { Filters, Student, Summary } from './records'
import type { School, Learner } from '@/academics/model'
import type { Role } from './session'
export const sections = {
  students: 'Students',
  organizations: 'Organizations',
  courses: 'Courses',
  instructors: 'Instructors',
  batches: 'Batches',
  enrollments: 'Enrollments',
  placements: 'Placements',
  'follow-ups': 'Follow-ups',
  reports: 'Reports',
  import: 'Excel Import',
  help: 'Help & shortcuts',
  tour: 'Guided tour',
  users: 'Users',
  settings: 'Settings',
  search: 'Global search',
  profile: 'My profile',
  notifications: 'Notifications',
  student: 'Student Profile',
  preview: 'Student overview',
  log: 'Log follow-up',
  export: 'Export report',
}
export type Section = keyof typeof sections
export type DashboardContext = {
  role: Role
  user: import('./users').User
  masked: boolean
  canLog: boolean
  compact: boolean
  filters: Filters
  setFilters: (next: Filters) => void
  all: Student[]
  rows: Student[]
  stats: Summary
  active?: Section
  selected?: Learner
  page?: Section
  school: School
  setPrivacy: (hide: boolean) => void
  open: (section?: Section, row?: Student) => void
  toast: (text: string) => void
}
export const Context = createContext<DashboardContext | null>(null)
export function useDashboard() {
  const ctx = useContext(Context)
  if (!ctx) throw new Error('Dashboard provider missing')
  return ctx
}
