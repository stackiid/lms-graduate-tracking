import { useEffect } from 'react'
import { read, write } from '@/lib/session'
import { ArrowLeft, Archive, Pencil, Phone, Plus, Printer, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/features/Dashboard'
import { useDashboard } from '@/lib/dashboard'
import { displayName } from '@/lib/records'
import { initials, number } from '@/lib/utils'
import { byId, prettyDate, type Learner } from './model'
import { AcademicActions } from './Enrollments'
import { useEditor } from './shared'
export default function Profile({ r }: { r: Learner }) {
  const { masked, school, open, canLog, user } = useDashboard()
  const edit = useEditor()
  const id = r.id
  useEffect(() => {
    const key = 'lms:recent:' + user.id
    const ids = (read(key, true) || '').split(',').filter((v) => v && v !== r.id)
    write(key, [r.id, ...ids].slice(0, 6).join(','), true)
  }, [r.id, user.id])
  const editable = canLog && !r.archived
  const canTrack = editable && r.status === 'Graduated'
  const label = displayName(r, masked)
  return (
    <div className="profile-screen">
      <div className="profile-tools">
        <Button variant="outline" onClick={() => open('students')}>
          <ArrowLeft />
          Students
        </Button>
        <strong>{label}</strong>
        <div className="row-actions">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            Print
          </Button>
          {editable && (
            <>
              <Button variant="outline" onClick={() => edit({ type: 'student', id })}>
                <Pencil />
                Edit Profile
              </Button>
              <Button variant="outline" onClick={() => edit({ type: 'availability', id })}>
                Mark {r.unavailable ? 'Available' : 'Unavailable'}
              </Button>
            </>
          )}
          {canLog && (
            <Button
              variant="outline"
              onClick={() => edit({ type: r.archived ? 'restore' : 'archive', id })}
            >
              {r.archived ? <RotateCcw /> : <Archive />}
              {r.archived ? 'Restore' : 'Archive'}
            </Button>
          )}
        </div>
      </div>
      <section className="panel student-hero">
        <div className="hero-id">
          <span className="monogram green">{masked ? 'ST' : initials(label)}</span>
          <div>
            <div className="badge-row">
              <h1>{label}</h1>
              <Badge label={r.archived ? 'Archived' : r.status} />
              {r.unavailable && <Badge label="Unavailable" />}
            </div>
            <div className="badge-row">
              {r.job ? (
                <span className={'badge ' + (r.job.verified ? 'green' : 'amber')}>
                  Placed · {r.job.verified ? 'Verified' : 'Unverified'}
                </span>
              ) : (
                <Badge label={r.outcome ?? 'Not checked'} />
              )}
            </div>
            <p>
              {masked ? 'Identity masked' : r.id + ' · CNIC ' + r.cnic} · {r.city}
            </p>
          </div>
        </div>
        {canTrack && (
          <div className="profile-controls">
            <Button
              variant="outline"
              disabled={r.unavailable}
              onClick={() => edit({ type: 'check', id })}
            >
              <Phone />
              Log Follow-up
            </Button>
            <Button onClick={() => edit({ type: 'placement', id })}>
              <Plus />
              Add Placement
            </Button>
          </div>
        )}
      </section>
      <div className="student-columns">
        <div>
          <section className="panel profile-card">
            <h2>Personal &amp; Contact Information</h2>
            <dl className="contact-grid">
              {[
                [
                  'Phone / WhatsApp',
                  masked
                    ? 'Masked'
                    : r.phone +
                      (r.contact.whatsapp && r.contact.whatsapp !== r.phone
                        ? ' / ' + r.contact.whatsapp
                        : ''),
                ],
                ['Email', masked ? 'Masked' : r.contact.email || 'Not provided'],
                ['Education', r.contact.education || 'Not recorded'],
                ['Registration Date', prettyDate(r.contact.registered)],
                ...(!masked && r.contact.guardian
                  ? [['Father / Guardian Name', r.contact.guardian]]
                  : []),
                ...(!masked && r.contact.notes ? [['Notes', r.contact.notes]] : []),
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="panel profile-card">
            <h2>Enrollment History</h2>
            {!r.enrollments.length && <p>This student is registered and awaiting batch assignment.</p>}
            {r.enrollments
              .slice()
              .reverse()
              .map((e) => {
                const b = byId(school, e.batchId)!
                return (
                  <article className="history-card" key={e.batchId}>
                    <div className="spread">
                      <h3>{byId(school, b.courses)?.title}</h3>
                      <Badge label={e.state} />
                    </div>
                    <p>
                      {byId(school, b.organizations)?.name} · Batch {b.code} · Instructor:{' '}
                      {byId(school, b.instructors)?.name}
                    </p>
                    <p>
                      {prettyDate(e.date)}
                      {e.ended && ' to ' + prettyDate(e.ended)}
                    </p>
                    <dl className="grade-strip">
                      <div>
                        <dt>Attendance</dt>
                        <dd>{e.attendance}%</dd>
                      </div>
                      <div>
                        <dt>Final Score</dt>
                        <dd>{e.score != null ? e.score + ' / 100' : 'Pending'}</dd>
                      </div>
                      <div>
                        <dt>Certificate</dt>
                        <dd>{e.certificate ? (masked ? 'Issued' : e.certificate) : 'Not issued'}</dd>
                      </div>
                    </dl>
                    {e.reason && !masked && <p className="history-reason">{e.reason}</p>}
                  </article>
                )
              })}
            <div className="row-actions">
              <AcademicActions student={r} />
            </div>
          </section>
        </div>
        <div>
          <section className="panel profile-card">
            <h2>Placement History</h2>
            {!r.work.length && (
              <p>
                {r.status === 'Graduated'
                  ? 'No placement has been recorded.'
                  : 'Placement tracking starts after graduation.'}
              </p>
            )}
            {r.work.map((j, i) => (
              <article className="history-card" key={i}>
                <div className="spread">
                  <h3>{j.title}</h3>
                  <Badge label={j.verified ? 'Verified' : 'Unverified'} />
                </div>
                <p>
                  {masked ? 'Private employer' : j.company} ({j.mode})
                </p>
                <p>
                  {j.type} · {j.location} · {prettyDate(j.date)}
                </p>
                <p className="compensation">
                  {!masked && 'Salary: PKR ' + number(j.salary) + ' · '}
                  {j.relevance} · Source: {j.source}
                </p>
                {j.ended && (
                  <p className="history-reason">
                    Ended {prettyDate(j.ended)}
                    {!masked && ' · ' + j.reason}
                  </p>
                )}
                {canTrack && (
                  <div className="row-actions mt-3">
                    <Button
                      variant="outline"
                      onClick={() => edit({ type: 'placement', id, workKey: j.key })}
                    >
                      Edit placement
                    </Button>
                    {!j.ended && (
                      <>
                        <Button
                          variant="outline"
                          onClick={() => edit({ type: 'placement', id, replaceKey: j.key })}
                        >
                          Change job
                        </Button>
                        <Button
                          variant="outline"
                          className="danger-text"
                          onClick={() => edit({ type: 'endWork', id, workKey: j.key })}
                        >
                          End placement
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
          </section>
          <section className="panel profile-card">
            <h2>Follow-up Timeline</h2>
            {r.unavailable && <p>Contact paused while marked unavailable.</p>}
            {r.next && !r.unavailable && (
              <div className="spread pending-check">
                <b>
                  {r.days}-day check · {prettyDate(r.next)}
                </b>
                <Badge label={r.due ?? 'Scheduled'} />
              </div>
            )}
            {canTrack && !r.unavailable && (
              <button className="link mb-3" onClick={() => edit({ type: 'schedule', id })}>
                {r.next ? 'Reschedule' : 'Schedule'} follow-up
              </button>
            )}
            {!r.checks.length && !r.next && <p>No contact attempts recorded.</p>}
            <ol className="timeline">
              {r.checks.map((c, i) => (
                <li key={i}>
                  <b>
                    {c.days}-Day Retention Check - {c.outcome}
                  </b>
                  {!masked && <p>{c.note}</p>}
                  <small>
                    {prettyDate(c.time)} · {c.method}
                    {!masked && ' · Staff: ' + c.staff}
                  </small>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
