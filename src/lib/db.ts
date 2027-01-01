import Dexie, { type Table, type Transaction } from 'dexie'
import { seedYear } from './seed'
import { baseSchool, project, type Item, type Learner, type School } from '@/academics/model'
import type { Change } from '@/academics/commands'
import type { Student } from './records'

async function install(tx: Transaction, rows: Student[]) {
  const school = baseSchool(rows)
  await tx.table('students').bulkPut(school.students)
  await tx.table('catalog').bulkPut(school.items)
  await tx.table('state').put({ id: 'version', revision: 0 })
}
class DemoDatabase extends Dexie {
  students!: Table<Learner, string>
  catalog!: Table<Item, string>
  state!: Table<{ id: string; revision: number }, string>
  constructor() {
    super('lms-tracking-demo')
    this.version(1).stores({ students: 'id,year,batch,org,course,instructor' })
    this.version(2)
      .stores({ students: 'id,year,batch,org,course,instructor,&cnic', catalog: 'id,kind', state: 'id' })
      .upgrade(async (tx) => install(tx, await tx.table('students').toArray()))
    this.on('populate', (tx) => install(tx, [...seedYear(), ...seedYear('2025')]))
  }
}
export const db = new DemoDatabase()
const stores = [db.students, db.catalog, db.state]
export function readSchool(): Promise<School> {
  return db.transaction('r', stores, async () => {
    const [items, rows, state] = await Promise.all([
      db.catalog.toArray(),
      db.students.toCollection().sortBy('order'),
      db.state.get('version'),
    ])
    const map = new Map(items.map((i) => [i.id, i]))
    return { items, students: rows.map((r) => project(r, map)), revision: state!.revision }
  })
}
// Reject stale drafts instead of losing another tab's changes or overbooking a seat.
export async function commit(revision: number, change: Change) {
  await db.transaction('rw', stores, async () => {
    if ((await db.state.get('version'))?.revision !== revision)
      throw new Error('Records changed in another tab. Reopen this form to use the latest data.')
    if (change.item) await db.catalog.put(change.item)
    if (change.students.length) await db.students.bulkPut(change.students)
    await db.state.put({ id: 'version', revision: revision + 1 })
  })
}
export async function completeCheck(id: string, log: NonNullable<Student['log']>) {
  await db.transaction('rw', stores, async () => {
    const r = await db.students.get(id)
    if (!r?.due || r.unavailable || r.archived) throw new Error('Check unavailable.')
    await db.students.update(id, {
      checked: true,
      due: undefined,
      log,
      checks: [{ ...log, outcome: 'Completed', days: r.days }, ...r.checks],
    })
    await db.state.update('version', (s) => {
      s.revision++
    })
  })
}
