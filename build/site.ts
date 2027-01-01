import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import type { Hosting } from './repository'

export function publicFiles({ canonical, base }: Hosting) {
  const url = canonical?.href
  return {
    'sitemap.xml':
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      (url ? '  <url><loc>' + url + '</loc></url>\n' : '') +
      '</urlset>\n',
    'robots.txt':
      'User-agent: *\nAllow: /\nDisallow: ' +
      base +
      '404.html\n' +
      (url ? 'Sitemap: ' + url + 'sitemap.xml\n' : ''),
    '404.html': readFileSync(new URL('./not-found.html', import.meta.url), 'utf8').replaceAll(
      '__BASE__',
      base
    ),
  }
}

export function publicHead(html: string, { canonical, preview }: Hosting) {
  // An unlinked local checkout has no public identity. Keep its assets relative.
  if (!canonical)
    html = html.replace(/<link\s+rel="canonical"[^>]*>|<meta\s+property="og:url"[^>]*>/g, '')
  if (preview)
    html = html.replace(
      'name="robots" content="index,follow"',
      'name="robots" content="noindex,nofollow"'
    )
  return html.replaceAll('__PUBLIC_ROOT__', canonical?.href ?? './')
}

export function siteFiles(hosting: Hosting): Plugin {
  const files = publicFiles(hosting)
  // Vite serves a local preview at the origin, including when 404 links point into a project directory.
  function stripPrefix(url: string) {
    const base = hosting.base
    return base !== '/' && url.startsWith(base) ? '/' + url.slice(base.length) : url
  }
  return {
    name: 'lms-public-files',
    transformIndexHtml(html) {
      return publicHead(html, hosting)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url) req.url = stripPrefix(req.url)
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
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url) req.url = stripPrefix(req.url)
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
