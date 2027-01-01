import { create } from 'zustand'
import { read, write } from '@/lib/session'
export const usePrefs = create(() => ({
  dense: read('lms:dense') === 'yes',
  reminders: read('lms:reminders') !== 'no',
  date: read('lms:date') || 'dd MMM yyyy',
  export: read('lms:export') || 'Excel',
}))
export function preference<K extends keyof ReturnType<typeof usePrefs.getState>>(
  key: K,
  value: ReturnType<typeof usePrefs.getState>[K]
) {
  write('lms:' + key, typeof value === 'boolean' ? (value ? 'yes' : 'no') : value)
  usePrefs.setState({ [key]: value })
}
