import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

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
    throw new Error('SITE_URL must be a public HTTPS URL without credentials, parameters or fragments.')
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

function gitOrigin() {
  if (!existsSync('.git')) return ''
  try {
    return execFileSync('git', ['config', '--get', 'remote.origin.url'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

export type Hosting = {
  canonical?: URL
  base: string
  preview: boolean
}
export function resolveHosting(
  env: Record<string, string | undefined>,
  getOrigin: () => string = gitOrigin
): Hosting {
  const netlify = env.NETLIFY === 'true'
  const source = env.GITHUB_REPOSITORY || env.REPOSITORY_URL
  const github = source ? pagesRoot(source) : undefined
  const canonical = github ?? (env.SITE_URL ? siteRoot(env.SITE_URL) : pagesRoot(getOrigin()))
  if (!canonical && (netlify || env.GITHUB_ACTIONS === 'true')) {
    throw Error(
      'Cannot identify the GitHub Pages address. Link the GitHub repository or set SITE_URL to its Pages URL.'
    )
  }
  const preview = env.LMS_PREVIEW === 'true'
  return { canonical, base: netlify ? '/' : (canonical?.pathname ?? '/'), preview }
}
