export function siteRoot(input: string) {
  const url = new URL(input)
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^\/[A-Za-z0-9_./~-]*$/.test(url.pathname)
  )
    throw new Error(
      'The site address must be a public HTTPS URL without credentials, parameters or fragments.'
    )
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url
}

/** Accept GitHub's owner/name slug, HTTPS clone URLs, and SSH remotes.
 * Only the owner and repository name are allowed into the public output. */
export function pagesRoot(source: string) {
  let slug = source.trim()
  if (/^(https|ssh):\/\//i.test(slug)) {
    let url: URL
    try {
      url = new URL(slug)
    } catch {
      return undefined
    }
    if (url.hostname.toLowerCase() !== 'github.com') return undefined
    slug = url.pathname.slice(1)
  } else {
    slug = slug.replace(/^git@github\.com:/i, '')
  }
  const match = /^([a-z\d](?:[a-z\d-]*[a-z\d])?)\/([a-z\d_.-]+)\/?$/i.exec(slug)
  if (!match) return undefined
  const owner = match[1].toLowerCase()
  const name = match[2].replace(/\.git$/i, '')
  if (!name || /^\.+$/.test(name)) return undefined
  const host = owner + '.github.io'
  return new URL('https://' + host + '/' + (name.toLowerCase() === host ? '' : name + '/'))
}

export type Hosting = {
  canonical: URL
  base: string
  preview: boolean
}

// A mirror can change where files are served, but all shares point to the public site.
export function resolveHosting(env: Record<string, string | undefined>): Hosting {
  const canonical = siteRoot('https://lms-graduate-tracking.vercel.app/')
  const pages = env.GITHUB_ACTIONS === 'true' && env.NETLIFY !== 'true' && env.VERCEL !== '1'
  const base = pages ? pagesRoot(env.GITHUB_REPOSITORY ?? '')?.pathname : '/'
  if (!base) throw Error('GitHub Pages requires a valid GITHUB_REPOSITORY.')
  const preview = env.LMS_PREVIEW === 'true' || env.VERCEL_ENV === 'preview'
  return { canonical, base, preview }
}
