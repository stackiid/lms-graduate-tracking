import Dexie, { type Table } from 'dexie'
import { seedYear } from './seed'
import type { Student } from './records'

class DemoDatabase extends Dexie {
  students!: Table<Student, string>
  constructor() {
    super('lms-tracking-demo')
    this.version(1).stores({ students: 'id,year,batch,org,course,instructor' })
    // The populate event runs in the database creation transaction, including in multiple tabs.
    this.on('populate', (tx) => {
      void tx.table('students').bulkAdd([...seedYear(), ...seedYear('2025')])
    })
  }
}
export const db = new DemoDatabase()
export async function completeCheck(id: string, log: NonNullable<Student['log']>) {
  return db.transaction('rw', db.students, async () => {
    const row = await db.students.get(id)
    if (!row?.due) throw new Error('This check is no longer due.')
    await db.students.update(id, { checked: true, due: undefined, log })
  })
}
