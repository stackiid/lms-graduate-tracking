import { useState, useRef } from 'react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import { faCloudArrowUp, faFileExcel, faCheck, faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import { Choice } from '@/components/common'
import { useDashboard } from '@/lib/dashboard'
import { Listing } from '@/academics/shared'
import type { Fields } from '@/academics/model'
import { commit } from '@/lib/db'
import { History } from '@/system/History'
import { csv, saveAs, Tabs } from './widgets'
import { formats, matchHeaders, previewRows, type Mode, type Preview } from './imports'
import { parseTable, workbook } from './sheets'
export default function Importer() {
  const { school, user, toast } = useDashboard()
  const [mode, choose] = useState<Mode>('Students')
  const [page, go] = useState('New import')
  const [file, name] = useState('')
  const [data, load] = useState<string[][]>([])
  const [map, assign] = useState<Fields>({})
  const [preview, show] = useState<Preview[]>([])
  const [rev, setRev] = useState(0)
  const [error, fail] = useState('')
  const [busy, block] = useState('')
  const [pct, progress] = useState(0)
  const [drag, over] = useState(false)
  const [badOnly, errors] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const fields = formats[mode]
  const failed = preview.filter((r) => r.issue)
  const valid = preview.flatMap((r) => (r.student ? [r.student] : []))
  const step = preview.length ? 3 : data.length ? 2 : 1
  function reset() {
    name('')
    load([])
    show([])
    assign({})
    fail('')
    errors(false)
  }
  function report(e: unknown) {
    fail(e instanceof Error ? e.message : 'Could not read this file.')
  }
  async function openFile(f?: File) {
    if (!f || busy) return
    reset()
    block('Reading file')
    try {
      const matrix = await parseTable(f)
      load(matrix)
      name(f.name)
      assign(matchHeaders(mode, matrix[0]))
    } catch (e) {
      report(e)
    } finally {
      block('')
    }
  }
  async function validate() {
    if (busy) return
    fail('')
    progress(0)
    block('Validating rows')
    try {
      const rows = await previewRows(school, user, mode, data, map, progress)
      setRev(school.revision)
      show(rows)
      errors(false)
    } catch (e) {
      report(e)
    } finally {
      block('')
    }
  }
  async function apply() {
    if (busy || !valid.length) return
    block('Saving records')
    fail('')
    try {
      await commit(rev, { message: mode + ' import - ' + file, students: valid }, 'Import')
      toast(valid.length + ' records imported · ' + failed.length + ' skipped')
      reset()
      go('Import history')
    } catch (e) {
      report(e)
    } finally {
      block('')
    }
  }
  return (
    <>
      <div className="headline academic-title">
        <div>
          <h1>Excel Import</h1>
          <p>Map columns, review issues and save validated records to this browser.</p>
        </div>
      </div>
      {!busy && <Tabs items={['New import', 'Import history']} current={page} change={go} />}
      {page === 'Import history' ? (
        <History imports />
      ) : (
        <>
          <div className="steps">
            {['Select file', 'Map columns', 'Review & import'].map((name, i) => (
              <div key={name} aria-current={step === i + 1 ? 'step' : undefined}>
                <span>{step > i + 1 ? <Icon icon={faCheck} /> : i + 1}</span>
                {name}
              </div>
            ))}
          </div>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {busy ? (
            <div className="panel sys-panel" role="status">
              <b>
                {busy}
                {busy === 'Validating rows' ? ' · ' + pct + '%' : '...'}
              </b>
              <div className="meter">
                <i style={{ width: (busy === 'Validating rows' ? pct : 75) + '%' }} />
              </div>
            </div>
          ) : step === 1 ? (
            <section className="panel sys-panel">
              <div className="spread">
                <h2>Import records</h2>
                <Button
                  variant="outline"
                  onClick={() =>
                    saveAs(
                      'LMS-' + mode + '-Template.xlsx',
                      workbook([
                        { name: mode, rows: [fields.map((v) => v[1]), fields.map((v) => v[2])] },
                      ])
                    )
                  }
                >
                  <Icon icon={faFileExcel} />
                  Download template
                </Button>
              </div>
              <Tabs
                items={Object.keys(formats)}
                current={mode}
                change={(v) => {
                  choose(v as Mode)
                  fail('')
                }}
              />
              <input
                type="file"
                ref={input}
                accept=".xlsx,.csv"
                aria-label="Select spreadsheet"
                hidden
                onChange={(e) => {
                  openFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <button
                className={'drop-area ' + (drag ? 'drag' : '')}
                onDragOver={(e) => {
                  e.preventDefault()
                  over(true)
                }}
                onDragLeave={() => over(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  over(false)
                  openFile(e.dataTransfer.files[0])
                }}
                onClick={() => input.current?.click()}
              >
                <Icon icon={faCloudArrowUp} />
                <b>Drop a spreadsheet here or browse files</b>
                <span>Excel (.xlsx) or UTF-8 CSV · 3 MB · 500 rows</span>
              </button>
              <p>
                Use the first sheet with one header row and one row per student. Replace the template
                example with fictional data. Keep phone numbers and CNICs as text. Dates use YYYY-MM-DD.
                Existing students are matched by student ID for enrollments, placements and follow-ups.
              </p>
              <p>
                <b>Required columns</b> ·{' '}
                {fields
                  .filter((r) => !r[3])
                  .map((f) => f[1])
                  .join(', ')}
              </p>
            </section>
          ) : step === 2 ? (
            <section className="panel sys-panel">
              <div className="spread">
                <div>
                  <h2>Map columns</h2>
                  <p>
                    {file} · {data.length - 1} records
                  </p>
                </div>
                <Button variant="outline" onClick={reset}>
                  Replace file
                </Button>
              </div>
              <div className="map-grid">
                {fields.map(([k, label, , optional]) => (
                  <div key={k}>
                    <b>
                      {label}
                      {!optional ? ' *' : ''}
                    </b>
                    <Choice
                      label={label}
                      value={map[k]}
                      options={data[0]}
                      change={(value) => assign({ ...map, [k]: value })}
                      all={optional ? 'Skip column' : 'Select column'}
                    />
                    <small>Sample · {data[1][data[0].indexOf(map[k])] || '-'}</small>
                  </div>
                ))}
              </div>
              <div className="spread">
                <p>Use each source column once.</p>
                <Button onClick={validate}>
                  Validate rows
                  <Icon icon={faArrowRight} />
                </Button>
              </div>
            </section>
          ) : (
            <>
              <section className="panel sys-panel">
                <div>
                  <h2>
                    {valid.length} ready to import · {failed.length} rejected
                  </h2>
                  <p>
                    {file} · Only valid records will be saved. Download failed rows before continuing.
                  </p>
                </div>
                <div className="spread">
                  <div className="row-actions">
                    <Button
                      variant="outline"
                      onClick={() => {
                        show([])
                        fail('')
                      }}
                    >
                      Back to mapping
                    </Button>
                    {failed.length > 0 && (
                      <>
                        <Button variant="outline" onClick={() => errors(!badOnly)}>
                          {badOnly ? 'Show all' : 'Show issues'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() =>
                            csv('LMS-Rejected', [
                              [...data[0], 'Issue'],
                              ...failed.map((r) => [
                                ...data[0].map((_, k) => data[Number(r.id) - 1][k] ?? ''),
                                r.issue,
                              ]),
                            ])
                          }
                        >
                          Download failed rows
                        </Button>
                      </>
                    )}
                  </div>
                  <Button disabled={!valid.length} onClick={apply}>
                    Import {valid.length} valid {valid.length === 1 ? 'row' : 'rows'}
                  </Button>
                </div>
              </section>
              <Listing
                rows={badOnly ? failed : preview}
                unit="rows"
                reset={String(badOnly)}
                empty="No issues."
                columns={[
                  { label: 'Row', render: (r) => r.id },
                  { label: 'Student', render: (r) => r.label || '-' },
                  { label: 'Details', render: (r) => r.summary || '-' },
                  {
                    label: 'Validation',
                    render: (r) => (
                      <span className={r.issue ? 'tone-red' : 'tone-green'}>{r.issue || 'Ready'}</span>
                    ),
                  },
                ]}
              />
            </>
          )}
        </>
      )}
    </>
  )
}
