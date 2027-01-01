import { type ReactNode, useState } from 'react'
import { m, AnimatePresence } from 'motion/react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faDownload, faSliders } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/lib/dashboard'
import { encode } from '@/lib/report'
export type Card = [string, string | number, string?, string?]
export function Tiles({
  cards,
  pick,
  chosen,
}: {
  cards: Card[]
  pick?: (v: string) => void
  chosen?: string
}) {
  const { compact } = useDashboard()
  return (
    <section className={'tiles ' + (cards.length === 5 ? 'five' : '')} aria-label="Summary">
      {cards.map(([label, value, sub, tone], i) => {
        const body = (
          <>
            <span className={tone ? 'tone-' + tone : ''}>{label}</span>
            <strong>{value}</strong>
            {sub && <small>{sub}</small>}
          </>
        )
        return (
          <m.div
            key={label}
            className="panel outcome-stat"
            initial={compact ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: compact ? 0 : i * 0.034 }}
          >
            {pick ? (
              <button
                aria-pressed={chosen === label}
                onClick={() => pick(chosen === label ? '' : label)}
              >
                {body}
              </button>
            ) : (
              <div>{body}</div>
            )}
          </m.div>
        )
      })}
    </section>
  )
}
export function Tabs({
  items,
  current,
  change,
}: {
  items: string[]
  current: string
  change: (v: string) => void
}) {
  return (
    <div className="switcher">
      {items.map((item) => (
        <button key={item} aria-pressed={item === current} onClick={() => change(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export type Matrix = (string | number)[][]
export function saveAs(name: string, content: Blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
export function csv(name: string, rows: Matrix) {
  saveAs(
    name + '.csv',
    new Blob(['\uFEFF' + rows.map((r) => r.map(encode).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    })
  )
}
export function Tools({
  children,
  active,
  download,
  count,
}: {
  children: ReactNode
  active: boolean
  download: () => void
  count: number
}) {
  const { compact } = useDashboard()
  const [show, toggle] = useState(false)
  return (
    <>
      <div className="row-actions">
        <Button variant="outline" aria-pressed={show} onClick={() => toggle(!show)}>
          <Icon icon={faSliders} />
          {show ? 'Hide filters' : active ? 'Filters applied' : 'Filters'}
        </Button>
        <Button variant="outline" disabled={!count} onClick={download}>
          <Icon icon={faDownload} />
          Export CSV
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {show && (
          <m.div
            className="filter-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: compact ? 0 : 0.22, ease: [0.22, 0.72, 0.24, 1] }}
          >
            <div className="ops-filters panel">{children}</div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
