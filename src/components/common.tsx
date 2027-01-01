import { useEffect, useState, type ReactNode } from 'react'
import { GraduationCap } from 'lucide-react'
import { useConditions } from '@/lib/readiness'
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from './ui/select'
import { Tooltip, TooltipTrigger, TooltipContent } from './ui/tooltip'
import { Skeleton } from './ui/skeleton'
import { Button } from './ui/button'

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <div className={'brand ' + (large ? 'brand-large' : '')}>
      <span className="brand-icon">
        <GraduationCap strokeWidth={1.9} />
      </span>
      <div>
        <strong>LMS</strong>
        <span>{large ? 'Graduate Tracking & Placement System' : 'Placement System'}</span>
      </div>
    </div>
  )
}
export function Hint({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  )
}
export function Choice({
  label,
  value,
  options,
  all,
  change,
}: {
  label: string
  value: string
  options: string[]
  all?: string
  change: (value: string) => void
}) {
  return (
    <div className="choice">
      <span>{label}</span>
      <Select value={value || 'any'} onValueChange={(v) => change(v === 'any' ? '' : v)}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {all && <SelectItem value="any">{all}</SelectItem>}
          {options.map((v) => (
            <SelectItem key={v} value={v}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
export function Busy({ dashboard = false }: { dashboard?: boolean }) {
  const { compact, slow, limited, offline } = useConditions()
  const [long, setLong] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLong(true), slow || limited ? 5000 : 9000)
    return () => clearTimeout(t)
  }, [slow, limited])
  return (
    <div role="status" className={'boot ' + (compact ? 'low-power' : '')}>
      <img src="./favicon.svg" width="48" height="48" alt="LMS" />
      <i />
      <span>
        {offline
          ? 'Opening local data'
          : slow
            ? 'Loading on a slow connection'
            : limited
              ? 'Loading essentials'
              : dashboard
                ? 'Preparing your dashboard'
                : 'Opening LMS'}
      </span>
      {long && (
        <div className="text-center text-sm">
          <p>This is taking longer than usual.</p>
          <Button className="mt-2" onClick={() => location.reload()}>
            Retry
          </Button>
        </div>
      )}
    </div>
  )
}
export function Placeholder({ chart = false }: { chart?: boolean }) {
  const { compact } = useConditions()
  return (
    <div
      className={chart ? 'chart-grid loading-cards' : 'screen-placeholder loading-cards'}
      aria-label={chart ? 'Loading charts' : 'Reading local records'}
      role="status"
    >
      {Array.from({ length: chart ? 4 : 9 }, (_, i) => (
        <Skeleton key={i} className={compact ? 'animate-none' : ''} />
      ))}
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
