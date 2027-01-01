import { test, expect, type Page, type Locator } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { seedYear } from '../src/lib/seed'
const failures: string[] = []
test.beforeEach(async ({ page }) => {
  failures.length = 0
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  await page.goto('/')
  page.setDefaultTimeout(5200)
})
test.afterEach(() => expect(failures).toEqual([]))
const btn = (p: Page | Locator, name: string) => p.getByRole('button', { name, exact: true })
async function enter(p: Page, role = 'Admin') {
  await btn(p, role).click()
  await expect(p.locator('.metric').first()).toBeVisible()
}
async function go(p: Page, name: string) {
  if (await p.getByLabel('Open navigation').isVisible()) await p.getByLabel('Open navigation').click()
  await btn(p.getByRole('navigation'), name).click()
  await expect(
    p.getByRole('heading', {
      name: name === 'Students' ? 'Students Directory' : name === 'Dashboard' ? 'Admin Dashboard' : name,
      exact: true,
    })
  ).toBeVisible()
}
const dlg = (p: Page) => p.locator('.editor')
async function fill(p: Page, v: Record<string, string>) {
  for (const [k, val] of Object.entries(v))
    await dlg(p)
      .locator('#' + k)
      .fill(val)
}
async function pick(p: Page, k: string, label: string) {
  await dlg(p)
    .locator('#' + k)
    .click()
  await p.getByRole('option', { name: label, exact: true }).click()
}
async function search(p: Page, k: string, q: string) {
  await dlg(p)
    .locator('#' + k)
    .click()
  await p.locator('.record-picker input').fill(q)
  await p.locator('.picker-scroll [role=option]').filter({ hasText: q }).first().click()
}
async function save(p: Page, title: string) {
  await btn(dlg(p), title).click()
  await expect(dlg(p)).toHaveCount(0)
}
const profile = (p: Page) => p.locator('.profile-screen')
const name = 'Demo Academic Student'
async function create(p: Page) {
  await btn(p, 'Add Student').click()
  await fill(p, {
    name,
    cnic: '5432100012345',
    phone: '03001234567',
    email: 'learner@example.org',
    registered: '2026-02-01',
  })
  await pick(p, 'city', 'Lahore')
  await expect(dlg(p).locator('#cnic')).toHaveValue('54321-0001234-5')
}
test('migrates an existing v1 database and preserves Phase 1 notes', async ({ page: p }) => {
  const old = seedYear()
  old[6].log = {
    staff: 'Past staff',
    method: 'Call',
    time: '2026-02-01',
    note: 'Migrated notes stay visible',
  }
  old[6].due = undefined
  old[6].checked = true
  await p.evaluate(
    (rows) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('lms-tracking-demo', 10)
        req.onerror = () => reject(req.error)
        req.onupgradeneeded = () => {
          const store = req.result.createObjectStore('students', { keyPath: 'id' })
          for (const key of ['year', 'batch', 'org', 'course', 'instructor']) store.createIndex(key, key)
          for (const r of rows) store.put(r)
        }
        req.onsuccess = () => {
          req.result.close()
          resolve()
        }
      }),
    old
  )
  await enter(p)
  await expect(p.locator('.metric strong').last()).toHaveText('84.3%')
  await go(p, 'Students')
  await p.getByText('Zainab Fatima', { exact: true }).first().click()
  await expect(profile(p)).toContainText('Migrated notes stay visible')
})
test('student registration, duplicate protection, archive, restore and masking', async ({ page: p }) => {
  await enter(p)
  await go(p, 'Students')
  await create(p)
  await btn(dlg(p), 'Cancel').click()
  await expect(dlg(p)).toContainText('Discard unsaved changes?')
  await btn(dlg(p), 'Keep Editing').click()
  await save(p, 'Save Student')
  const list = p.locator('.listing')
  await expect(list).toContainText(name)
  await expect(list).toContainText('LMS-2026-1249')
  await create(p)
  await expect(dlg(p)).toContainText('Duplicate check')
  await btn(dlg(p), 'Save Student').click()
  await expect(dlg(p)).toContainText('already belongs')
  await p.keyboard.press('Escape')
  await btn(dlg(p), 'Discard Changes').click()
  await p.locator('.directory-filters input').fill('03001234567')
  await expect(list.locator('tbody tr')).toHaveCount(1)
  await btn(list, 'Edit').click()
  await fill(p, { guardian: 'Demo Guardian' })
  await save(p, 'Save Student')
  await p.getByLabel('Select LMS-2026-1249').click()
  const file = p.waitForEvent('download')
  await btn(p, 'Export selected').click()
  expect(await readFile(await (await file).path(), 'utf8')).toContain(name)
  await btn(p, 'Archive').click()
  await save(p, 'Archive')
  await btn(p, 'Archived').click()
  await expect(list).toContainText(name)
  await btn(list, 'Restore').click()
  await save(p, 'Restore')
  await btn(p, 'Current').click()
  await p.getByText(name, { exact: true }).click()
  await expect(profile(p)).toContainText('Demo Guardian')
  await btn(profile(p), 'Students').click()
  await p.getByRole('checkbox', { name: 'Viewer Privacy Mask' }).click()
  await expect(list).not.toContainText(name)
  await expect(list).not.toContainText('54321-0001234-5')
  await expect(btn(p, 'Add Student')).toHaveCount(0)
})
test('new organization to linked enrollment, course editing and seat capacity', async ({ page: p }) => {
  test.setTimeout(55000)
  await enter(p)
  await go(p, 'Organizations')
  await btn(p, 'Add Organization').click()
  await fill(p, {
    name: 'Demo Academy',
    code: 'dma',
    phone: '0511234567',
    person: 'Training Officer',
    email: 'demoorg@example.org',
  })
  await save(p, 'Save Organization')
  await go(p, 'Courses')
  await btn(p, 'Add Course').click()
  await fill(p, { title: 'Frontend Architecture', code: 'fe-81', weeks: '16', hours: '200' })
  await pick(p, 'category', 'Software Engineering')
  await save(p, 'Save Course')
  await go(p, 'Instructors')
  await btn(p, 'Add Instructor').click()
  await fill(p, {
    name: 'Example Lecturer',
    qualification: 'MSc',
    specializations: 'React',
    phone: '03001234567',
    email: 'lecturer@example.org',
  })
  await pick(p, 'city', 'Karachi')
  await save(p, 'Save Instructor')
  await go(p, 'Batches')
  await btn(p, 'Add Batch').click()
  await fill(p, {
    name: 'Demo Class',
    code: 'dg-01',
    centre: 'City Campus',
    start: '2026-02-01',
    end: '2026-01-01',
    seats: '1',
  })
  await pick(p, 'organizations', 'Demo Academy')
  await pick(p, 'courses', 'Frontend Architecture')
  await pick(p, 'instructors', 'Example Lecturer')
  await btn(dlg(p), 'Create Batch').click()
  await expect(dlg(p)).toContainText('End date must follow')
  await fill(p, { end: '2026-12-31' })
  await save(p, 'Create Batch')
  await go(p, 'Students')
  await create(p)
  await search(p, 'batchId', 'DG-01')
  await save(p, 'Save Student')
  await expect(p.locator('.listing')).toContainText('Frontend Architecture')
  await go(p, 'Courses')
  await btn(p.locator('tr').filter({ hasText: 'Frontend Architecture' }), 'Edit').click()
  await fill(p, { title: 'Frontend Systems' })
  await save(p, 'Save Course')
  await go(p, 'Enrollments')
  await btn(p.locator('tr').filter({ hasText: 'Hassan Raza Bukhari' }), 'Transfer')
    .first()
    .click()
  await search(p, 'batchId', 'DG-01')
  await btn(dlg(p), 'Transfer Student').click()
  await expect(dlg(p)).toContainText('0 free seats')
  await btn(dlg(p), 'Cancel').click()
  await btn(dlg(p), 'Discard Changes').click()
  await go(p, 'Dashboard')
  await expect(p.locator('.metric strong').first()).toHaveText('1,249')
  await expect(p.locator('.key-list').first()).toContainText('Frontend Systems')
  await expect(p.locator('.bars')).toContainText('Demo Academy')
})
test('enrollment, progress, transfer, graduation and profile actions', async ({ page: p }) => {
  test.setTimeout(45000)
  await enter(p)
  await go(p, 'Students')
  await create(p)
  await save(p, 'Save Student')
  await go(p, 'Enrollments')
  await btn(p, 'Enroll Student').click()
  await search(p, 'studentId', name)
  await search(p, 'batchId', 'NAV-LHR-09')
  await fill(p, { date: '2026-02-02' })
  await save(p, 'Save Enrollment')
  await p.getByText(name, { exact: true }).click()
  await btn(profile(p), 'Update Progress').click()
  await fill(p, { attendance: '96', score: '85' })
  await save(p, 'Save Progress')
  await btn(p, 'Transfer').click()
  await search(p, 'batchId', 'PSEB-KHI-14')
  await fill(p, { date: '2026-03-01' })
  await save(p, 'Transfer Student')
  await expect(profile(p)).toContainText('Transferred to PSEB-KHI-14')
  await btn(p, 'Graduate').click()
  await fill(p, { attendance: '92', score: '91', date: '2026-08-01' })
  await save(p, 'Graduate Student')
  await expect(profile(p)).toContainText('CERT-2026-1249-02')
  await btn(p, 'Add Placement').click()
  await fill(p, { title: 'Junior Developer', salary: '72000', company: 'Demo Labs', date: '2026-09-01' })
  await save(p, 'Save Placement')
  await btn(p, 'Log Follow-up').click()
  await fill(p, { note: 'Verified by call.' })
  await save(p, 'Save Follow-up')
  await btn(p, 'Mark Unavailable').click()
  await save(p, 'Mark Unavailable')
  await expect(btn(p, 'Log Follow-up')).toBeDisabled()
  await btn(p, 'Mark Available').click()
  await save(p, 'Mark Available')
  await p.reload()
  await expect(profile(p)).toContainText('PKR 72,000')
  await expect(profile(p)).toContainText('Verified by call.')
  await expect(profile(p)).toContainText('85 / 100')
  await go(p, 'Dashboard')
  await expect(p.locator('.metric strong')).toHaveText(['1,249', '893', '114', '611', '68.4%', '84.2%'])
})
test('mobile dropout validation, saving and historical record', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 780 })
  await enter(p)
  await go(p, 'Students')
  await p.getByText('Hassan Raza Bukhari', { exact: true }).first().click()
  await btn(profile(p), 'Record Dropout').click()
  await btn(dlg(p), 'Record Dropout').click()
  await expect(dlg(p)).toContainText('Dropout Reason is required')
  await fill(p, { reason: 'Moved to another city', date: '2026-04-12' })
  await save(p, 'Record Dropout')
  await expect(profile(p)).toContainText('Moved to another city')
  await expect(profile(p)).toContainText('Dropped')
  await expect(btn(p, 'Enroll')).toBeVisible()
})
test('viewer and instructor scopes', async ({ page: p }) => {
  await enter(p, 'Viewer')
  await go(p, 'Students')
  await expect(p.locator('.listing')).not.toContainText('Maryam Tahir')
  await btn(p.locator('.listing'), 'View').first().click()
  await expect(profile(p)).toContainText('Identity masked')
  await expect(btn(p, 'Edit Profile')).toHaveCount(0)
  await btn(p, 'Sign out').click()
  await enter(p, 'Instructor')
  await go(p, 'Enrollments')
  await btn(p.locator('.listing'), 'Update Progress').first().click()
  await fill(p, { attendance: '78', score: '88' })
  await save(p, 'Save Progress')
  await expect(p.locator('.listing')).toContainText('78%')
  await expect(btn(p, 'Transfer')).toHaveCount(0)
})
test('academic layouts and accessible controls', async ({ page: p }) => {
  test.setTimeout(50000)
  await enter(p)
  for (const page of ['Courses', 'Instructors', 'Batches', 'Organizations', 'Enrollments', 'Students']) {
    await p.setViewportSize({ width: 1440, height: 900 })
    await go(p, page)
    for (const width of [1440, 1280, 1050, 1024, 768, 390, 320]) {
      await p.setViewportSize({ width, height: 800 })
      await p.waitForTimeout(65)
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      expect(
        await p.locator('.listing').evaluate((e) => e.scrollWidth - e.clientWidth)
      ).toBeLessThanOrEqual(1)
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  for (const step of ['directory', 'form', 'profile']) {
    if (step === 'form') await btn(p, 'Add Student').click()
    if (step === 'profile') {
      await p.keyboard.press('Escape')
      await p.getByText('Maryam Tahir', { exact: true }).first().click()
    }
    await p.waitForTimeout(230)
    const audit = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(audit.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]))
      .toEqual([])
  }
})
test('directory sorting, filters, calendar and bulk enrollment', async ({ page: p }) => {
  await enter(p)
  await go(p, 'Students')
  const list = p.locator('.listing')
  await btn(list, 'Next').click()
  await expect(list).toContainText('Showing 11-20')
  await btn(list, 'Student').click()
  await expect(list.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending')
  const choices = p.locator('.directory-filters')
  await choices.getByRole('combobox', { name: 'Organization' }).click()
  await p.getByRole('option', { name: 'PSEB', exact: true }).click()
  await expect(list).toContainText('of 340 students')
  await btn(p, 'Clear filters').click()
  await create(p)
  await btn(dlg(p), 'Open Registration Date calendar').click()
  await btn(p, '12 February 2026').click()
  await expect(dlg(p).locator('#registered')).toHaveValue('2026-02-12')
  await save(p, 'Save Student')
  await create(p)
  await fill(p, { name: 'Demo Second Student', cnic: '5432100012346' })
  await save(p, 'Save Student')
  await p.getByLabel('Select LMS-2026-1249').click()
  await p.getByLabel('Select LMS-2026-1250').click()
  await btn(p, 'Enroll').click()
  await search(p, 'batchId', 'NAV-LHR-09')
  await fill(p, { date: '2026-05-01' })
  await save(p, 'Save Enrollment')
  await go(p, 'Dashboard')
  await expect(p.locator('.metric strong').first()).toHaveText('1,250')
})
test('stale edits cannot overwrite changes in another tab', async ({ page: p, context }) => {
  await enter(p)
  await go(p, 'Students')
  await btn(p.locator('.listing'), 'Edit').first().click()
  await fill(p, { name: 'First tab edit' })
  const second = await context.newPage()
  await second.goto('/#/dashboard/students')
  await btn(second.locator('.listing'), 'Edit').first().click()
  await fill(second, { name: 'Second tab edit' })
  await save(second, 'Save Student')
  await expect(p.locator('.listing')).toContainText('Second tab edit')
  await btn(dlg(p), 'Save Student').click()
  await expect(dlg(p)).toContainText('another tab')
  await btn(dlg(p), 'Cancel').click()
  await btn(dlg(p), 'Discard Changes').click()
  await expect(p.locator('.listing')).toContainText('Second tab edit')
  await second.close()
})
