import { describe, it, expect, vi, afterEach } from 'vitest'
import { siteRoot } from '../build/repository'
import { currentPage, descriptions, pages } from '../src/lib/pages'
import { parseCounters } from '../src/lib/privacy'
import { clearLoginLimit, throttle } from '../src/lib/submit'
import { validateLogin } from '../src/lib/loginSchema'

afterEach(() => vi.unstubAllGlobals())
describe('Public and private navigation', () => {
  it('normalizes HTTPS deployment directories and rejects unsafe site settings', () => {
    expect(siteRoot('https://school.example.edu/lms').href).toBe('https://school.example.edu/lms/')
    for (const value of [
      'http://school.example.edu',
      'https://x@example.org',
      'https://example.org/path?q=1',
      '/bad',
      'https://example.org/#test',
    ])
      expect(() => siteRoot(value)).toThrow()
  })
  it('uses static labels on every route and never exposes dynamic profile identifiers', () => {
    expect(currentPage('/dashboard/student/LMS-2026-0417', 'Admin')).toBe('student')
    expect(currentPage('/dashboard/student/LMS-2026-0417')).toBe('missing')
    expect(currentPage('/dashboard/__proto__', 'Admin')).toBe('missing')
    expect(Object.keys(pages).sort()).toEqual(Object.keys(descriptions).sort())
    expect(new Set(Object.values(descriptions)).size).toBe(Object.keys(pages).length)
  })
  it('drops unrecognized, invalid or malformed usage entries', () => {
    expect(parseCounters('{"student":1,"login":2,"settings":-4,"Alice":10,"users":"1"}')).toEqual({
      student: 1,
      login: 2,
    })
    expect(parseCounters('not-json')).toEqual({})
    expect(parseCounters(null)).toEqual({})
  })
})
describe('Form protections', () => {
  it('separates editing and login limits, expires entries and clears successful logins', () => {
    const cache = new Map()
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => cache.get(k),
      setItem: (k: string, v: string) => cache.set(k, v),
      removeItem: (k: string) => cache.delete(k),
    })
    for (let i = 0; i < 5; i++) throttle('sign-in', 200 + i)
    expect(() => throttle('sign-in', 500)).toThrow(/wait 30 seconds/)
    for (let i = 0; i < 20; i++) throttle('record', 500)
    expect(() => throttle('record', 501)).toThrow(/wait/)
    clearLoginLimit()
    expect(() => throttle('sign-in', 600)).not.toThrow()
    expect(() => throttle('record', 30500)).not.toThrow()
  })
  it('trims email and reports validation errors for both invalid fields', async () => {
    const options = { fields: {}, shouldUseNativeValidation: false }
    const valid = await validateLogin(
      { email: ' demo@example.org ', password: 'demo' },
      undefined,
      options
    )
    expect(valid.values).toEqual({ email: 'demo@example.org', password: 'demo' })
    const invalid = await validateLogin({ email: 'broken', password: '' }, undefined, options)
    expect(Object.keys(invalid.errors).sort()).toEqual(['email', 'password'])
  })
})
