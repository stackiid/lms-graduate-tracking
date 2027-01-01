import { useState, useEffect, useRef } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faFileArrowDown,
  faFileArrowUp,
  faDatabase,
  faRotateLeft,
  faPlay,
} from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Choice } from '@/components/common'
import {
  Dialog,
  DialogHeader,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useDashboard } from '@/lib/dashboard'
import { useSession, write, read } from '@/lib/session'
import { replaceRecords } from '@/lib/db'
import { defaults } from '@/lib/records'
import { today, yearsIn, type School } from '@/academics/model'
import { saveAs, Tabs } from '@/outcomes/widgets'
import { preference, usePrefs } from './preferences'
import { PrivacyPanel } from '@/components/Privacy'
import { History } from './History'
import { snapshot, decode } from './backup'
function Toggle({
  label,
  description,
  value,
  set,
  locked,
}: {
  label: string
  description: string
  value: boolean
  set: (v: boolean) => void
  locked?: boolean
}) {
  return (
    <label className="toggle-line">
      <span>
        <b>{label}</b>
        <small>{description}</small>
      </span>
      <Checkbox
        aria-label={label}
        disabled={locked}
        checked={value}
        onCheckedChange={(v) => set(v === true)}
      />
    </label>
  )
}
function Storage() {
  const { school, masked, role, toast, setFilters, user } = useDashboard()
  const [space, usage] = useState<StorageEstimate>({})
  const [error, fail] = useState('')
  const [pending, confirm] = useState<{ revision: number; backup?: School }>()
  const [busy, block] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const enabled = role === 'Admin' && !masked
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then(usage)
      .catch(() => {})
  }, [school.revision])
  const size = (b = 0) => (b / 1048576).toFixed(2) + ' MB'
  async function load(f?: File) {
    if (!f || !enabled) return
    fail('')
    try {
      if (f.size > 20 * 1024 * 1024) throw Error('Choose a JSON backup under 20 MB.')
      const backup = decode(await f.text())
      confirm({ revision: school.revision, backup })
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Check the backup file.')
    }
  }
  async function replace() {
    if (!pending || busy) return
    block(true)
    try {
      await replaceRecords(pending.revision, pending.backup)
      for (const key of Object.keys(sessionStorage))
        if (/^lms:(draft|recent|filters):/.test(key)) write(key, null, true)
      setFilters(defaults)
      toast(pending.backup ? 'Backup restored' : 'Demo data reset')
      confirm(undefined)
      fail('')
    } catch (e) {
      confirm(undefined)
      fail(e instanceof Error ? e.message : 'Unable to replace local records.')
    } finally {
      block(false)
    }
  }
  return (
    <div className="settings-grid">
      <section className="sys-panel panel">
        <h2>
          <Icon icon={faDatabase} />
          Browser storage
        </h2>
        <strong>{space.usage == null ? 'Estimate unavailable' : size(space.usage) + ' used'}</strong>
        <div className="meter">
          <i style={{ width: Math.min(100, ((space.usage ?? 0) * 100) / (space.quota || 1)) + '%' }} />
        </div>
        <p>
          {space.quota ? 'Estimated site quota of ' + size(space.quota) + '. ' : ''}This browser stores
          records locally. Clearing site data removes the database.
        </p>
        <p>
          {school.students.length.toLocaleString('en-US')} accessible student records ·{' '}
          {school.items.length} catalog records
        </p>
      </section>
      {enabled && (
        <section className="sys-panel panel">
          <h2>Backup & recovery</h2>
          <p>
            JSON includes student contact details, academic histories, reminders, catalog records and
            accounts. Store the file privately. Activity, undo history and interface preferences are
            excluded.
          </p>
          <div className="row-actions">
            <Button
              variant="outline"
              onClick={() =>
                saveAs(
                  'LMS-backup-' + today() + '.json',
                  new Blob([snapshot(school)], { type: 'application/json' })
                )
              }
            >
              <Icon icon={faFileArrowDown} />
              Download backup
            </Button>
            <input
              hidden
              type="file"
              accept=".json"
              aria-label="Select backup"
              ref={input}
              onChange={(e) => {
                load(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <Button variant="outline" onClick={() => input.current?.click()}>
              <Icon icon={faFileArrowUp} />
              Restore backup
            </Button>
            <Button
              variant="outline"
              className="danger-text"
              onClick={() => confirm({ revision: school.revision })}
            >
              <Icon icon={faRotateLeft} />
              Reset demo data
            </Button>
          </div>
          {error && (
            <p role="alert" className="tone-red">
              {error}
            </p>
          )}
        </section>
      )}
      <Dialog
        open={!!pending}
        onOpenChange={(v) => {
          if (!v) confirm(undefined)
        }}
      >
        <DialogContent className="editor compact-editor">
          <DialogHeader>
            <DialogTitle>
              {pending?.backup
                ? 'Restore ' + pending.backup.students.length + ' student records?'
                : 'Reset demonstration data?'}
            </DialogTitle>
            <DialogDescription>
              This replaces all current students, catalog entries and accounts. Activity and undo history
              will be cleared. Download a backup first.{' '}
              {user.id !== 'Admin' && 'You may need to sign in again.'}
            </DialogDescription>
          </DialogHeader>
          <div className="form-actions">
            <Button variant="outline" onClick={() => confirm(undefined)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={busy} onClick={replace}>
              {pending?.backup ? 'Restore records' : 'Reset records'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
export default function Settings() {
  const { role, user, setPrivacy, masked, open, school } = useDashboard()
  const prefs = usePrefs()
  const [tab, set] = useState('Preferences')
  const { simplified, setSimple } = useSession()
  const [start, year] = useState(read('lms:year:' + user.id) ?? '2026')
  return (
    <>
      <div className="headline academic-title">
        <div>
          <h1>Settings</h1>
          <p>Personalize the workspace and manage this browser's data.</p>
        </div>
        <Button variant="outline" onClick={() => open('tour')}>
          <Icon icon={faPlay} />
          Guided tour
        </Button>
      </div>
      <Tabs items={['Preferences', 'Storage & backup', 'Activity history']} current={tab} change={set} />
      {tab === 'Activity history' ? (
        <History />
      ) : tab === 'Storage & backup' ? (
        <Storage />
      ) : (
        <div className="settings-grid">
          <section className="panel sys-panel">
            <h2>Display & privacy</h2>
            <Toggle
              label="Reduce animations"
              description="Minimize transitions and motion on this device."
              value={simplified}
              set={setSimple}
            />
            <Toggle
              label="Compact tables"
              description="Fit more rows in the desktop directory."
              value={prefs.dense}
              set={(v) => preference('dense', v)}
            />
            <Toggle
              label="Viewer Privacy Mask"
              description="Hide student details and pause editing in this session."
              value={masked}
              set={setPrivacy}
              locked={role === 'Viewer'}
            />
            <Toggle
              label="Reminder badges"
              description="Show overdue counts in the header and sidebar."
              value={prefs.reminders}
              set={(v) => preference('reminders', v)}
            />
          </section>
          <section className="panel sys-panel prefs-form">
            <h2>Regional & report preferences</h2>
            <Choice
              label="Starting academic year"
              value={start}
              options={yearsIn(school)}
              change={(v) => {
                year(v)
                write('lms:year:' + user.id, v)
              }}
            />
            <Choice
              label="Date format"
              value={prefs.date}
              options={['dd MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd']}
              change={(v) => preference('date', v)}
            />
            <Choice
              label="Partner export format"
              value={prefs.export}
              options={['Excel', 'CSV', 'PDF', 'Print']}
              change={(v) => preference('export', v)}
            />
            <p>
              Changes save automatically. The starting year applies at your next sign-in. Dates in forms
              and import templates use YYYY-MM-DD.
            </p>
          </section>
          <PrivacyPanel />
        </div>
      )}
    </>
  )
}
