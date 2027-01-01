import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useDashboard } from '@/lib/dashboard'
import { db, undoEvent, type Activity } from '@/lib/db'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogHeader,
} from '@/components/ui/dialog'
import { Listing } from '@/academics/shared'
import { Badge } from '@/features/Dashboard'
import { prettyDate } from '@/academics/model'

export function History({ imports = false }: { imports?: boolean }) {
  const { user, school, toast, canLog, masked } = useDashboard()
  const rows = useLiveQuery(
    () =>
      db.activity
        .orderBy('time')
        .reverse()
        .filter((a) => (user.role === 'Admin' || a.uid === user.id) && (!imports || a.kind === 'Import'))
        .toArray(),
    [user, imports]
  )
  const [pending, set] = useState<Activity>()
  const [error, fail] = useState('')
  const [saving, busy] = useState(false)
  if (masked) return <p className="ops-note">Turn off privacy masking to view the activity log.</p>
  async function undo() {
    if (!pending || saving) return
    busy(true)
    try {
      await undoEvent(school.revision, pending.id)
      toast('Changes reversed')
      set(undefined)
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Unable to undo this action.')
    } finally {
      busy(false)
    }
  }
  return (
    <>
      <Listing
        unit={imports ? 'imports' : 'activities'}
        reset={String(imports)}
        rows={rows ?? []}
        empty={imports ? 'No imports yet.' : 'No saved activity.'}
        columns={[
          {
            label: 'Date',
            className: 'lead-cell',
            render: (a) => (
              <div>
                {prettyDate(a.time)}
                <small>{new Date(a.time).toLocaleTimeString('en-GB')}</small>
              </div>
            ),
            sort: (a) => a.time,
          },
          { label: 'Staff', render: (a) => a.actor, sort: (a) => a.actor },
          { label: 'Activity', render: (a) => a.message },
          { label: 'Records', render: (a) => a.count },
          { label: 'Status', render: (a) => <Badge label={a.reversed ? 'Reversed' : 'Applied'} /> },
          {
            label: 'Actions',
            className: 'action-cell',
            render: (a) =>
              a.undo && canLog ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    set(a)
                    fail('')
                  }}
                >
                  {a.kind === 'Import' ? 'Roll back' : 'Undo'}
                </Button>
              ) : (
                '-'
              ),
          },
        ]}
      />
      <Dialog
        open={!!pending}
        onOpenChange={(v) => {
          if (!v) set(undefined)
        }}
      >
        <DialogContent className="editor compact-editor">
          <DialogHeader>
            <DialogTitle>Reverse changes?</DialogTitle>
            <DialogDescription>
              {pending?.message}. This will restore the previous state of {pending?.count} records. Later
              edits to those records block this action.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button variant="outline" onClick={() => set(undefined)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={saving} onClick={undo}>
              Confirm reversal
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
