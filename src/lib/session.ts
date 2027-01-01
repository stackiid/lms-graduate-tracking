import { create } from 'zustand'

export const accounts = {
  Admin: {
    name: 'Engr. Salman Tariq',
    email: 'salman.tariq@lms.edu.pk',
    access: 'Academic management and graduate tracking',
  },
  Coordinator: {
    name: 'Ahmed Raza',
    email: 'coordinator@lms.edu.pk',
    access: 'Training administration and follow-up logging',
  },
  Instructor: {
    name: 'Ayesha Siddiqui',
    email: 'instructor@lms.edu.pk',
    access: 'Attendance and scores for assigned batches',
  },
  Viewer: {
    name: 'Bilal Shah',
    email: 'viewer@lms.edu.pk',
    access: 'Read-only access with student identities masked',
  },
}
export type Role = keyof typeof accounts
export const roles = Object.keys(accounts) as Role[]
// This public demo string is a form exercise, never a secret or a real password.
export const demoPass = 'Placement26!'
export function authenticate(email: string, pass: string) {
  return roles.find((r) => accounts[r].email === email.trim().toLowerCase() && pass === demoPass)
}
const key = 'lms:role'
export function read(key: string, temporary = false) {
  try {
    return (temporary ? sessionStorage : localStorage).getItem(key)
  } catch {
    return null
  }
}
export function write(key: string, value: string | null, temporary = false) {
  try {
    const storage = temporary ? sessionStorage : localStorage
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, value)
  } catch {
    /* Preferences become session-only when Web Storage is disabled. */
  }
}
function restore() {
  const saved = read(key, true) ?? read(key)
  return roles.find((r) => r === saved)
}
type Session = {
  role: Role | undefined
  uid: string
  login: (role: Role, remember: boolean, uid?: string) => void
  logout: () => void
  simplified: boolean
  setSimple: (simple: boolean) => void
}
export const useSession = create<Session>((set) => ({
  role: restore(),
  uid: read('lms:uid', !!read(key, true)) ?? restore() ?? '',
  login: (role, remember, uid = role) => {
    write('lms:uid', null)
    write('lms:uid', null, true)
    write('lms:uid', uid, !remember)
    write(key, null)
    write(key, null, true)
    write(key, role, !remember)
    set({ role, uid })
  },
  logout: () => {
    roles.forEach((role) => {
      write('lms:filters:' + role, null, true)
      write('lms:mask:' + role, null, true)
    })
    write(key, null)
    write(key, null, true)
    for (const part of ['filters', 'mask', 'recent'])
      write('lms:' + part + ':' + useSession.getState().uid, null, true)
    write('lms:uid', null)
    write('lms:uid', null, true)
    set({ role: undefined, uid: '' })
  },
  simplified: read('lms:reduced') === 'true',
  setSimple: (simplified) => {
    write('lms:reduced', String(simplified))
    set({ simplified })
  },
}))
