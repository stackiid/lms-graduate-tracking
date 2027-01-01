// Render the original illustration and live type at the final share dimensions.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

async function inline(file, mime) {
  return 'data:' + mime + ';base64,' + (await readFile(file)).toString('base64')
}

const [mark, artwork, font] = await Promise.all([
  inline('public/favicon.svg', 'image/svg+xml'),
  inline('scripts/graduate-placement.png', 'image/png'),
  inline('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'font/woff2'),
])
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="UTF-8">
  <style>
  @font-face{font-family:Inter;src:url(${font}) format('woff2');font-weight:100 900}
  *{box-sizing:border-box}
  body{position:relative;margin:0;width:1200px;height:630px;overflow:hidden;color:#0d2345;font-family:Inter,sans-serif;
       background:linear-gradient(110deg,#fff 8%,#f4faff 56%,#d6edff)}
  main{position:absolute;left:74px;top:71px;z-index:2}
  header{display:flex;align-items:center;gap:14px;font-size:32px;font-weight:760;letter-spacing:-1.5px}
  h1{font-size:68px;font-weight:740;line-height:1.05;letter-spacing:-3.65px;margin:79px 0 24px}
  h1 span{display:block;color:#1254cc}
  p{font-size:25px;font-weight:465;line-height:1.42;letter-spacing:-.68px;color:#354c68;margin:0}
  .art{position:absolute;width:505px;top:60px;right:45px;z-index:1;filter:drop-shadow(0 16px 14px #17447020)}
  .ripple{position:absolute;width:640px;height:640px;border:1px solid #abcff080;border-radius:50%;right:-110px;top:0;box-shadow:0 0 0 55px #ebf6ff50,0 0 0 56px #abd0f075,0 0 0 119px #ebf6ff40,0 0 0 120px #abd0f060}
  .shadow{position:absolute;width:445px;height:44px;bottom:62px;right:74px;background:#0b407b40;filter:blur(17px);border-radius:50%}
  footer{display:flex;align-items:center;gap:12px;margin-top:61px;color:#1a4463;font-size:16px;font-weight:620;letter-spacing:-.3px}
  footer b{font-weight:560;color:#406183;margin-right:8px}
  footer span{display:flex;align-items:center;gap:7px}
  footer span:before{content:'';width:9px;height:9px;display:inline-block;border-radius:50%;background:#059671}
  footer i{width:32px;height:2px;background:#87cbb9}
  </style></head>
  <body>
    <div class="ripple"></div><div class="shadow"></div>
    <img src="${artwork}" class="art" alt="Graduation cap on a work briefcase with a check mark">
    <main>
      <header><img src="${mark}" width="51" height="51" alt="">LMS</header>
      <h1>Graduate Tracking<span>&amp; Placement</span></h1>
      <p>Follow each student from enrollment<br>to verified employment.</p>
      <footer><b>Retention checks</b><span>30 days</span><i></i><span>90 days</span><i></i><span>180 days</span></footer>
    </main>
  </body></html>`)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(Array.from(document.images, (img) => img.decode()))
    if (!document.fonts.check('740 68px Inter')) throw Error('Missing Inter font')
  })
  const png = await page.screenshot({ path: 'public/social-preview.png', scale: 'device' })
  const webp = await page.evaluate(async (data) => {
    const card = new Image()
    card.src = 'data:image/png;base64,' + data
    await card.decode()
    const canvas = document.createElement('canvas')
    canvas.width = card.naturalWidth
    canvas.height = card.naturalHeight
    canvas.getContext('2d').drawImage(card, 0, 0)
    return canvas.toDataURL('image/webp', 0.97)
  }, png.toString('base64'))
  await writeFile('public/social-preview.webp', Buffer.from(webp.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
