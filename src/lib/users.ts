import { accounts, roles, type Role } from './session'
export type User = {
  id: string
  name: string
  email: string
  role: Role
  active: boolean
  assigned?: string
  last?: string
}
export const demoUsers = (): User[] =>
  roles.map((role) => ({
    id: role,
    role,
    name: accounts[role].name,
    email: accounts[role].email,
    active: true,
    assigned: role === 'Instructor' ? 'instructor-0' : undefined,
  }))
