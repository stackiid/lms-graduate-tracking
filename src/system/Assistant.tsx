import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faArrowRight, faGraduationCap } from '@fortawesome/free-solid-svg-icons'
import { m, AnimatePresence } from 'motion/react'
import { useDashboard, sections, type Section } from '@/lib/dashboard'
import { read } from '@/lib/session'
import { displayName, matchStudent } from '@/lib/records'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Empty } from '@/components/common'
import { Badge } from '@/features/Dashboard'
const destinations: Section[] = [
  'students',
  'placements',
  'follow-ups',
  'reports',
  'organizations',
  'courses',
  'batches',
  'enrollments',
  'instructors',
  'settings',
  'users',
  'import',
  'notifications',
  'help',
  'tour',
]
export function Finder() {
  const { open, masked, user, school, canLog, role } = useDashboard()
  const [query, set] = useState('')
  const [limit, more] = useState(8)
  const q = query.trim().toLowerCase()
  const recent = (read('lms:recent:' + user.id, true) ?? '').split(',')
  const base = school.students.filter((r) => !r.archived)
  const matches = q
    ? base.filter(
        (r) =>
          matchStudent(r, q, masked) ||
          q
            .split(/\s+/)
            .every(
              (word) =>
                [
                  r.instructor,
                  r.year,
                  ...(!masked ? [r.job?.company, r.contact.email, r.contact.whatsapp] : []),
                ].some((v) => v?.toLowerCase().includes(word)) || matchStudent(r, word, masked)
            )
      )
    : recent.flatMap((id) => base.filter((r) => r.id === id))
  const commands = destinations.filter(
    (k) =>
      (k !== 'users' || (role === 'Admin' && !masked)) &&
      (k !== 'import' || canLog) &&
      (k !== 'instructors' || role !== 'Instructor') &&
      (!q || sections[k].toLowerCase().includes(q))
  )
  const priority = commands.some((k) => sections[k].toLowerCase() === q)
  return (
    <div
      className="finder"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button'))
        const i = items.indexOf(document.activeElement as HTMLElement)
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
      }}
    >
      <div className="search-field">
        <Search size={17} />
        <Input
          autoFocus
          aria-label="Search dashboard records"
          placeholder={
            masked ? 'Student alias, course, batch or page' : 'Student, phone, employer, batch or page'
          }
          value={query}
          onChange={(e) => {
            set(e.target.value)
            more(8)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (priority || !matches.length) {
                if (commands.length) open(commands[0])
              } else open('preview', matches[0])
            }
          }}
        />
      </div>
      {matches.length > 0 && (
        <>
          <h3>{q ? 'Matching students' : 'Recently viewed'}</h3>
          <div className="list">
            {matches.slice(0, limit).map((r) => (
              <button key={r.id} className="result" onClick={() => open('preview', r)}>
                <span>
                  <b>{displayName(r, masked)}</b>
                  <small>
                    {r.year} · {r.org} · {r.course} · {r.batch || 'Unassigned'}
                  </small>
                </span>
                <Badge label={r.status} />
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          {matches.length > limit && (
            <button className="link" onClick={() => more(limit + 15)}>
              Show more
            </button>
          )}
        </>
      )}
      {commands.length > 0 && (
        <>
          <h3>Go to</h3>
          <div className="command-links">
            {commands.map((k) => (
              <button key={k} onClick={() => open(k)}>
                {sections[k]}
                <Icon icon={faArrowRight} />
              </button>
            ))}
          </div>
        </>
      )}
      {!matches.length && !commands.length && <Empty>No matching records. Try another search.</Empty>}
      <small role="status">{matches.length + commands.length} results</small>
    </div>
  )
}
const tour: [Section, string, string][] = [
  [
    'students',
    'Find a student',
    'Open a profile to review enrollment, employment and contact history. Use the privacy mask when presenting.',
  ],
  [
    'enrollments',
    'Track training',
    'Review each batch, record attendance and scores, and graduate students to start follow-up reminders.',
  ],
  [
    'placements',
    'Review outcomes',
    'Check placement evidence, compare job types, and use the row menu to record job changes.',
  ],
  [
    'follow-ups',
    'Plan the next check',
    'Select a status card to focus the queue. Log contact or reschedule a reminder.',
  ],
  [
    'reports',
    'Share results',
    'Filter by training partner. Open Metric Definitions to check the denominators before exporting.',
  ],
  [
    'settings',
    'Protect your data',
    'Review activity or export a local backup as an administrator. Use fictional data in this demo.',
  ],
]
export function Guide({ guided }: { guided: boolean }) {
  const { page, open, compact } = useDashboard()
  const go = useNavigate()
  const [step, choose] = useState(0)
  const [target, title, info] = tour[step]
  const contextual =
    tour.find((t) => t[0] === page)?.[2] ??
    (page === 'import'
      ? 'Download the template, map headers and check the preview. Import history supports rollback.'
      : page === 'users'
        ? 'Edit a local account to activate or deactivate it and assign instructor access.'
        : 'Search across academic years with Ctrl + K. Select a record to review details or use the sidebar to open a module.')
  function move(n: number) {
    choose(n)
    go('/dashboard/tour', { replace: true, state: { background: tour[n][0], fromDashboard: true } })
  }
  return guided ? (
    <div className="guide">
      <div className="guide-progress">
        {tour.map(([k], i) => (
          <button
            key={k}
            onClick={() => move(i)}
            aria-label={'Tour step ' + (i + 1)}
            aria-current={step === i ? 'step' : undefined}
          />
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: compact ? 0 : 0.15 }}
        >
          <span className="guide-mark">
            <Icon icon={faGraduationCap} />
          </span>
          <small>
            Step {step + 1} of {tour.length} · {sections[target]}
          </small>
          <h3>{title}</h3>
          <p>{info}</p>
          <button className="link" onClick={() => open(target)}>
            Explore {sections[target]} <Icon icon={faArrowRight} />
          </button>
        </m.div>
      </AnimatePresence>
      <div className="spread">
        <Button variant="outline" onClick={() => (step ? move(step - 1) : open('help'))}>
          Back
        </Button>
        <Button onClick={() => (step === tour.length - 1 ? open('students') : move(step + 1))}>
          {step === tour.length - 1 ? 'Finish tour' : 'Next step'}
        </Button>
      </div>
    </div>
  ) : (
    <div className="guide">
      <h3>{page ? sections[page] : 'Dashboard'}</h3>
      <p>{contextual}</p>
      <div className="key-list">
        {[
          ['Ctrl / Cmd + K', 'Open command palette'],
          ['/', 'Search records'],
          ['Alt + S', 'Student directory'],
          ['Alt + P', 'Placements'],
          ['Alt + F', 'Follow-ups'],
          ['Alt + R', 'Reports'],
          ['?', 'Help and shortcuts'],
          ['Esc', 'Close a dialog'],
        ].map(([k, v]) => (
          <div key={k}>
            <span>{v}</span>
            <kbd>{k}</kbd>
          </div>
        ))}
      </div>
      <Button onClick={() => open('tour')}>Start guided tour</Button>
    </div>
  )
}
