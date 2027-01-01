import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  ChevronRight,
  Search,
  Download,
  Printer,
  Check,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Choice, Empty } from '@/components/common'
import { sections, useDashboard, type Section } from '@/lib/dashboard'
import { displayName, matchStudent, type Student } from '@/lib/records'
import { downloadReport } from '@/lib/report'
import { accounts, roles, useSession } from '@/lib/session'
import { initials, number, pct } from '@/lib/utils'
import { completeCheck } from '@/lib/db'
import { Badge, DueList, Person } from './Dashboard'

function Finder({ section }: { section: Section }) {
  const { all, rows, stats, masked, open } = useDashboard()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const jobs = section === 'placements'
  const base = jobs ? stats.jobs : section === 'search' ? all : rows
  const results = base.filter((r) => matchStudent(r, query, masked))
  const size = 8
  const last = Math.max(0, Math.ceil(results.length / size) - 1)
  const pos = Math.min(last, page)
  const visible = results.slice(pos * size, pos * size + size)
  return (
    <div className="finder">
      <div className="search-field">
        <Search size={17} />
        <Input
          autoFocus
          aria-label="Search dashboard records"
          placeholder={masked ? 'Course, organization, city or batch' : 'Student, ID, CNIC or batch'}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && visible[0]) open('preview', visible[0])
          }}
        />
      </div>
      <div className="list">
        {visible.map((r) => (
          <button key={r.id} className="result" onClick={() => open('preview', r)}>
            <span>
              <b>{displayName(r, masked)}</b>
              <small>
                {r.org} · {r.course} · {r.batch}
              </small>
            </span>
            <Badge label={jobs ? (r.job?.verified ? 'Verified' : 'Unverified') : r.status} />
            <ChevronRight size={15} />
          </button>
        ))}
        {!results.length && <Empty>No matching records. Try another search.</Empty>}
      </div>
      <div className="pager">
        <span role="status">{number(results.length)} results</span>
        <Button variant="outline" size="sm" disabled={pos === 0} onClick={() => setPage(pos - 1)}>
          Previous
        </Button>
        <span>
          {pos + 1} / {last + 1}
        </span>
        <Button variant="outline" size="sm" disabled={pos >= last} onClick={() => setPage(pos + 1)}>
          Next
        </Button>
      </div>
    </div>
  )
}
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
  const { role, toast, open } = useDashboard()
  const [method, setMethod] = useState('Call')
  const [note, update] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function save(e: FormEvent) {
    e.preventDefault()
    if (note.trim().length < 3) {
      setError('Enter at least three characters about the outcome.')
      return
    }
    if (saving) return
    setSaving(true)
    try {
      await completeCheck(row.id, {
        staff: accounts[role].name,
        note: note.trim(),
        method,
        time: new Date().toISOString(),
      })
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
        />
      </label>
      {error && (
        <span className="error" role="alert">
          {error}
        </span>
      )}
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
  const { role, selected, stats, canLog, open } = useDashboard()
  const simple = useSession((s) => s.simplified)
  const set = useSession((s) => s.setSimple)

  switch (section) {
    case 'log':
      return selected ? <QuickLog row={selected} /> : null
    case 'preview':
      return selected ? <Details row={selected} /> : null
    case 'notifications':
    case 'follow-ups':
      return (
        <>
          <DueList
            rows={section === 'notifications' ? stats.due.filter((r) => r.due === 'Overdue') : stats.due}
          />
          {section === 'notifications' && (
            <Button variant="outline" onClick={() => open('follow-ups')}>
              View all due checks ({stats.due.length})
            </Button>
          )}
          {section === 'follow-ups' && stats.grads.some((r) => r.log) && (
            <div className="mt-3">
              <h3 className="font-semibold">Recently completed</h3>
              {stats.grads
                .filter((r) => r.log)
                .map((r) => (
                  <div className="due-row" key={r.id}>
                    <Person row={r} />
                    <Badge label="Completed" />
                  </div>
                ))}
            </div>
          )}
          {canLog && <small>Changes are saved on this browser only.</small>}
        </>
      )
    case 'reports':
    case 'export':
      return <Report exporting={section === 'export'} />
    case 'settings':
      return (
        <div className="details">
          <label className="flex items-center gap-3 font-medium">
            <Checkbox checked={simple} onCheckedChange={(value) => set(value === true)} />
            Reduce animations
          </label>
          <p>Device settings, low memory, and slow connections also limit animations automatically.</p>
          <div className="identity">
            <ShieldCheck className="text-primary" />
            <div>
              <b>Local demo storage</b>
              <small>
                Preferences and records stay in this browser. Use fictional information only.
              </small>
            </div>
          </div>
        </div>
      )
    case 'profile':
    case 'users':
      return (
        <div className="list">
          {(section === 'users' ? roles : [role]).map((r) => (
            <div key={r} className="identity">
              <div className="avatar">{initials(accounts[r].name)}</div>
              <div>
                <b>{accounts[r].name}</b>
                <small>{accounts[r].email}</small>
                <small>{accounts[r].access}</small>
              </div>
              <Badge label={r} />
            </div>
          ))}
        </div>
      )
    default:
      return <Finder section={section} />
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
    search: 'Search all available ' + filters.year + ' records. Press Enter to open the first match.',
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
          const input = (e.target as HTMLElement).querySelector('input')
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
