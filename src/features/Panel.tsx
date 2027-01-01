import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Download, Printer, Check, FileSpreadsheet } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

import { Button } from '@/components/ui/button'

import { Choice, Empty } from '@/components/common'
import { sections, useDashboard, type Section } from '@/lib/dashboard'
import { displayName, type Student } from '@/lib/records'
import { downloadReport } from '@/lib/report'
import { accounts } from '@/lib/session'
import { initials, number, pct } from '@/lib/utils'
import { Trap, rejectAutomated, spamMessage } from '@/lib/submit'
import { commit } from '@/lib/db'
import { apply } from '@/academics/commands'
import { Badge, DueList } from './Dashboard'

import { Finder, Guide } from '@/system/Assistant'
function Details({ row: r }: { row: Student }) {
  const { masked, open } = useDashboard()
  return (
    <div className="details">
      <div className="identity">
        <div className="avatar">{masked ? 'ST' : initials(r.name)}</div>
        <div>
          <b>{displayName(r, masked)}</b>
          <small>{masked ? 'Identity masked' : r.id + ' · ' + r.cnic}</small>
        </div>
        <Badge label={r.status} />
      </div>
      <dl>
        <dt>Organization</dt>
        <dd>{r.org}</dd>
        <dt>Course</dt>
        <dd>{r.course}</dd>
        <dt>Batch</dt>
        <dd>{r.batch}</dd>
        <dt>Instructor</dt>
        <dd>{r.instructor}</dd>
        <dt>Outcome</dt>
        <dd>{r.outcome ?? 'Not checked'}</dd>
        {r.job && (
          <>
            <dt>Job title</dt>
            <dd>{r.job.title}</dd>
            {!masked && (
              <>
                <dt>Company / client</dt>
                <dd>{r.job.company}</dd>
                <dt>Monthly salary</dt>
                <dd>PKR {number(r.job.salary)}</dd>
              </>
            )}
            <dt>Verification</dt>
            <dd>
              <Badge label={r.job.verified ? 'Verified' : 'Unverified'} />
            </dd>
          </>
        )}
        <dt>Follow-up</dt>
        <dd>{r.due ? r.days + ' days · ' + r.due : r.checked ? 'Completed' : 'Not checked'}</dd>
      </dl>
      {r.log && !masked && (
        <div className="saved-log">
          <b>
            {r.log.method} · {r.log.staff}
          </b>
          <small>{new Date(r.log.time).toLocaleString('en-GB')}</small>
          <p>{r.log.note}</p>
        </div>
      )}
      <Button onClick={() => open('student', r)}>View full profile</Button>
    </div>
  )
}
function QuickLog({ row }: { row: Student }) {
  const { role, toast, open, school, user } = useDashboard()
  const [snapshot] = useState(school)
  const [method, setMethod] = useState('Call')
  const [note, update] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function save(e: FormEvent) {
    e.preventDefault()
    if (rejectAutomated(e.currentTarget as HTMLFormElement)) {
      setError(spamMessage)
      return
    }
    if (note.trim().length < 3) {
      setError('Enter at least three characters about the outcome.')
      return
    }
    if (saving) return
    setSaving(true)
    try {
      await commit(
        snapshot.revision,
        apply(
          snapshot,
          { type: 'check', id: row.id },
          { days: String(row.days), method, note: note.trim(), outcome: 'Completed' },
          role,
          user
        ),
        'check'
      )
      toast('Follow-up saved for ' + row.name)
      open()
    } catch {
      setError('Could not save. Check your storage or reopen this record.')
      setSaving(false)
    }
  }
  return row.due ? (
    <form onSubmit={save} className="quicklog" data-unsaved={!!note || method !== 'Call'}>
      <div>
        <b>{row.name}</b>
        <small>
          {row.days}-day check · {row.org} {row.city}
        </small>
      </div>
      <Choice
        label="Contact method"
        value={method}
        options={['Call', 'WhatsApp', 'Email', 'Visit']}
        change={setMethod}
      />
      <label>
        Outcome notes
        <textarea
          maxLength={500}
          rows={4}
          value={note}
          onChange={(e) => {
            update(e.target.value)
            setError('')
          }}
          placeholder="What did the graduate confirm?"
          aria-invalid={!!error}
          aria-describedby={error ? 'check-error' : undefined}
          aria-required="true"
        />
      </label>
      {error && (
        <span id="check-error" className="error" role="alert">
          {error}
        </span>
      )}
      <Trap />
      <Button type="submit" disabled={saving}>
        <Check size={16} />
        Complete check
      </Button>
    </form>
  ) : (
    <Empty>Follow-up completed.</Empty>
  )
}
function Report({ exporting }: { exporting: boolean }) {
  const { filters, stats: s, rows, open, toast } = useDashboard()
  return (
    <div className="details">
      <div className="identity">
        <FileSpreadsheet className="text-primary" />
        <div>
          <b>Dashboard summary · {filters.year}</b>
          <small>
            {Object.values(filters).slice(1).filter(Boolean).join(' · ') || 'All available records'}
          </small>
        </div>
      </div>
      <dl>
        <dt>Enrolled</dt>
        <dd>{number(s.total)}</dd>
        <dt>Graduated</dt>
        <dd>{number(s.grads.length)}</dd>
        <dt>Placed</dt>
        <dd>{number(s.jobs.length)}</dd>
        <dt>Placement rate</dt>
        <dd>{pct(s.jobs.length, s.grads.length)}</dd>
        <dt>Follow-up coverage</dt>
        <dd>{pct(s.checks, s.grads.length)}</dd>
      </dl>
      <p>
        {exporting
          ? 'The CSV includes summary metrics, organization performance, course totals, outcomes, and monthly trends. It excludes personal details.'
          : 'Placement rate counts graduates with a recorded placement, including pending verification. Follow-up coverage counts graduates with at least one completed check. Both use graduates as the denominator.'}
      </p>
      <div className="dialog-actions">
        <Button
          variant="outline"
          onClick={() => {
            open()
            setTimeout(() => window.print(), 300)
          }}
        >
          <Printer />
          Print dashboard
        </Button>
        <Button
          onClick={() => {
            downloadReport(s, filters, rows)
            open()
            toast('Dashboard CSV prepared')
          }}
        >
          <Download />
          Download CSV
        </Button>
      </div>
    </div>
  )
}
function Content({ section }: { section: Section }) {
  const { role, user, selected, stats, open } = useDashboard()
  switch (section) {
    case 'preview':
      return selected ? <Details row={selected} /> : null
    case 'log':
      return selected ? <QuickLog row={selected} /> : null
    case 'help':
    case 'tour':
      return <Guide guided={section === 'tour'} />
    case 'notifications':
      return (
        <>
          <DueList rows={stats.due.filter((r) => r.due === 'Overdue')} />
          <Button variant="outline" onClick={() => open('follow-ups')}>
            View all due checks ({stats.due.length})
          </Button>
          <small>
            {stats.due.filter((r) => r.due === 'Due today').length} due today ·{' '}
            {stats.due.filter((r) => r.due === 'Due soon').length} due in the next seven days
          </small>
        </>
      )
    case 'export':
      return <Report exporting />
    case 'profile':
      return (
        <div className="identity">
          <div className="avatar">{initials(user.name)}</div>
          <div>
            <b>{user.name}</b>
            <small>{user.email}</small>
            <small>{accounts[role].access}</small>
          </div>
          <Badge label={role} />
        </div>
      )
    default:
      return <Finder />
  }
}
export default function Panel() {
  const { active, open, filters, stats } = useDashboard()
  const previous = useRef<HTMLElement | null>(null)
  const [last, setLast] = useState(active)
  const [discard, ask] = useState(false)
  useEffect(() => {
    ask(false)
  }, [active])
  useEffect(() => {
    if (active) setLast(active)
  }, [active])
  const section = active ?? last
  if (!section) return null
  const descriptions: Partial<Record<Section, string>> = {
    search: 'Search all academic years or jump to a page. Use arrow keys and Enter.',
    help: 'Workspace guidance and keyboard controls',
    tour: 'Explore the graduate tracking workflow.',
    notifications: stats.overdue + ' overdue retention checks in the current selection.',
    'follow-ups': 'Pending 30, 90, and 180-day retention checks.',
    log: 'Record a simulated check. No message will be sent.',
    users: 'Demo roles and their dashboard permissions.',
    profile: 'Current demo session',
    settings: 'Display and storage preferences',
    preview: 'Training and career outcomes',
    export: 'Export the current filtered view.',
  }
  return (
    <Dialog
      open={!!active}
      onOpenChange={(v) => {
        if (!v) {
          if (discard) ask(false)
          else if (active === 'log' && document.querySelector('.quicklog[data-unsaved=true]')) ask(true)
          else open()
        }
      }}
    >
      <DialogContent
        className="detail-panel"
        onOpenAutoFocus={(e) => {
          previous.current = document.activeElement as HTMLElement
          const input = (e.target as HTMLElement).querySelector<HTMLElement>(
            'input:not([tabindex="-1"],[type="hidden"]),textarea'
          )
          if (input) {
            e.preventDefault()
            input.focus()
          }
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          previous.current?.focus({ preventScroll: true })
        }}
      >
        <DialogHeader>
          <DialogTitle>{discard ? 'Discard unsaved changes?' : sections[section]}</DialogTitle>
          <DialogDescription>
            {descriptions[section] ?? filters.year + ' · Dashboard overview'}
          </DialogDescription>
        </DialogHeader>
        {discard && (
          <div className="dialog-actions p-5">
            <Button autoFocus variant="outline" onClick={() => ask(false)}>
              Keep Editing
            </Button>
            <Button variant="destructive" onClick={() => open()}>
              Discard Changes
            </Button>
          </div>
        )}
        <div className="dialog-body" hidden={discard} key={section}>
          <Content section={section} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
