import { lazy, Suspense, useState } from 'react'
import { m } from 'motion/react'
import { useDashboard } from '@/lib/dashboard'
import { EditorContext } from './shared'
import Students from './Students'
import Profile from './Profile'
import Enrollments from './Enrollments'
import Catalog from './Catalog'
import Editor from './Editor'
import { type Kind, type Learner, type Task } from './model'
import './academic.css'
import { Placeholder } from '@/components/common'
const Extensions = lazy(() => import('@/outcomes/Extensions'))
export default function Academy({ page, student }: { page: string; student?: Learner }) {
  const { filters, compact } = useDashboard()
  const [task, edit] = useState<Task>()
  const [generation, bump] = useState(0)
  return (
    <EditorContext.Provider value={edit}>
      <m.div
        className="academics"
        key={page + '-' + filters.year + (student?.id ?? '')}
        initial={compact ? false : { opacity: 0, y: 7 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        {['placements', 'follow-ups', 'reports', 'users', 'settings', 'import'].includes(page) ? (
          <Suspense fallback={<Placeholder />}>
            <Extensions page={page} />
          </Suspense>
        ) : page === 'student' ? (
          student && <Profile r={student} />
        ) : page === 'students' ? (
          <Students key={generation} />
        ) : page === 'enrollments' ? (
          <Enrollments key={generation} />
        ) : (
          <Catalog kind={page as Kind} key={generation} />
        )}
      </m.div>
      {task && (
        <Editor
          task={task}
          close={() => edit(undefined)}
          saved={() => {
            if (!task.id || task.type === 'restore' || task.type === 'archive') bump((n) => n + 1)
          }}
        />
      )}
    </EditorContext.Provider>
  )
}
