import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const source = await readFile('scripts/social-artwork.png', 'base64')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  const cards = await page.evaluate(async (source) => {
    const art = new Image()
    art.src = 'data:image/png;base64,' + source
    await art.decode()
    const w = art.naturalWidth
    const h = art.naturalHeight

    function render(width, height, format) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { alpha: false })
      ctx.imageSmoothingQuality = 'high'
      const scaledHeight = Math.round((h * width) / w)
      const top = Math.floor((height - scaledHeight) / 2)
      if (scaledHeight >= height) {
        ctx.drawImage(art, 0, top, width, scaledHeight)
      } else {
        // Only extend the outer, empty bands of sky and floor for the taller card.
        const edge = Math.round(h * 0.03)
        const band = Math.round((edge * width) / w)
        const bottom = top + scaledHeight - band
        ctx.drawImage(art, 0, 0, w, edge, 0, 0, width, top + band)
        ctx.drawImage(art, 0, edge, w, h - 2 * edge, 0, top + band, width, scaledHeight - 2 * band)
        ctx.drawImage(art, 0, h - edge, w, edge, 0, bottom, width, height - bottom)
      }
      return canvas.toDataURL('image/' + format, 0.96).split(',')[1]
    }

    return {
      'social-preview.png': render(2400, 1260, 'png'),
      'social-preview-1280x640.png': render(1280, 640, 'png'),
      'social-preview.webp': render(1000, 658, 'webp'),
    }
  }, source)

  for (const [file, data] of Object.entries(cards)) {
    await writeFile('public/' + file, Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
