import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'

const read = (file) => readFileSync(path.join('dist', file), 'utf8')
const html = read('index.html')
const root = new URL(html.match(/rel="canonical" href="([^"]+)"/)?.[1] ?? '')
assert.equal(root.protocol, 'https:')
assert.ok(root.pathname.endsWith('/'))
const found = new Set()
function check(file, base = root) {
  if (file.startsWith('data:') || file.startsWith('#')) return
  const target = new URL(file, base)
  assert.equal(target.origin, root.origin, 'Unexpected external link ' + file)
  assert.ok(target.pathname.startsWith(root.pathname), 'Link outside the app root ' + file)
  const relative = target.pathname.slice(root.pathname.length) || 'index.html'
  const local = path.join('dist', relative)
  assert.ok(existsSync(local) && statSync(local).isFile(), 'Missing file ' + relative)
  found.add(relative)
}
for (const doc of [html, read('404.html')]) {
  assert.ok(!doc.includes('__PUBLIC_ROOT__') && !doc.includes('__BASE__'))
  assert.match(doc, /location\.replace\(['"]https:/)
  for (const match of doc.matchAll(/(?:href|src)="([^"]+)"/g)) check(match[1])
  for (const match of doc.matchAll(/<img\b[^>]*>/g)) assert.match(match[0], /alt="[^"]+"/)
}
for (const tag of ['og:url', 'og:image', 'twitter:image']) {
  const value = html.match(new RegExp(tag + '" content="([^"]+)"'))?.[1]
  assert.ok(value && value.startsWith(root.href))
  check(value)
}
assert.ok(read('robots.txt').includes('Sitemap: ' + root.href + 'sitemap.xml'))
assert.ok(read('sitemap.xml').includes('<loc>' + root.href + '</loc>'))
assert.ok(!read('sitemap.xml').includes('dashboard'))
const png = readFileSync('dist/social-preview.png')
assert.equal(png.readUInt32BE(16), 1200)
assert.equal(png.readUInt32BE(20), 630)
assert.ok(png.length < 180000)
assert.ok(read('social-preview.webp').startsWith('RIFF'))
assert.ok(read('_headers').includes('Strict-Transport-Security: max-age=31536000'))
assert.ok(!existsSync('dist/.env'))
const files = readdirSync('dist/assets')
for (const file of files) {
  const base = new URL('assets/' + file, root)
  if (file.endsWith('.css')) {
    for (const link of read('assets/' + file).matchAll(/url\(["']?([^)"']+)["']?\)/g))
      check(link[1], base)
  }
  if (file.endsWith('.js')) {
    const js = read('assets/' + file)
    for (const link of js.matchAll(/(?:from\s*|import\(\s*|import\s*)["'](\.\/[^"']+\.js)["']/g))
      check(link[1], base)
    assert.doesNotMatch(
      js,
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:AKIA[A-Z0-9]{16}|ghp_[A-Za-z0-9]{36}|sk_live_[A-Za-z0-9]{20,})\b/,
      'Review key-like string in ' + file
    )
    assert.ok(statSync('dist/assets/' + file).size < 500000, 'Review bundle size ' + file)
  }
}
console.log(
  'Checked ' +
    found.size +
    ' distinct references, metadata, social card, bundle sizes and common key patterns.'
)
if (root.hostname === 'lms.example.org')
  console.log('Demo build. Set SITE_URL to your public HTTPS address before deployment.')
