import { useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
} from 'recharts'
import { m } from 'motion/react'
import { outcomes } from '@/lib/records'
import { number, pct } from '@/lib/utils'
import { monthly, performance } from '@/lib/report'
import { useDashboard } from '@/lib/dashboard'
import { Empty, Hint } from '@/components/common'

function Organizations() {
  const { stats, filters, setFilters, compact, school } = useDashboard()
  const orgs = school.items.filter((i) => i.kind === 'organizations').map((i) => i.name)
  return (
    <section className="panel graph">
      <div className="graph-head">
        <div>
          <h2>Organization Placement Performance</h2>
          <p>Graduates vs placed graduates across partner programs</p>
        </div>
        <div className="keys">
          <span>
            <i />
            Graduated
          </span>
          <span>
            <i />
            Placed
          </span>
        </div>
      </div>
      <div className="bars">
        {orgs.map((org) => {
          const [g, p] = performance(stats, org)
          return (
            <Hint
              key={org}
              label={filters.org === org ? 'Remove organization filter' : 'Filter by ' + org}
            >
              <button
                onClick={() =>
                  setFilters({ ...filters, org: filters.org === org ? '' : org, batch: '' })
                }
                className="org-bar"
                aria-pressed={filters.org === org}
                disabled={!g && filters.org !== org}
              >
                <span>
                  {org}
                  <span>
                    {pct(p, g)} ({p} / {g})
                  </span>
                </span>
                <span className="track">
                  <m.span
                    initial={compact ? false : { width: 0 }}
                    animate={{ width: pct(p, g) }}
                    transition={{ duration: compact ? 0 : 0.54, ease: 'easeOut' }}
                  />
                </span>
              </button>
            </Hint>
          )
        })}
      </div>
    </section>
  )
}
function Ring({ status = false }: { status?: boolean }) {
  const { rows, stats, compact, school } = useDashboard()
  const courses = school.items.filter((i) => i.kind === 'courses').map((i) => i.name)
  const [active, highlight] = useState<number>()
  const [pinned, pin] = useState<number>()
  const focus = active ?? pinned
  const base = status ? stats.grads : rows
  const palette = status
    ? ['#0b9d54', '#1655dc', '#174765', '#d97706', '#008da8', '#df343d']
    : ['#1d4ed8', '#00966b', '#174765', '#0793ac', '#d77904', '#42994a']
  const data = (status ? outcomes : courses).map((name, i) => ({
    name,
    fill: palette[i % palette.length],
    value: base.filter((r) => (status ? r.outcome : r.course) === name).length,
  }))
  const total = base.length
  const hover = focus === undefined ? undefined : data[focus]
  return (
    <section className="panel graph ring-panel">
      <div>
        <h2>{status ? 'Placement Status' : 'Students by Course'}</h2>
        <p>
          {status
            ? 'Outcome breakdown of ' + number(total) + ' graduates'
            : 'Distribution of ' + number(total) + ' enrolled students'}
        </p>
      </div>
      {!total ? (
        <Empty>No matching {status ? 'graduates' : 'students'}.</Empty>
      ) : (
        <div className="ring-body">
          <div className="donut-plot" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} debounce={30}>
              <PieChart accessibilityLayer={false} margin={{ top: 0, left: 0, right: 0, bottom: 0 }}>
                <Pie
                  rootTabIndex={-1}
                  data={data.map((d, i) => ({ ...d, opacity: focus == null || focus === i ? 1 : 0.38 }))}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  innerRadius="73%"
                  outerRadius="99%"
                  isAnimationActive={!compact}
                  animationDuration={610}
                  animationBegin={0}
                  onMouseEnter={(_, i) => highlight(i)}
                  onMouseLeave={() => highlight(undefined)}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="ring-center">
              <b>{number(hover?.value ?? total)}</b>
              <span>{hover ? pct(hover.value, total) : status ? 'Graduates' : 'Total'}</span>
            </div>
          </div>
          <div className="key-list">
            {data.map((d, i) => (
              <button
                key={d.name}
                onFocus={() => highlight(i)}
                onBlur={() => highlight(undefined)}
                onMouseEnter={() => highlight(i)}
                onMouseLeave={() => highlight(undefined)}
                onClick={() => {
                  pin(pinned === i ? undefined : i)
                  highlight(undefined)
                }}
                aria-pressed={i === pinned}
              >
                <i style={{ backgroundColor: d.fill }} />
                {d.name}
                <span>
                  {number(d.value)} ({Math.round((100 * d.value) / total)}%)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
function Trend() {
  const { filters, stats, compact } = useDashboard()
  const [hide, setHide] = useState('')
  const data = monthly(stats)
  return (
    <section className="panel graph trend">
      <div className="graph-head">
        <div>
          <h2>Graduates &amp; Placements Trend</h2>
          <p>Cumulative graduations vs placements ({filters.year})</p>
        </div>
        <div className="keys">
          {['Graduates', 'Placements'].map((k) => (
            <button key={k} onClick={() => setHide(hide === k ? '' : k)} aria-pressed={hide !== k}>
              <i />
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="trend-plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} debounce={30}>
          <LineChart
            data={data}
            margin={{ left: 14, right: 14, top: 10, bottom: 0 }}
            aria-label="Cumulative graduate and placement totals by month"
          >
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#dce4ee" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: '#d3dce8' }}
              tickMargin={10}
              minTickGap={22}
              tick={{ fontSize: 11, fill: '#536680' }}
            />
            <Tooltip
              isAnimationActive={!compact}
              contentStyle={{ borderRadius: 10, border: '1px solid #dce4ee', fontSize: 12 }}
            />
            {['Graduates', 'Placements'].map((k, i) => (
              <Line
                key={k}
                hide={hide === k}
                type="linear"
                dataKey={k}
                dot={false}
                strokeWidth={2.5}
                stroke={i ? '#008759' : '#1d4ed8'}
                isAnimationActive={!compact}
                animationDuration={720}
                animationBegin={30}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="sr-only">
        {data.map((d) => (
          <p key={d.month}>
            {d.month}: {d.Graduates} graduates, {d.Placements} placements
          </p>
        ))}
      </div>
    </section>
  )
}
export default function Charts() {
  return (
    <div className="chart-grid">
      <Organizations />
      <Ring />
      <Trend />
      <Ring status />
    </div>
  )
}
