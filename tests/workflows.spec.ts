import { test, expect, type Page, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'
import AxeBuilder from '@axe-core/playwright'
import { baseSchool, today } from '../src/academics/model'
import { offset } from '../src/outcomes/tracking'
import { seedYear } from '../src/lib/seed'
const btn = (p: Page | Locator, name: string) => p.getByRole('button', { name, exact: true })
const editor = (p: Page) => p.locator('.editor')
const errors: string[] = []
test.beforeEach(async ({ page: p }) => {
  errors.length = 0
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(7500)
  await p.goto('/')
})
test.afterEach(() => expect(errors).toEqual([]))
async function login(p: Page, role = 'Admin') {
  await btn(p, role).click()
  await p.locator('.metric').first().waitFor()
}
async function go(p: Page, section: string) {
  await p.goto('/#/dashboard/' + section)
  await p.locator('.academics .headline').waitFor()
}
async function pick(p: Page, id: string, value: string) {
  await editor(p)
    .locator('#' + id)
    .click()
  await p.getByRole('option', { name: value, exact: true }).click()
}
async function fill(p: Page, fields: Record<string, string>) {
  for (const [key, value] of Object.entries(fields))
    await editor(p)
      .locator('#' + key)
      .fill(value)
}
async function save(p: Page, name: string) {
  await btn(editor(p), name).click()
  await expect(editor(p)).toHaveCount(0)
}
test('upgrades Phase 2 and preserves custom data and IDs', async ({ page: p }) => {
  const school = baseSchool(seedYear())
  school.students[1].contact.notes = 'Phase 2 local note'
  school.students[1].work[0].company = 'Earlier Company'
  school.students[1].job!.company = 'Earlier Company'
  await p.evaluate(
    (s) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('lms-tracking-demo', 20)
        request.onerror = () => reject(request.error)
        request.onupgradeneeded = () => {
          const students = request.result.createObjectStore('students', { keyPath: 'id' })
          for (const key of ['year', 'batch', 'org', 'course', 'instructor', 'cnic'])
            students.createIndex(key, key, { unique: key === 'cnic' })
          for (const r of s.students) students.put(r)
          const catalog = request.result.createObjectStore('catalog', { keyPath: 'id' })
          catalog.createIndex('kind', 'kind')
          for (const item of s.items) catalog.put(item)
          request.result
            .createObjectStore('state', { keyPath: 'id' })
            .put({ id: 'version', revision: 4 })
        }
        request.onsuccess = () => {
          request.result.close()
          resolve()
        }
      }),
    school
  )
  await login(p)
  await go(p, 'placements')
  await p.getByText('Maryam Tahir', { exact: true }).first().click()
  await expect(p.locator('.profile-screen')).toContainText('Phase 2 local note')
  await expect(p.locator('.profile-screen')).toContainText('Earlier Company')
})
test('placement tabs, edit, change job, end and undo', async ({ page: p }) => {
  await login(p)
  await go(p, 'placements')
  await expect(p.locator('.tiles strong')).toHaveText(['PKR 78,500', '88.6%', '81.3%', '78.7%'])
  await btn(p, 'Freelance (142)').click()
  await expect(p.locator('.listing-footer')).toContainText('142 placements')
  await btn(p, 'All (610)').click()
  await btn(p, 'Placement actions').first().click()
  await p.getByRole('menuitem', { name: 'Edit placement' }).click()
  await fill(p, { salary: '98000' })
  await save(p, 'Save Placement')
  await expect(p.locator('tbody tr').first()).toContainText('PKR 98,000')
  await btn(p, 'Placement actions').first().click()
  await p.getByRole('menuitem', { name: 'Change job' }).click()
  await fill(p, { title: 'Junior Analyst', company: 'Demo Co', salary: '84000', date: '2026-12-31' })
  await save(p, 'Save Placement')
  await p.getByText('Maryam Tahir', { exact: true }).first().click()
  await expect(p.locator('.profile-screen')).toContainText('Changed job to Demo Co')
  await btn(p, 'End placement').click()
  await fill(p, { date: '2027-01-10', reason: 'Contract finished' })
  await save(p, 'End Placement')
  await expect(p.locator('.profile-screen')).toContainText('Contract finished')
  await go(p, 'settings')
  await btn(p, 'Activity history').click()
  await btn(p, 'Undo').first().click()
  await save(p, 'Confirm reversal')
  await go(p, 'placements')
  await expect(p.locator('tbody tr').first()).toContainText('Junior Analyst')
})
test('schedule, retry, complete and persist a check', async ({ page: p }) => {
  await login(p, 'Coordinator')
  await go(p, 'follow-ups')
  await expect(p.locator('.tiles strong')).toHaveText(['28', '14', '9', '23', '751'])
  await btn(p, 'Filters').click()
  await p.getByLabel('Find a graduate or batch').fill('Zainab Fatima')
  await btn(p, 'Reschedule').first().click()
  await fill(p, { date: offset(today(), 2), reminder: 'Confirm placement' })
  await save(p, 'Save Schedule')
  await expect(p.locator('.tiles strong').nth(1)).toHaveText('13')
  await btn(p, 'Log').first().click()
  await pick(p, 'outcome', 'No response')
  await fill(p, { note: 'Try later.' })
  await save(p, 'Save Follow-up')
  await expect(p.locator('tbody tr').first()).toContainText('No response')
  await btn(p, 'Log').first().click()
  await fill(p, { note: 'Now confirmed.' })
  await save(p, 'Save Follow-up')
  await expect(p.locator('.tiles strong').last()).toHaveText('752')
  await p.reload()
  await btn(p, 'Completed').click()
  await p.getByText('Zainab Fatima', { exact: true }).first().click()
  await expect(p.locator('.timeline')).toContainText('Now confirmed.')
})
test('filtered reports and downloadable Excel, CSV and PDF', async ({ page: p }) => {
  await login(p)
  await go(p, 'reports')
  await expect(p.locator('.tiles strong')).toHaveText(['88.7%', '68.4%', '141', '34 days'])
  for (const name of ['Employer Report', 'Dropout Analysis', 'Metric Definitions'])
    await btn(p, name).click()
  await p.getByRole('combobox', { name: 'Organization' }).click()
  await p.getByRole('option', { name: 'NAVTTC' }).click()
  await expect(p.locator('.tiles strong').nth(1)).toHaveText('72.0%')
  for (const format of ['Excel', 'CSV', 'PDF']) {
    await btn(p, 'Partner Export').click()
    await btn(editor(p), format).click()
    const waiting = p.waitForEvent('download')
    await btn(p, 'Download ' + format).click()
    const file = await waiting
    const bytes = await readFile(await file.path())
    if (format === 'Excel') {
      const entries = unzipSync(bytes)
      expect(strFromU8(entries['xl/worksheets/sheet1.xml'])).toContain('72.0%')
      expect(strFromU8(entries['xl/workbook.xml'])).toContain('Metric Definitions')
    } else if (format === 'CSV') {
      expect(bytes.toString()).toContain('72.0%')
      expect(bytes.toString()).not.toContain('Maryam Tahir')
    } else expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
  }
})
test('imports Excel template, reverses and handles invalid CSV rows', async ({ page: p }) => {
  await login(p)
  await go(p, 'import')
  const waiting = p.waitForEvent('download')
  await btn(p, 'Download template').click()
  const file = await waiting
  const input = p.locator('input[type=file]')
  await input.setInputFiles({
    name: 'Students.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: await readFile(await file.path()),
  })
  await btn(p, 'Validate rows').click()
  await expect(p.locator('tbody')).toContainText('Amina Demo')
  await btn(p, 'Import 1 valid row').click()
  await btn(p, 'Roll back').click()
  await save(p, 'Confirm reversal')
  await expect(p.locator('tbody')).toContainText('Reversed')
  await btn(p, 'New import').click()
  await input.setInputFiles({
    name: 'test.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Learner,CNIC,Phone,City,Registration Date\nAmina Demo,00000-9000001-0,03001234567,Lahore,2026-02-01\nDuplicate,00000-9000001-0,03001234567,Lahore,2026-02-01\nBad,34,03001234567,Lahore,2026-02-01'
    ),
  })
  await btn(p, 'Validate rows').click()
  await expect(p.getByRole('alert')).toContainText('Map the Full Name')
  await p.getByRole('combobox', { name: 'Full Name' }).click()
  await p.getByRole('option', { name: 'Learner' }).click()
  await btn(p, 'Validate rows').click()
  await expect(p.locator('.sys-panel h2')).toContainText('1 ready to import · 2 rejected')
  const failed = p.waitForEvent('download')
  await btn(p, 'Download failed rows').click()
  expect(await readFile(await (await failed).path(), 'utf8')).toContain('Duplicate student')
  await btn(p, 'Import 1 valid row').click()
  await btn(p, 'Roll back').waitFor()
  await go(p, 'students')
  await expect(p.locator('tbody tr').first()).toContainText('Amina Demo')
  await btn(p, 'Edit').first().click()
  await fill(p, { name: 'Changed after import' })
  await save(p, 'Save Student')
  await go(p, 'import')
  await btn(p, 'Import history').click()
  await btn(p, 'Roll back').click()
  await btn(p, 'Confirm reversal').click()
  await expect(editor(p)).toContainText('edited later')
})
test('create a viewer, sign in, protect routes and mask exports', async ({ page: p }) => {
  await login(p)
  await go(p, 'users')
  await btn(p, 'Add User').click()
  await fill(p, { name: 'Reviewer One', email: 'review@example.org' })
  await save(p, 'Save User')
  await expect(p.locator('tbody')).toContainText('Reviewer One')
  await btn(p, 'Sign out').click()
  await p.locator('#email').fill('review@example.org')
  await btn(p, 'Sign In to Dashboard').click()
  await expect(p.locator('.profile')).toContainText('Reviewer One')
  await go(p, 'placements')
  await expect(p.locator('.listing')).not.toContainText('Maryam Tahir')
  await expect(btn(p, 'Add Placement')).toHaveCount(0)
  const out = p.waitForEvent('download')
  await btn(p, 'Export CSV').click()
  const raw = await readFile(await (await out).path(), 'utf8')
  expect(raw).not.toMatch(/Maryam Tahir|Systems Limited|95000/)
  for (const path of ['users', 'import']) {
    await p.goto('/#/dashboard/' + path)
    await expect(p).toHaveURL(/dashboard$/)
  }
})
test('backup, reset and restore with malformed file rejection', async ({ page: p }) => {
  await login(p)
  await go(p, 'users')
  await btn(p, 'Add User').click()
  await fill(p, { name: 'Backup User', email: 'test@example.org' })
  await save(p, 'Save User')
  await go(p, 'settings')
  await btn(p, 'Storage & backup').click()
  const out = p.waitForEvent('download')
  await btn(p, 'Download backup').click()
  const data = await readFile(await (await out).path())
  const file = p.locator('input[type=file]')
  await file.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(p.getByRole('alert')).toContainText('Invalid')
  await btn(p, 'Reset demo data').click()
  await save(p, 'Reset records')
  await file.setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: data })
  await save(p, 'Restore records')
  await go(p, 'users')
  await expect(p.locator('tbody')).toContainText('Backup User')
})
test('commands, saved filters, table columns, tour and draft recovery', async ({ page: p }) => {
  await login(p)
  await p.keyboard.press('Control+k')
  await p.getByRole('dialog').getByRole('textbox').fill('Students')
  await p.keyboard.press('Enter')
  await btn(p, 'Saved filters').click()
  await p.getByLabel('Filter name').fill('My selection')
  await btn(p, 'Save filters').click()
  await btn(p, 'Columns').click()
  await p.getByRole('checkbox', { name: 'Phone & CNIC' }).click()
  await p.keyboard.press('Escape')
  await expect(p.locator('thead')).not.toContainText('Phone & CNIC')
  await btn(p, 'Add Student').click()
  await fill(p, { name: 'Draft student' })
  await p.reload()
  await btn(p, 'Add Student').click()
  await btn(p, 'Resume draft').click()
  await expect(editor(p).locator('#name')).toHaveValue('Draft student')
  await btn(p, 'Cancel').click()
  await btn(p, 'Discard Changes').click()
  await expect(editor(p)).toHaveCount(0)
  await p.keyboard.press('Shift+?')
  await btn(p, 'Start guided tour').click()
  await btn(p, 'Next step').click()
  await expect(p.locator('.guide')).toContainText('Track training')
})
test('new modules fit mobile and desktop and pass accessibility smoke checks', async ({ page: p }) => {
  test.setTimeout(100000)
  await login(p)
  for (const section of ['placements', 'follow-ups', 'reports', 'import', 'users', 'settings']) {
    await go(p, section)
    for (const width of [320, 390, 768, 901, 1024, 1050, 1280, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      await p.waitForTimeout(100)
      const failures = await p.evaluate(() =>
        [...document.querySelectorAll('body,.topbar,.listing,.dashboard,.report-grid,.tiles')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className)
      )
      expect.soft(failures, section + width).toEqual([])
    }
    const report = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        report.violations.map((v) => [v.id, v.nodes.slice(0, 2).map((n) => n.target)]),
        section
      )
      .toEqual([])
  }
})
test('add placement from the graduate picker, verify in bulk and schedule reminders', async ({
  page: p,
}) => {
  await login(p)
  await go(p, 'placements')
  await btn(p, 'Add Placement').click()
  await editor(p).locator('#studentId').click()
  await p.locator('.record-picker input').fill('LMS-2026-0417')
  await p.locator('.picker-scroll [role=option]').first().click()
  await pick(p, 'type', 'Freelance')
  await fill(p, { company: 'Test Studio', title: 'Consultant', salary: '123000', date: '2026-12-31' })
  await save(p, 'Save Placement')
  const first = p.locator('tbody tr').first()
  await expect(first).toContainText('Test Studio')
  await expect(first).toContainText('Unverified')
  await first.getByRole('checkbox').click()
  await btn(p, 'Verify selected').click()
  await save(p, 'Verify placements')
  await expect(first.getByText('Verified', { exact: true })).toBeVisible()
  await go(p, 'follow-ups')
  await p.locator('tbody tr').nth(0).getByRole('checkbox').click()
  await p.locator('tbody tr').nth(1).getByRole('checkbox').click()
  await btn(p, 'Schedule selected').click()
  await fill(p, { date: offset(today(), 16), reminder: 'Bulk reminder' })
  await save(p, 'Save Schedule')
  await expect(p.locator('.tiles strong').nth(1)).toHaveText('12')
  await btn(p, 'Scheduled').click()
  await expect(p.locator('.listing-footer')).toContainText('graduates')
})
test('deactivated accounts lose access while other roles stay available', async ({ page: p }) => {
  await login(p)
  await go(p, 'users')
  const row = p.locator('tbody tr').filter({ hasText: 'coordinator@lms.edu.pk' })
  await btn(row, 'Edit').click()
  await editor(p).getByRole('checkbox', { name: 'Active account' }).click()
  await save(p, 'Save User')
  await expect(row).toContainText('Inactive')
  await btn(p, 'Sign out').click()
  await btn(p, 'Coordinator').click()
  await expect(p.getByRole('alert')).toContainText('Incorrect')
  await login(p, 'Viewer')
  await expect(p.locator('.profile')).toContainText('Viewer')
})
