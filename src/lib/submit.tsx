import { read, write } from './session'

export function Trap() {
  return (
    <div className="safety-field" aria-hidden="true">
      <label>
        Leave this field empty
        <input type="text" tabIndex={-1} autoComplete="off" name="website" />
      </label>
    </div>
  )
}
export function rejectAutomated(form: HTMLFormElement) {
  const field = form.elements.namedItem('website')
  return field instanceof HTMLInputElement && field.value !== ''
}
export const spamMessage = 'Submission blocked. Clear the form and try again.'
type Action = 'sign-in' | 'record'
function recent(action: Action, now: number) {
  try {
    const times = JSON.parse(read('lms:attempts:' + action, true) || '[]')
    if (Array.isArray(times))
      return times.filter((t): t is number => Number.isFinite(t) && t <= now && now - t < 30000)
  } catch {
    /* Ignore malformed session data */
  }
  return [] as number[]
}
export function throttle(action: Action, now = Date.now()) {
  const times = recent(action, now)
  if (times.length >= (action === 'sign-in' ? 5 : 20)) {
    const seconds = Math.ceil((times[0] + 30000 - now) / 1000)
    throw Error('Please wait ' + seconds + ' seconds before trying again.')
  }
  write('lms:attempts:' + action, JSON.stringify([...times, now]), true)
}
export function clearLoginLimit() {
  write('lms:attempts:sign-in', null, true)
}
