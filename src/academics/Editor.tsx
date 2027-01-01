import { useEffect, useState, type FormEvent } from 'react'
import { addDays, addMonths, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Search,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useDashboard } from '@/lib/dashboard'
import { read, write } from '@/lib/session'
import { Trap, rejectAutomated, spamMessage } from '@/lib/submit'
import { commit } from '@/lib/db'
import { defaults } from '@/lib/records'
import { formalCNIC, phoneNumber, today, type Task, type Fields } from './model'
import { apply, Invalid, sameCNIC, validDate, validPhone } from './commands'
import { defineForm, type Field } from './forms'

type ControlProps = { f: Field; value: string; invalid: boolean; set: (v: string) => void }
function Calendar({ value, f, set, invalid }: ControlProps) {
  const [opened, toggle] = useState(false)
  const [month, go] = useState(new Date())
  const origin = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  function choose(v: string) {
    set(v)
    toggle(false)
  }
  return (
    <div className="date-field">
      <Input
        placeholder="YYYY-MM-DD"
        aria-invalid={invalid}
        aria-required={!!f.required}
        aria-describedby={invalid ? 'validation-' + f.key : undefined}
        id={f.key}
        maxLength={10}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <Popover
        open={opened}
        onOpenChange={(v) => {
          if (v) go(validDate(value) ? parseISO(value) : new Date())
          toggle(v)
        }}
      >
        <PopoverTrigger asChild>
          <button type="button" aria-label={'Open ' + f.label + ' calendar'}>
            <CalendarDays size={16} />
          </button>
        </PopoverTrigger>
        <PopoverContent className="academic-calendar" align="end">
          <div>
            <button type="button" aria-label="Previous month" onClick={() => go(addMonths(month, -1))}>
              <ChevronLeft size={17} />
            </button>
            <strong>{format(month, 'MMMM yyyy')}</strong>
            <button type="button" aria-label="Next month" onClick={() => go(addMonths(month, 1))}>
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="date-grid">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from({ length: 42 }, (_, i) => {
              const d = addDays(origin, i),
                key = format(d, 'yyyy-MM-dd')
              return (
                <button
                  type="button"
                  aria-pressed={value === key}
                  aria-label={format(d, 'dd MMMM yyyy')}
                  className={!isSameMonth(d, month) ? 'outside' : ''}
                  onClick={() => choose(key)}
                  key={key}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>
          <button type="button" className="link" onClick={() => choose(today())}>
            Today
          </button>
        </PopoverContent>
      </Popover>
    </div>
  )
}
function Picker({ value, f, set, invalid }: ControlProps) {
  const [open, toggle] = useState(false)
  const [query, search] = useState('')
  const [limit, more] = useState(40)
  const results = f.options!.filter((o) =>
    (o.label + ' ' + o.keywords).toLowerCase().includes(query.trim().toLowerCase())
  )
  function select(v: string) {
    set(v)
    toggle(false)
  }
  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        toggle(v)
        search('')
        more(40)
      }}
    >
      <PopoverTrigger asChild>
        <button
          aria-invalid={invalid}
          aria-required={!!f.required}
          aria-describedby={invalid ? 'validation-' + f.key : undefined}
          className="picker-trigger"
          role="combobox"
          aria-label={f.label}
          id={f.key}
          type="button"
          aria-expanded={open}
        >
          <span>
            {f.options?.find((o) => o.value === value)?.label ??
              (f.required ? 'Select ' + f.label.toLowerCase() : 'No batch selected')}
          </span>
          <ChevronDown size={16} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="record-picker" align="start">
        <div className="search-field">
          <Search size={16} />
          <Input
            autoFocus
            aria-label={f.hint}
            value={query}
            onChange={(e) => {
              search(e.target.value)
              more(40)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                document.querySelector<HTMLButtonElement>('.picker-scroll [role=option]')?.focus()
              } else if (e.key === 'Enter') {
                e.preventDefault()
                if (results.length) select(results[0].value)
              }
            }}
            placeholder={f.hint}
          />
        </div>
        <div
          className="picker-scroll"
          role="listbox"
          aria-label={f.label}
          onKeyDown={(event) => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
            const items = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=option]')
            )
            const index = items.findIndex((item) => item === document.activeElement)
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? items.length - 1
                  : index + (event.key === 'ArrowDown' ? 1 : -1)
            event.preventDefault()
            if (next < 0) document.querySelector<HTMLInputElement>('.record-picker input')?.focus()
            else items[next]?.focus()
          }}
        >
          {!f.required && (
            <button role="option" type="button" aria-selected={!value} onClick={() => select('')}>
              No batch selected
            </button>
          )}
          {results.slice(0, limit).map((o) => (
            <button
              type="button"
              key={o.value}
              role="option"
              aria-selected={value === o.value}
              onClick={() => select(o.value)}
            >
              {o.label}
              {o.value === value && <Check size={14} />}
            </button>
          ))}
          {!results.length && (
            <p>
              {f.options!.length
                ? 'No matching records.'
                : f.key === 'batchId'
                  ? 'No scheduled or running batches with active partners.'
                  : 'No eligible students. Register a student first.'}
            </p>
          )}
        </div>
        {results.length > limit && (
          <button className="link" type="button" onClick={() => more(limit + 40)}>
            Show more ({results.length - limit} remaining)
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
function Control(props: ControlProps) {
  const { value, f, set, invalid } = props
  if (f.type === 'checkbox')
    return (
      <label className="form-check">
        <Checkbox
          id={f.key}
          checked={value === 'yes'}
          onCheckedChange={(v) => set(v === true ? 'yes' : 'no')}
        />
        {f.label}
      </label>
    )
  if (f.type === 'picker') return <Picker {...props} />
  if (f.type === 'date') return <Calendar {...props} />
  if (f.type === 'select')
    return (
      <Select value={value || ''} onValueChange={(v) => set(v === '__none' ? '' : v)}>
        <SelectTrigger
          id={f.key}
          aria-label={f.label}
          aria-invalid={invalid}
          aria-required={!!f.required}
          aria-describedby={invalid ? 'validation-' + f.key : undefined}
        >
          <SelectValue placeholder="Select an option" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-64">
          {!f.required && <SelectItem value="__none">None</SelectItem>}
          {f.options!.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
          {!f.options?.length && (
            <SelectItem disabled value="__empty">
              No active records available
            </SelectItem>
          )}
        </SelectContent>
      </Select>
    )
  if (f.type === 'textarea')
    return (
      <textarea
        rows={3}
        id={f.key}
        maxLength={f.max}
        value={value}
        placeholder={f.hint}
        onChange={(e) => set(e.target.value)}
        aria-invalid={invalid}
        aria-required={!!f.required}
        aria-describedby={invalid ? 'validation-' + f.key : undefined}
      />
    )
  return (
    <Input
      value={value}
      type={f.type === 'number' ? 'text' : (f.type ?? 'text')}
      id={f.key}
      aria-invalid={invalid}
      aria-required={!!f.required}
      aria-describedby={invalid ? 'validation-' + f.key : undefined}
      maxLength={f.max ?? (f.type === 'number' ? 9 : 120)}
      placeholder={f.hint}
      autoComplete="off"
      inputMode={f.type === 'number' || f.key === 'cnic' ? 'numeric' : undefined}
      onBlur={() => {
        if (f.type === 'tel' && value && validPhone(value, false)) set(phoneNumber(value))
      }}
      onChange={(e) => {
        const raw = e.target.value
        set(
          f.key === 'cnic'
            ? formalCNIC(raw)
            : f.type === 'number'
              ? raw
              : f.key === 'code'
                ? raw.toUpperCase()
                : raw
        )
      }}
    />
  )
}
export default function Editor({
  task,
  close,
  saved,
}: {
  task: Task
  close: () => void
  saved: () => void
}) {
  const { school, filters, role, toast, setFilters, user } = useDashboard()
  const [snapshot] = useState(school)
  const [form] = useState(() => defineForm(task, snapshot, filters.year))
  const [initial] = useState<Fields>(() =>
    Object.fromEntries(form.fields.map((f) => [f.key, form.data?.[f.key] ?? f.initial ?? '']))
  )
  const draftKey = 'lms:draft:' + user.id + ':' + filters.year + ':' + JSON.stringify(task)
  const [draft, setDraft] = useState<Fields | undefined>(() => {
    try {
      const d = JSON.parse(read(draftKey, true) || 'null')
      return d && d.revision === snapshot.revision ? d.values : undefined
    } catch {
      return
    }
  })
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Fields>({})
  const [discard, ask] = useState(false)
  const [opened, toggle] = useState(true)
  const [saving, busy] = useState(false)
  const [committed, confirm] = useState<{ year?: string; message: string }>()
  // Keep the editor mounted until the live read catches up with this write.
  // The next action must take its snapshot from the new revision.
  useEffect(() => {
    if (!opened || !committed || school.revision <= snapshot.revision) return
    if (committed.year && committed.year !== filters.year)
      setFilters({ ...defaults, year: committed.year })
    saved()
    toast(committed.message)
    toggle(false)
  }, [opened, committed, school.revision, snapshot.revision, filters.year, setFilters, saved, toast])
  const dirty = Object.keys(values).some((k) => values[k] !== initial[k])
  useEffect(() => {
    if (!opened || saving) return
    if (dirty) write(draftKey, JSON.stringify({ values, revision: snapshot.revision }), true)
    else if (!draft) write(draftKey, null, true)
  }, [dirty, opened, values, draftKey, snapshot, saving, draft])
  function clearDraft() {
    write(draftKey, null, true)
    setDraft(undefined)
  }
  const duplicate = values.cnic?.length === 15 && sameCNIC(snapshot, values.cnic, task.id)
  useEffect(() => {
    if (!dirty || !opened) return
    const stop = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [dirty, opened])
  function dismiss() {
    if (saving) return
    if (discard) ask(false)
    else if (dirty) ask(true)
    else toggle(false)
  }
  function fail(messages: Fields) {
    setErrors(messages)
    requestAnimationFrame(() => document.getElementById(Object.keys(messages)[0])?.focus())
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || discard) return
    if (rejectAutomated(event.currentTarget as HTMLFormElement)) return fail({ form: spamMessage })
    const mistakes: Fields = {}
    for (const f of form.fields)
      if (f.required && !values[f.key].trim()) mistakes[f.key] = f.label + ' is required.'
    if (Object.keys(mistakes).length) {
      fail(mistakes)
      return
    }
    try {
      const change = apply(snapshot, task, values, role, user)
      busy(true)
      await commit(snapshot.revision, change, task.type)
      clearDraft()
      confirm(change)
    } catch (e) {
      const field = (e instanceof Invalid && e.field) || 'form'
      fail({
        [field]: e instanceof Error ? e.message : 'Unable to save the record. Check browser storage.',
      })
      busy(false)
    }
  }
  return (
    <Dialog
      open={opened}
      onOpenChange={(v) => {
        if (!v) dismiss()
      }}
    >
      <DialogContent
        className={'editor ' + (form.fields.length ? '' : 'compact-editor')}
        onCloseAutoFocus={close}
      >
        <DialogHeader>
          <DialogTitle>{discard ? 'Discard unsaved changes?' : form.title}</DialogTitle>
          <DialogDescription>
            {discard ? 'Closing now will remove the changes in this form.' : form.summary}
          </DialogDescription>
        </DialogHeader>
        {discard ? (
          <div className="form-actions">
            <Button autoFocus variant="outline" onClick={() => ask(false)}>
              Keep Editing
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                clearDraft()
                toggle(false)
              }}
            >
              Discard Changes
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate autoComplete="off">
            <div className="editor-body">
              <Trap />
              {draft && !dirty && (
                <div className="dup-warning">
                  A saved draft is available.
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      setValues(draft)
                      setDraft(undefined)
                    }}
                  >
                    Resume draft
                  </button>
                  <button type="button" className="link" onClick={clearDraft}>
                    Delete draft
                  </button>
                </div>
              )}
              {duplicate && (
                <div role="alert" className="dup-warning">
                  <AlertTriangle size={17} />
                  <span>
                    Duplicate check: CNIC {values.cnic} matches {duplicate.name} in{' '}
                    {duplicate.batch || duplicate.id}
                    {duplicate.archived ? ' (archived)' : ''}.
                  </span>
                </div>
              )}
              <div className="form-grid">
                {form.fields
                  .filter((f) => f.key !== 'assigned' || values.role === 'Instructor')
                  .map((f) => (
                    <div className={f.wide ? 'full-field' : ''} key={f.key}>
                      {f.type !== 'checkbox' && (
                        <label htmlFor={f.key}>
                          {f.label}
                          {f.required && <span aria-hidden="true"> *</span>}
                        </label>
                      )}
                      <Control
                        f={f}
                        value={values[f.key]}
                        invalid={!!errors[f.key]}
                        set={(value) => {
                          setValues((v) => {
                            const selected =
                              f.key === 'studentId'
                                ? snapshot.students.find((r) => r.id === value)
                                : undefined
                            return {
                              ...v,
                              [f.key]: value,
                              ...(selected && task.type === 'check'
                                ? { days: String(selected.days), method: selected.method || 'Call' }
                                : selected && task.type === 'placement'
                                  ? { location: selected.city }
                                  : {}),
                            }
                          })
                          setErrors((e) => ({ ...e, [f.key]: '', form: '' }))
                        }}
                      />
                      {errors[f.key] && (
                        <span className="error" role="alert" id={'validation-' + f.key}>
                          {errors[f.key]}
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            </div>
            {errors.form && (
              <div className="form-error" role="alert">
                {errors.form}
              </div>
            )}
            <div className="form-actions">
              <Button variant="outline" disabled={saving} type="button" onClick={dismiss}>
                Cancel
              </Button>
              <Button type="submit" variant={form.danger ? 'destructive' : 'default'} disabled={saving}>
                {saving ? 'Saving...' : form.button}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
