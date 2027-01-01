import Dexie, { type Table, type Transaction } from 'dexie'
import { throttle } from './submit'
import { seedYear } from './seed'
import { baseSchool, project, type Learner, type School, type Item } from '@/academics/model'
import { migrate, urgency } from '@/outcomes/tracking'
import type { Change } from '@/academics/commands'
import { useSession } from './session'
import { demoUsers, type User } from './users'
import type { Student } from './records'

export type Activity = {
  id: string
  uid: string
  actor: string
  time: string
  kind: string
  message: string
  count: number
  undo: boolean
  reversed?: boolean
}
type Recovery = { id: string; before: Learner[]; after: Learner[] }
async function install(tx: Transaction, rows: Student[], fresh = false) {
  const school = baseSchool(rows)
  if (fresh) {
    migrate(school.students, true)
    await tx.table('users').bulkPut(demoUsers())
  }
  await tx.table('students').bulkPut(school.students)
  await tx.table('catalog').bulkPut(school.items)
  await tx.table('state').put({ id: 'version', revision: 0 })
}
class Local extends Dexie {
  students!: Table<Learner, string>
  catalog!: Table<Item, string>
  state!: Table<{ id: string; revision: number }, string>
  users!: Table<User, string>
  activity!: Table<Activity, string>
  recovery!: Table<Recovery, string>
  constructor() {
    super('lms-tracking-demo')
    this.version(1).stores({ students: 'id,year,batch,org,course,instructor' })
    this.version(2)
      .stores({ students: 'id,year,batch,org,course,instructor,&cnic', catalog: 'id,kind', state: 'id' })
      .upgrade(async (tx) => install(tx, await tx.table('students').toArray()))
    this.version(3)
      .stores({ users: 'id,&email', activity: 'id,time,kind', recovery: 'id' })
      .upgrade(async (tx) => {
        const t = tx.table('students'),
          rows = await t.toCollection().sortBy('order')
        migrate(rows)
        await t.bulkPut(rows)
        await tx.table('users').bulkPut(demoUsers())
      })
    this.on('populate', (tx) => install(tx, [...seedYear(), ...seedYear('2025')], true))
  }
}
export const db = new Local()
export function readSchool(): Promise<School> {
  return db.transaction('r', [db.students, db.catalog, db.state, db.users], async () => {
    const [items, rows, state, users] = await Promise.all([
      db.catalog.toArray(),
      db.students.toCollection().sortBy('order'),
      db.state.get('version'),
      db.users.toArray(),
    ])
    const map = new Map(items.map((i) => [i.id, i]))
    return {
      items,
      students: rows.map((r) => project({ ...r, due: urgency(r.next) }, map)),
      revision: state!.revision,
      users,
    }
  })
}
function log(u: User, message: string, kind: string, count = 1): Activity {
  return {
    id: crypto.randomUUID(),
    uid: u.id,
    time: new Date().toISOString(),
    actor: u.name,
    message,
    kind,
    count,
    undo: ['Import', 'archive', 'endWork'].includes(kind),
  }
}
export async function signInDemo(email: string) {
  return db.transaction('rw', [db.users, db.activity], async () => {
    const user = await db.users.where('email').equals(email.trim().toLowerCase()).first()
    if (!user?.active) return
    await db.users.update(user.id, { last: new Date().toISOString() })
    await db.activity.add(log(user, 'Signed in', 'Account'))
    return user
  })
}
async function guard(revision: number) {
  if ((await db.state.get('version'))?.revision !== revision)
    throw Error('Records changed in another tab. Reopen this form to use the latest data.')
  const { uid, role } = useSession.getState()
  const u = await db.users.get(uid)
  if (!u?.active || u.role !== role || role === 'Viewer')
    throw Error('This session cannot change records. Sign in again.')
  await db.state.put({ id: 'version', revision: revision + 1 })
  return u
}
export async function commit(revision: number, c: Change, kind = 'Record') {
  throttle('record')
  await db.transaction('rw', db.tables, async () => {
    const u = await guard(revision)
    if ((u.role === 'Instructor' && kind !== 'progress') || (c.user && u.role !== 'Admin'))
      throw Error('Permission denied.')
    if (c.item) await db.catalog.put(c.item)
    if (c.user) await db.users.put(c.user)
    const event = log(u, c.message, kind, c.students.length || 1)
    if (event.undo) {
      const before = (await db.students.bulkGet(c.students.map((s) => s.id))).filter(
        (r): r is Learner => !!r
      )
      await db.recovery.add({ id: event.id, before, after: c.students })
    }
    if (c.students.length) await db.students.bulkPut(c.students)
    await db.activity.add(event)
  })
}
export async function undoEvent(revision: number, id: string) {
  await db.transaction('rw', db.tables, async () => {
    const u = await guard(revision),
      saved = await db.recovery.get(id),
      entry = await db.activity.get(id)
    if (!saved || !entry || !(u.role === 'Admin' || (u.role === 'Coordinator' && entry.uid === u.id)))
      throw Error('This action cannot be undone.')
    const current = await db.students.bulkGet(saved.after.map((r) => r.id))
    if (current.some((r, i) => JSON.stringify(r) !== JSON.stringify(saved.after[i])))
      throw Error('Affected records were edited later. Undo would overwrite newer changes.')
    if (entry.kind === 'archive') {
      const all = await db.students.toArray()
      for (const b of await db.catalog.where('kind').equals('batches').toArray()) {
        const taken = (r: Learner) =>
          !r.archived &&
          r.enrollments.some((e) => e.batchId === b.id && ['Enrolled', 'Graduated'].includes(e.state))
        if (all.filter(taken).length + saved.before.filter(taken).length > Number(b.seats))
          throw Error('Increase seat capacity in ' + b.code + ' first.')
      }
    }
    const old = new Set(saved.before.map((s) => s.id))
    await db.students.bulkDelete(saved.after.filter((s) => !old.has(s.id)).map((s) => s.id))
    await db.students.bulkPut(saved.before)
    await db.activity.update(id, { reversed: true, undo: false })
    await db.recovery.delete(id)
    await db.activity.add(log(u, 'Undid ' + entry.message, 'Recovery', entry.count))
  })
}
export async function replaceRecords(revision: number, backup?: School) {
  await db.transaction('rw', db.tables, async () => {
    const u = await guard(revision)
    if (u.role !== 'Admin') throw Error('Administrator access required.')
    const s = backup ?? baseSchool([...seedYear(), ...seedYear('2025')])
    if (!backup) migrate(s.students, true)
    for (const t of [db.students, db.catalog, db.users, db.recovery, db.activity]) await t.clear()
    await db.students.bulkPut(s.students)
    await db.catalog.bulkPut(s.items)
    await db.users.bulkPut(s.users ?? demoUsers())
    await db.activity.add(
      log(
        u,
        backup ? 'Restored local backup' : 'Reset demonstration records',
        'Recovery',
        s.students.length
      )
    )
  })
}
