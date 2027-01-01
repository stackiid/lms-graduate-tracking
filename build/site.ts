import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'

/** Only a public origin and optional base path are accepted. */
export function siteRoot(input = 'https://lms.example.org/') {
  const url = new URL(input)
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^\/[A-Za-z0-9_./~-]*$/.test(url.pathname)
  )
    throw new Error('SITE_URL must be a public HTTPS URL without credentials, parameters or fragments.')
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url
}
export function siteFiles(value?: string): Plugin {
  const url = siteRoot(value)
  const base = url.pathname
  const files = {
    'sitemap.xml':
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' +
      url.href +
      '</loc></url>\n</urlset>\n',
    'robots.txt':
      'User-agent: *\nAllow: /\nDisallow: ' + base + '404.html\nSitemap: ' + url.href + 'sitemap.xml\n',
    '404.html': readFileSync(new URL('./not-found.html', import.meta.url), 'utf8').replaceAll(
      '__BASE__',
      base
    ),
  }
  return {
    name: 'lms-public-files',
    transformIndexHtml(html) {
      return html.replaceAll('__PUBLIC_ROOT__', url.href)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0].slice(1) ?? ''
        if (!Object.hasOwn(files, name)) return next()
        res.setHeader(
          'Content-Type',
          name.endsWith('.html')
            ? 'text/html; charset=utf-8'
            : name.endsWith('.xml')
              ? 'application/xml'
              : 'text/plain'
        )
        res.end(files[name as keyof typeof files])
      })
    },
    // Vite preview otherwise falls back to index.html for every unknown request.
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0] ?? '/'
        if (
          !req.headers.accept?.includes('text/html') ||
          [
            '/',
            '/index.html',
            '/404.html',
            '/robots.txt',
            '/sitemap.xml',
            '/favicon.svg',
            '/apple-touch-icon.png',
            '/social-preview.png',
            '/social-preview.webp',
          ].includes(pathname) ||
          pathname.startsWith('/assets/') ||
          pathname.startsWith('/licenses/')
        )
          return next()
        res.statusCode = 404
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(files['404.html'])
      })
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(files))
        this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
