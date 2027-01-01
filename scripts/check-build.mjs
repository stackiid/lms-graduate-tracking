import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'

const read = (file) => readFileSync(path.join('dist', file), 'utf8')
const html = read('index.html')
const publicUrl = html.match(/rel="canonical"\s+href="([^"]+)"/)?.[1]
if (process.env.NETLIFY === 'true' || process.env.GITHUB_ACTIONS === 'true')
  assert.ok(publicUrl, 'Missing public metadata on hosted build')
const root = new URL(publicUrl ?? 'https://localhost/')
assert.equal(root.protocol, 'https:')
assert.ok(root.pathname.endsWith('/'))
// Netlify serves the same site at its root even when the canonical URL uses a Pages subdirectory.
const fallback = read('404.html')
const launch = fallback.match(/<a href="([^"]+)"/)?.[1]
assert.ok(launch && (launch === '/' || launch === root.pathname))
const found = new Set()
function check(file, base = root, folder = root.pathname) {
  if (file.startsWith('data:') || file.startsWith('#')) return
  const target = new URL(file, base)
  assert.equal(target.origin, root.origin, 'Unexpected external link ' + file)
  assert.ok(target.pathname.startsWith(folder), 'Link outside site path ' + file)
  const relative = target.pathname.slice(folder.length) || 'index.html'
  const local = path.join('dist', relative)
  assert.ok(existsSync(local) && statSync(local).isFile(), 'Missing file ' + relative)
  found.add(relative)
}
for (const doc of [html, fallback]) {
  assert.ok(!doc.includes('__PUBLIC_ROOT__') && !doc.includes('__BASE__'))
  assert.match(doc, /location\.replace\(['"]https:/)
  for (const match of doc.matchAll(/(?:href|src)="([^"]+)"/g))
    check(match[1], root, doc === fallback ? launch : root.pathname)
  for (const match of doc.matchAll(/<img\b[^>]*>/g)) assert.match(match[0], /alt="[^"]+"/)
}
function meta(name) {
  return html.match(new RegExp('(?:name|property)="' + name + '"\\s+content="([^"]+)"'))?.[1]
}
assert.equal(meta('og:url'), publicUrl)
for (const tag of ['og:image', 'twitter:image']) {
  const value = meta(tag)
  assert.equal(value, (publicUrl ?? './') + 'social-preview.png')
  assert.ok(meta(tag + ':alt'))
  check(value)
}
if (publicUrl) {
  assert.ok(read('robots.txt').includes('Sitemap: ' + root.href + 'sitemap.xml'))
  assert.ok(read('sitemap.xml').includes('<loc>' + root.href + '</loc>'))
} else {
  assert.ok(!read('robots.txt').includes('Sitemap:'))
  assert.ok(!read('sitemap.xml').includes('<loc>'))
}
assert.ok(!read('sitemap.xml').includes('dashboard'))
const png = readFileSync('dist/social-preview.png')
assert.equal(png.readUInt32BE(16), 2400)
assert.equal(png.readUInt32BE(20), 1260)
assert.equal(meta('og:image:width'), String(png.readUInt32BE(16)))
assert.equal(meta('og:image:height'), String(png.readUInt32BE(20)))
assert.ok(png.length < 4 * 1024 * 1024)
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
console.log(publicUrl ? 'Canonical URL ' + publicUrl : 'Local build without a linked public repository.')
