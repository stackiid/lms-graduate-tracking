import { useState } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faBookmark, faTableColumns, faTrash } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { useDashboard } from '@/lib/dashboard'
import { read, write } from '@/lib/session'
function stored<T>(key: string, fallback: T) {
  try {
    return (JSON.parse(read(key) ?? 'null') as T) ?? fallback
  } catch {
    return fallback
  }
}
export function useColumns(unit: string) {
  const { user } = useDashboard()
  const key = 'lms:columns:' + user.id + ':' + unit
  const [hidden, hide] = useState<string[]>(() => stored(key, []))
  function render(labels: string[]) {
    return !labels.length ? null : (
      <Popover>
        <PopoverTrigger asChild>
          <Button size="sm" variant="outline">
            <Icon icon={faTableColumns} />
            Columns
          </Button>
        </PopoverTrigger>
        <PopoverContent className="saved-menu" align="end">
          <b>Visible columns</b>
          {labels.map((label) => (
            <label key={label}>
              <Checkbox
                checked={!hidden.includes(label)}
                onCheckedChange={(v) => {
                  const next = v === true ? hidden.filter((h) => h !== label) : [...hidden, label]
                  write(key, JSON.stringify(next))
                  hide(next)
                }}
              />
              {label}
            </label>
          ))}
          <button
            className="link"
            onClick={() => {
              write(key, null)
              hide([])
            }}
          >
            Show all
          </button>
        </PopoverContent>
      </Popover>
    )
  }
  return { hidden, render }
}
export function SavedViews<T extends Record<string, string>>({
  data,
  load,
}: {
  data: T
  load: (f: T) => void
}) {
  const { user, masked, toast } = useDashboard()
  const key = 'lms:views:' + user.id + ':' + (masked ? 'private' : 'full')
  const [views, save] = useState<{ name: string; data: T }[]>(() => stored(key, []))
  const [title, set] = useState('')
  const [open, toggle] = useState(false)
  const name = title.trim()
  function store(updated: typeof views) {
    save(updated)
    write(key, JSON.stringify(updated))
  }
  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Icon icon={faBookmark} />
          Saved filters
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="saved-menu">
        <b>Saved filters</b>
        {views.map((v, i) => (
          <div key={v.name} className="spread">
            <button
              className="link"
              onClick={() => {
                load(v.data)
                toggle(false)
              }}
            >
              {v.name}
            </button>
            <Button
              aria-label={'Remove ' + v.name}
              variant="ghost"
              size="icon"
              onClick={() => store(views.filter((_, j) => j !== i))}
            >
              <Icon icon={faTrash} />
            </Button>
          </div>
        ))}
        <Input
          aria-label="Filter name"
          placeholder="Name this selection"
          value={title}
          maxLength={35}
          onChange={(e) => set(e.target.value)}
        />
        <small>Includes the six filters. Search text stays private.</small>
        <Button
          disabled={!name || views.some((v) => v.name === name)}
          onClick={() => {
            store([...views, { name, data: { ...data, query: '' } }])
            set('')
            toast('Filters saved')
            toggle(false)
          }}
        >
          Save filters
        </Button>
      </PopoverContent>
    </Popover>
  )
}
