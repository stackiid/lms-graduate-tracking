import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { descriptions, pages } from '../src/lib/pages'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const counts = (p: Page) => p.evaluate(() => localStorage.getItem('lms:page-counts:v1'))
const issues: string[] = []
test.beforeEach(({ page }) => {
  issues.length = 0
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url())
  })
})
test.afterEach(() => expect(issues).toEqual([]))
async function admin(page: Page) {
  await button(page, 'Admin').click()
  await expect(page.locator('.metric').first()).toBeVisible()
}
async function axe(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(result.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)])).toEqual([])
}
test('consent stays optional, counts only page categories and revokes across tabs', async ({
  page: p,
  context,
}) => {
  await p.goto('/')
  await expect(p.getByRole('region', { name: 'Cookie consent' })).toBeVisible()
  expect(await counts(p)).toBeNull()
  await button(p, 'Essential only').click()
  await admin(p)
  await p.goto('/#/dashboard/settings')
  await button(p, 'Cookie preferences').click()
  const modal = p.getByRole('dialog')
  const analytics = modal.getByRole('checkbox', { name: 'Local analytics' })
  await expect(analytics).not.toBeChecked()
  expect(await counts(p)).toBeNull()
  await analytics.click()
  await button(p, 'Save preferences').click()
  await expect(modal).toHaveCount(0)
  await p.goto('/#/dashboard/student/LMS-2026-0417')
  await expect(p.locator('.profile-screen')).toBeVisible()
  await expect(p).toHaveTitle('Student Profile | LMS Placement System')
  expect(await counts(p)).toBe('{"student":1}')
  expect(await p.locator('meta[name="description"]').getAttribute('content')).toBe(descriptions.student)
  const other = await context.newPage()
  await other.goto('/#/dashboard/settings')
  await other.getByRole('button', { name: /Page views on this browser/ }).click()
  await expect(other.locator('.usage-list')).toContainText('Student Profile')
  await other.getByText('Clear view counts').click()
  await expect.poll(() => counts(p)).toBeNull()
  await p.goto('/#/dashboard/placements')
  await expect.poll(() => counts(p)).toBe('{"placements":1}')
  await button(other, 'Cookie preferences').click()
  await button(other, 'Essential only').click()
  await expect.poll(() => counts(p)).toBeNull()
  await p.reload()
  await expect(p.locator('.tiles')).toBeVisible()
  expect(await counts(p)).toBeNull()
  expect(await context.cookies()).toHaveLength(0)
  await other.close()
})
test('mobile cookie preferences support keyboard use and fit the smallest viewport', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 580 })
  await p.goto('/')
  await button(p, 'Customize').click()
  const modal = p.getByRole('dialog')
  const toggle = modal.getByRole('checkbox')
  await toggle.focus()
  await p.keyboard.press('Space')
  await expect(toggle).toBeChecked()
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await axe(p)
  await p.keyboard.press('Escape')
  await expect(button(p, 'Customize')).toBeFocused()
  await button(p, 'Allow analytics').click()
  await p.reload()
  await expect(button(p, 'Cookie preferences')).toBeVisible()
  expect(await counts(p)).toBe('{"login":1}')
})
test('honeypots reject filled fields without changing records, login cooldown survives reload', async ({
  page: p,
}) => {
  await p.goto('/')
  const trap = p.locator('input[name=website]')
  await trap.evaluate((el) => ((el as HTMLInputElement).value = 'automated'))
  await button(p, 'Sign In to Dashboard').click()
  await expect(p.getByRole('alert')).toContainText('Submission blocked')
  await trap.evaluate((el) => ((el as HTMLInputElement).value = ''))
  await p.locator('#password').fill('invalid')
  for (let i = 1; i <= 5; i++) {
    await button(p, 'Sign In to Dashboard').click()
    await expect
      .poll(() =>
        p.evaluate(() => JSON.parse(sessionStorage.getItem('lms:attempts:sign-in') || '[]').length)
      )
      .toBe(i)
  }
  await p.reload()
  await button(p, 'Admin').click()
  await expect(p.getByRole('alert')).toContainText('Please wait')
  await p.evaluate(() => sessionStorage.removeItem('lms:attempts:sign-in'))
  await admin(p)
  await p.goto('/#/dashboard/students')
  await button(p, 'Add Student').click()
  await trap.evaluate((el) => ((el as HTMLInputElement).value = 'automated'))
  await button(p, 'Save Student').click()
  await expect(p.getByRole('alert')).toContainText('Submission blocked')
})
test('all navigation destinations render with route metadata and no document overflow', async ({
  page: p,
}) => {
  test.setTimeout(65000)
  await p.goto('/')
  await button(p, 'Essential only').click()
  await admin(p)
  const routes = [
    'students',
    'organizations',
    'courses',
    'instructors',
    'batches',
    'enrollments',
    'placements',
    'follow-ups',
    'reports',
    'import',
    'users',
    'settings',
    'dashboard',
  ] as const
  for (const route of routes) {
    await p.setViewportSize({ width: 1440, height: 900 })
    await p
      .getByRole('navigation')
      .getByRole('button', { name: new RegExp('^' + pages[route]) })
      .click()
    await expect(p).toHaveTitle(
      (route === 'dashboard' ? 'Admin Dashboard' : pages[route]) + ' | LMS Placement System'
    )
    await expect(p.locator('.page-frame:not([inert]) .headline').first()).toBeVisible()
    await expect(p.locator('meta[name="description"]')).toHaveAttribute('content', descriptions[route])
    await expect(p.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow')
    for (const width of [320, 850, 900, 1024, 1536, 1920, 2560]) {
      await p.setViewportSize({ width, height: 840 })
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      )
      expect
        .soft(await p.evaluate(() => document.documentElement.scrollWidth), route + ' at ' + width)
        .toBe(width)
    }
  }
  await p.goto('/#/missing')
  await expect(p.getByRole('heading', { name: /404/ })).toBeVisible()
  await axe(p)
  await p.getByRole('link', { name: 'Return to dashboard' }).click()
  await expect(p.locator('.metrics')).toBeVisible()
})
test('full motion transitions settle, respect preferences and preserve focus', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto('/')
  await admin(p)
  await expect(p.locator('.metric strong').first()).toHaveText('1,248')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect(p.locator('html')).toHaveClass(/low-power/)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(p.locator('html')).not.toHaveClass(/low-power/)
  await button(p, 'Students').click()
  await expect(p.locator('.page-frame')).toHaveCount(1)
  await expect(p.locator('#content')).toBeFocused()
  await button(p, 'Add Student').click()
  await expect(p.locator('.editor')).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.keyboard.press('Alt+f')
  await button(p, 'Filters').click()
  await expect(p.locator('.ops-filters')).toBeVisible()
  await button(p, 'Hide filters').click()
  await expect(p.locator('.ops-filters')).toHaveCount(0)
  await button(p, 'Settings').click()
  await p.getByRole('checkbox', { name: 'Reduce animations' }).click()
  await expect(p.locator('html')).toHaveClass(/low-power/)
  await p.reload()
  await expect(p.getByRole('checkbox', { name: 'Reduce animations' })).toBeChecked()
  await expect(p.locator('html')).toHaveClass(/low-power/)
})
test('slow connection and weak CPU show adaptive feedback before JavaScript loads', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 })
    Object.defineProperty(navigator, 'connection', {
      value: Object.assign(new EventTarget(), { effectiveType: '3g', rtt: 800 }),
    })
  })
  let release!: () => void
  const wait = new Promise<void>((r) => (release = r))
  await p.route('**/assets/*.js', async (route) => {
    await wait
    await route.continue()
  })
  await p.goto('/', { waitUntil: 'commit' })
  try {
    await expect(p.locator('#boot-label')).toHaveText('Loading on a slow connection')
    await expect(p.locator('html')).toHaveClass(/low-power/)
  } finally {
    release()
  }
  await expect(button(p, 'Admin')).toBeVisible()
  await expect(p.locator('html')).toHaveClass(/low-power/)
})
test('public assets resolve, static recovery works and remote HTTP upgrades before sign-in', async ({
  page: p,
  request,
}) => {
  await p.goto('/')
  await expect(p.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow')
  await expect(p.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /^(?:https:\/\/.+\/|\.\/)social-preview\.png$/
  )
  for (const path of ['/favicon.svg', '/robots.txt', '/sitemap.xml', '/apple-touch-icon.png']) {
    const response = await request.get(path)
    expect(response.ok(), path).toBe(true)
    expect(response.headers()['content-type']).not.toContain('text/html')
  }
  for (const [path, width, height] of [
    ['/social-preview.png', 2400, 1260],
    ['/social-preview-1280x640.png', 1280, 640],
    ['/social-preview.webp', 1000, 658],
  ] as const) {
    const size = await p.evaluate(async (path) => {
      const image = new Image()
      image.src = path
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    }, path)
    expect(size, path).toEqual([width, height])
  }
  const absent = await request.get('/unknown/path', { headers: { Accept: 'text/html' } })
  expect(absent.status()).toBe(404)
  expect(await absent.text()).toContain('Return to LMS')
  await p.goto('/404.html')
  await p.getByRole('link', { name: 'Return to LMS' }).click()
  await expect(button(p, 'Admin')).toBeVisible()
  const html = await (await request.get('/')).text()
  await p.route('**://lms.invalid/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: route.request().url().startsWith('http:')
        ? html.split('</script>')[0] + '</script>'
        : '<h1>HTTPS</h1>',
    })
  )
  await p.goto('http://lms.invalid/course/?n=1#/login', { waitUntil: 'commit' })
  await expect(p).toHaveURL('https://lms.invalid/course/?n=1#/login')
})
