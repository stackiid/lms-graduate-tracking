import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { useSession } from './session'
type Connection = EventTarget & {
  saveData?: boolean
  effectiveType?: string
  downlink?: number
  rtt?: number
}
const device = navigator as Navigator & { deviceMemory?: number; connection?: Connection }
export function conditions() {
  const link = device.connection
  const slow = !!(
    link?.saveData ||
    ['slow-2g', '2g', '3g'].includes(link?.effectiveType ?? '') ||
    (link?.downlink ?? 10) < 1.5 ||
    (link?.rtt ?? 0) > 600
  )
  const limited = (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 8) <= 2
  return { slow, limited, offline: !navigator.onLine }
}
export function useConditions() {
  const [state, set] = useState(conditions)
  const reduce = useReducedMotion()
  const simple = useSession((s) => s.simplified)
  useEffect(() => {
    const refresh = () => set(conditions())
    device.connection?.addEventListener('change', refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      device.connection?.removeEventListener('change', refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])
  return { ...state, compact: !!(state.limited || state.slow || simple || reduce) }
}
