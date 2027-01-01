import { it, expect } from 'vitest'
import { pagesRoot, resolveHosting } from '../build/repository'
import { publicFiles, publicHead } from '../build/site'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const address = 'https://academy.github.io/Placement-Desk/'
it('preserves project case and ignores unrelated site settings in the repository workflow', () => {
  const host = resolveHosting({
    GITHUB_ACTIONS: 'true',
    GITHUB_REPOSITORY: 'Academy/Placement-Desk',
    SITE_URL: 'https://localhost/',
  })
  expect(host.canonical?.href).toBe(address)
  expect(host.base).toBe('/Placement-Desk/')
  const head = publicHead(source, host)
  expect(head).toContain('href="' + address + '"')
  expect(head).toContain('property="og:url" content="' + address + '"')
  expect(head).toContain('property="og:image" content="' + address + 'social-preview.png"')
  expect(head).toContain('name="twitter:image" content="' + address + 'social-preview.png"')
  expect(publicFiles(host)['404.html']).toContain('href="/Placement-Desk/"')
})
it('uses the root for a personal or organization Pages repository', () => {
  expect(pagesRoot('Academy/Academy.github.io')?.href).toBe('https://academy.github.io/')
})
it('uses the same canonical address at Netlify while keeping local navigation at root', () => {
  const host = resolveHosting({
    NETLIFY: 'true',
    REPOSITORY_URL: 'https://github.com/Academy/Placement-Desk.git',
    URL: 'https://localhost/',
    LMS_PREVIEW: 'true',
  })
  expect(host.canonical?.href).toBe(address)
  const files = publicFiles(host)
  expect(files['404.html']).toContain('href="/"')
  expect(files['robots.txt']).toContain('Sitemap: ' + address + 'sitemap.xml')
  expect(files['sitemap.xml']).toContain('<loc>' + address + '</loc>')
  expect(publicHead(source, host)).toContain('content="noindex,nofollow"')
})
it('recognizes SSH and HTTPS remotes and outputs only the owner and project', () => {
  for (const origin of [
    'git@github.com:Academy/Placement-Desk.git',
    'ssh://git@github.com/Academy/Placement-Desk.git',
    'https://github.com/Academy/Placement-Desk/',
  ]) {
    expect(resolveHosting({}, () => origin).canonical?.href).toBe(address)
  }
})
it('keeps a detached ZIP local and refuses an unresolved hosting target', () => {
  const host = resolveHosting({}, () => '')
  expect(publicHead(source, host)).not.toContain('rel="canonical"')
  expect(publicHead(source, host)).toContain('./social-preview.png')
  expect(publicFiles(host)['sitemap.xml']).not.toContain('<loc>')
  expect(() => resolveHosting({ NETLIFY: 'true' }, () => '')).toThrow(/Link the GitHub/)
  expect(resolveHosting({ SITE_URL: address }, () => '').canonical?.href).toBe(address)
})
it('rejects malformed repository paths and unrelated hosts', () => {
  for (const value of [
    '../course',
    'owner/..',
    'owner/course?bad',
    'owner/course/other',
    'https://github.com.invalid/owner/course',
    'git@another.host:Org/Repo.git',
  ])
    expect(pagesRoot(value)).toBeUndefined()
})
