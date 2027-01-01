import { useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faShieldHalved,
  faChevronDown,
  faChartSimple,
  faCookieBite,
} from '@fortawesome/free-solid-svg-icons'
import { choose, useChoice, useSummary, clearCounters, type Choice } from '@/lib/privacy'
import { pages, type PageName } from '@/lib/pages'
import { useConditions } from '@/lib/readiness'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTitle,
} from './ui/dialog'

function Usage() {
  const counts = useSummary()
  const list = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const [opened, show] = useState(false)
  const { compact } = useConditions()
  const total = list.reduce((n, [, v]) => n + v, 0)
  return (
    <div className="usage">
      <button
        className="usage-toggle"
        type="button"
        aria-expanded={opened}
        onClick={() => show(!opened)}
      >
        <Icon icon={faChartSimple} /> Page views on this browser{' '}
        <strong>{total.toLocaleString('en-US')}</strong>
        <Icon icon={faChevronDown} />
      </button>
      <AnimatePresence initial={false}>
        {opened && (
          <m.div
            className="usage-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: compact ? 0 : 0.19 }}
          >
            {!total && <p>No page views recorded yet.</p>}
            {list.map(([key, n]) => (
              <div className="usage-stat" key={key}>
                <span>{pages[key as PageName]}</span>
                <b>{n.toLocaleString('en-US')}</b>
                <i aria-hidden="true" style={{ width: (100 * n) / list[0][1] + '%' }} />
              </div>
            ))}
            {!!total && (
              <button type="button" className="link" onClick={clearCounters}>
                Clear view counts
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
export function PrivacyOptions({ settings = false }: { settings?: boolean }) {
  const preference = useChoice()
  const [opened, show] = useState(false)
  const [optional, enable] = useState(false)
  const [error, fail] = useState(false)
  function save(value: Choice) {
    if (choose(value)) show(false)
    else fail(true)
  }
  return (
    <Dialog
      open={opened}
      onOpenChange={(next) => {
        if (next) {
          enable(preference === 'analytics')
          fail(false)
        }
        show(next)
      }}
    >
      <DialogTrigger asChild>
        <button className="link privacy-trigger" type="button">
          {settings || preference ? (
            <>
              <Icon icon={faCookieBite} /> Cookie preferences
            </>
          ) : (
            'Customize'
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="privacy-dialog">
        <DialogHeader>
          <DialogTitle>Cookie preferences</DialogTitle>
          <DialogDescription>
            Choose what this browser remembers. We use local storage and IndexedDB. No tracking cookies
            or third-party analytics are used.
          </DialogDescription>
        </DialogHeader>
        <div className="storage-option">
          <div>
            <b>Essential storage</b>
            <p>Holds your demo records, sign-in choice, saved views and preferences.</p>
          </div>
          <span>Always on</span>
        </div>
        <label className="storage-option">
          <span>
            <b>Local analytics</b>
            <small>
              Count page views on this device. Names, student IDs, searches and form entries are
              excluded. Turning this off erases the counts.
            </small>
          </span>
          <Checkbox
            aria-label="Local analytics"
            checked={optional}
            onCheckedChange={(v) => enable(v === true)}
          />
        </label>
        {preference === 'analytics' && <Usage />}
        {error && (
          <p className="error" role="alert">
            Allow site storage to save your choice.
          </p>
        )}
        <div className="privacy-buttons">
          <Button type="button" variant="outline" onClick={() => save('essential')}>
            Essential only
          </Button>
          <Button type="button" onClick={() => save(optional ? 'analytics' : 'essential')}>
            Save preferences
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
export function Consent({ workspace = false }: { workspace?: boolean }) {
  const preference = useChoice()
  const [failure, fail] = useState(false)
  function save(value: Choice) {
    fail(!choose(value))
  }
  return preference ? (
    workspace ? null : (
      <PrivacyOptions />
    )
  ) : (
    <section aria-label="Cookie consent" className={'consent' + (workspace ? ' in-workspace' : '')}>
      <div className="consent-note">
        <Icon icon={faShieldHalved} />
        <div>
          <h2>Cookies &amp; storage</h2>
          <p>
            Records stay in this browser. Allow optional page counts to see which tools you use most.
          </p>
        </div>
      </div>
      <div className="privacy-buttons">
        <PrivacyOptions />
        <Button variant="outline" type="button" onClick={() => save('essential')}>
          Essential only
        </Button>
        <Button variant="outline" type="button" onClick={() => save('analytics')}>
          Allow analytics
        </Button>
      </div>
      {failure && (
        <span className="error" role="alert">
          Allow site storage to save your choice.
        </span>
      )}
    </section>
  )
}
export function PrivacyPanel() {
  const choice = useChoice()
  return (
    <section className="panel sys-panel privacy-panel">
      <h2>
        <Icon icon={faShieldHalved} /> Cookies &amp; storage
      </h2>
      <p>
        Local analytics{' '}
        {choice === 'analytics'
          ? 'is on. You can inspect the counts below.'
          : 'is off. Only essential browser storage is in use.'}
      </p>
      <PrivacyOptions settings />
      {choice === 'analytics' && <Usage />}
    </section>
  )
}
