// Produce the share card from the built app's demo metrics in a clean, isolated profile.
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4186, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:4186/')
  await page.getByRole('button', { name: 'Admin', exact: true }).click()
  await page.locator('.trend .sr-only p').first().waitFor({ state: 'attached' })
  const points = await page.locator('.trend .sr-only p').allTextContents()
  const values = await page.locator('.metric strong').allTextContents()
  if (points.length !== 12 || values[1] !== '892' || values[3] !== '610')
    throw Error('Unexpected demonstration series')
  const rows = points.map((text) => text.match(/\d+/g).map(Number))
  const curve = (i) => rows.map((r, n) => [5 + n * 42, 160 - (r[i] / 900) * 150].join(',')).join(' ')
  await page.addStyleTag({
    content: `
  body{width:1200px;height:630px;overflow:hidden;background:#142555;color:#fff;display:grid;grid-template-columns:525px 1fr;align-items:center;gap:20px;padding:0 66px;position:relative}
  body:before,body:after{position:absolute;content:'';width:840px;height:840px;top:-198px;right:-190px;border-radius:50%;border:1px solid #2c4982;box-shadow:0 0 0 82px #1a3365,0 0 0 83px #2c4982,0 0 0 164px #1a3365,0 0 0 165px #2c4982;z-index:-1;background:#1a3365}
  body:after{top:-90px;right:-56px;box-shadow:none;width:600px;height:600px}
  header{color:white;display:flex;align-items:center;gap:14px;font-size:27px;font-weight:680;letter-spacing:-1px}
  h1{color:white;font-weight:720;font-size:61px;line-height:1.07;letter-spacing:-2.7px;margin:54px 0 36px}
  h1 em{font-style:normal;color:#74e2c1}
  footer{color:#d6e2fb;font-size:21px;line-height:1.45;max-width:414px}
  article{color:#12254b;background:white;border-radius:26px;padding:34px 30px;box-shadow:0 20px 60px #07143150}
  h2{display:flex;font-size:22px;letter-spacing:-.6px;align-items:center;justify-content:space-between}
  h2 span{border-radius:8px;padding:6px 10px;font-size:14px;color:#2151be;background:#eef4ff;font-weight:640;letter-spacing:0}
  section{display:flex;gap:10px;margin:25px 0 18px}
  section div{background:#f2f6fd;border-radius:13px;padding:16px 14px;flex:1}
  section div:last-child{background:#e5f8f1;color:#075941}
  b{display:block;font-size:31px;letter-spacing:-1px}
  small{font-size:14px;font-weight:550;color:#4d6383}
  nav{display:flex;gap:25px;font-size:14px;font-weight:560}
  nav span:before{content:'';display:inline-block;vertical-align:middle;width:11px;height:11px;border-radius:3px;background:#215bec;margin-right:8px}
  nav span:last-child:before{background:#009568}
  aside{display:flex;justify-content:space-between;color:#5d7091;font-size:13px;margin-top:6px}
  `,
  })
  const html = `<div><header><img src="./favicon.svg" width="54" height="54" alt="">LMS</header>
  <h1>Graduate<br>Tracking &amp;<br><em>Placement</em><br>System</h1>
  <footer>Follow each student from enrollment to verified employment.</footer></div>
  <article><h2>Graduate outcomes<span>2026 demo</span></h2>
  <section><div><small>Graduated</small><b>${values[1]}</b></div><div><small>Placed</small><b>${values[3]}</b></div><div><small>Placement rate</small><b>${values[4]}</b></div></section>
  <nav><span>Graduates</span><span>Placements</span></nav>
  <svg width="100%" viewBox="0 0 472 162" fill="none">
  <path d="M5 32H467 M5 74H467 M5 116H467 M5 158H467" stroke="#d7e0ee" stroke-dasharray="4 4"/>
  ${['#215bec', '#009568'].map((c, i) => `<polyline points="${curve(i)}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/><circle cx="467" cy="${160 - rows[11][i] / 6}" r="5" fill="${c}"/>`).join('')}
  </svg><aside><span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Dec</span></aside></article>`
  await page.evaluate(async (text) => {
    document.body.innerHTML = text
    await document.fonts.ready
    await document.images[0].decode()
  }, html)
  await page.screenshot({ path: 'public/social-preview.png' })
  const png = await page.screenshot()
  const [icon, webp] = await page.evaluate(async (encoded) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = canvas.height = 180
    ctx.fillStyle = '#1D56DF'
    ctx.fillRect(0, 0, 180, 180)
    ctx.drawImage(document.images[0], 0, 0, 180, 180)
    const icon = canvas.toDataURL()
    const card = new Image()
    card.src = 'data:image/png;base64,' + encoded
    await card.decode()
    canvas.width = 1200
    canvas.height = 630
    ctx.drawImage(card, 0, 0)
    return [icon, canvas.toDataURL('image/webp', 0.94)]
  }, png.toString('base64'))
  for (const [file, data] of [
    ['apple-touch-icon.png', icon],
    ['social-preview.webp', webp],
  ])
    await writeFile('public/' + file, Buffer.from(data.split(',')[1], 'base64'))
} finally {
  await browser.close()
  server.httpServer.close()
}
