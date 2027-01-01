import { useSyncExternalStore } from 'react'
import { read, write } from './session'
import { pages, type PageName } from './pages'

const consentKey = 'lms:consent:v1'
const statsKey = 'lms:page-counts:v1'
const change = 'lms:privacy-changed'
export type Choice = 'essential' | 'analytics'

function subscribe(refresh: () => void) {
  function onStorage(e: StorageEvent) {
    if (!e.key || e.key === consentKey || e.key === statsKey) refresh()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(change, refresh)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(change, refresh)
  }
}
function getChoice() {
  const saved = read(consentKey)
  return saved === 'analytics' || saved === 'essential' ? saved : null
}
function summary() {
  return getChoice() === 'analytics' ? read(statsKey) : null
}
export function useChoice() {
  return useSyncExternalStore(subscribe, getChoice)
}
export function useSummary() {
  return parseCounters(useSyncExternalStore(subscribe, summary))
}
export function parseCounters(raw: string | null) {
  const safe: Partial<Record<PageName, number>> = {}
  if (!raw) return safe
  try {
    const obj = JSON.parse(raw)
    for (const key of Object.keys(pages) as PageName[]) {
      const n = obj?.[key]
      if (Number.isSafeInteger(n) && n > 0) safe[key] = n
    }
  } catch {
    /* corrupt counts can be discarded */
  }
  return safe
}
export function clearCounters() {
  write(statsKey, null)
  window.dispatchEvent(new Event(change))
}
export function choose(value: Choice) {
  write(consentKey, value)
  if (value === 'essential') clearCounters()
  else window.dispatchEvent(new Event(change))
  return value === getChoice()
}
// Only static page keys, never a URL, query, ID, name, timestamp or form value.
export function countView(page: PageName) {
  if (getChoice() !== 'analytics' || !Object.hasOwn(pages, page)) return
  const totals = parseCounters(summary())
  totals[page] = (totals[page] ?? 0) + 1
  write(statsKey, JSON.stringify(totals))
  window.dispatchEvent(new Event(change))
}
