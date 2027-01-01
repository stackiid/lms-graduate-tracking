import { useState } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/lib/dashboard'
import { Badge } from '@/features/Dashboard'
import { roles, accounts } from '@/lib/session'
import { prettyDate, byId } from '@/academics/model'
import { Listing, Filter, SearchBox, useEditor } from '@/academics/shared'
import { Tabs } from '@/outcomes/widgets'
import { History } from './History'
export default function Users() {
  const { school, user } = useDashboard()
  const edit = useEditor()
  const [tab, set] = useState('Accounts')
  const [q, find] = useState('')
  const [role, choose] = useState('')
  const [status, filter] = useState('')
  const users = (school.users ?? []).filter(
    (u) =>
      (!role || u.role === role) &&
      (!status || (status === 'Active') === u.active) &&
      (u.name + ' ' + u.email).toLowerCase().includes(q.trim().toLowerCase())
  )
  return (
    <>
      <div className="headline academic-title">
        <div>
          <h1>Users & Permissions</h1>
          <p>Manage local demo accounts, instructor access, and activity.</p>
        </div>
        <Button onClick={() => edit({ type: 'user' })}>
          <Icon icon={faUserPlus} />
          Add User
        </Button>
      </div>
      <Tabs items={['Accounts', 'Role permissions', 'Activity history']} current={tab} change={set} />
      {tab === 'Accounts' ? (
        <>
          <div className="panel ops-filters">
            <SearchBox value={q} set={find} placeholder="Name or work email" />
            <Filter label="Role" all="All roles" options={roles} value={role} change={choose} />
            <Filter
              label="Status"
              all="All statuses"
              value={status}
              options={['Active', 'Inactive']}
              change={filter}
            />
          </div>
          <Listing
            unit="accounts"
            empty="No matching accounts."
            reset={q + role + status}
            rows={users}
            columns={[
              {
                label: 'User',
                className: 'lead-cell',
                sort: (u) => u.name,
                render: (u) => (
                  <div>
                    <b>
                      {u.name}
                      {user.id === u.id ? ' (you)' : ''}
                    </b>
                    <small>{u.email}</small>
                  </div>
                ),
              },
              {
                label: 'Role',
                sort: (u) => u.role,
                render: (u) => (
                  <div>
                    <Badge label={u.role} />
                    {u.assigned && <small>{byId(school, u.assigned)?.name}</small>}
                  </div>
                ),
              },
              {
                label: 'Last sign-in',
                sort: (u) => u.last ?? '',
                render: (u) => (u.last ? prettyDate(u.last) : 'Never'),
              },
              {
                label: 'Status',
                sort: (u) => Number(u.active),
                render: (u) => <Badge label={u.active ? 'Active' : 'Inactive'} />,
              },
              {
                label: 'Actions',
                className: 'action-cell',
                render: (u) => (
                  <Button variant="outline" size="sm" onClick={() => edit({ type: 'user', id: u.id })}>
                    Edit
                  </Button>
                ),
              },
            ]}
          />
          <p className="ops-note">
            Use the account email and public demo password <b>Placement26!</b> on this browser.
            Deactivate accounts in Edit. Built-in roles are fixed. The main administrator stays active.
          </p>
        </>
      ) : tab === 'Activity history' ? (
        <History />
      ) : (
        <div className="settings-grid">
          {roles.map((r) => (
            <section className="sys-panel panel" key={r}>
              <h2>{r}</h2>
              <p>{accounts[r].access}.</p>
              <p>
                {
                  {
                    Admin:
                      'Manage accounts, restore backups, reset the demo, import data and reverse changes.',
                    Coordinator:
                      'Manage records, verify outcomes, import spreadsheets and reverse your own supported actions.',
                    Instructor:
                      'Read assigned students and reports. Update attendance and scores only in linked batches.',
                    Viewer:
                      'Review masked records and export aggregate data. No contact, salary or editing access.',
                  }[r]
                }
              </p>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
