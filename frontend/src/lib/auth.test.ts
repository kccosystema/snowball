import { describe, expect, it } from 'vitest'
import { AUTH, gateState, isAdmin } from './auth.ts'

const s = (o: Partial<Parameters<typeof gateState>[0]>) => gateState({ loaded: false, signedIn: false, seen: false, offline: false, slow: false, ...o })

describe('the sign-in gate', () => {
  it('is off in a build without a key', () => { expect(AUTH).toBe(false) })

  it('opens the app signed in and the welcome screen signed out', () => {
    expect(s({ loaded: true, signedIn: true })).toBe('app')
    expect(s({ loaded: true })).toBe('welcome')
    expect(s({ loaded: true, seen: true, offline: true })).toBe('welcome')   // Clerk said signed out: that stands
  })

  it('waits for Clerk, but not a signed-in browser that is offline or kept waiting', () => {
    expect(s({})).toBe('wait')
    expect(s({ seen: true })).toBe('wait')
    expect(s({ seen: true, offline: true })).toBe('app')
    expect(s({ seen: true, slow: true })).toBe('app')
    expect(s({ offline: true, slow: true })).toBe('wait')                    // never signed in here: no way past
  })
})

describe('who is an admin', () => {
  it('only an account whose public metadata carries the admin role', () => {
    expect(isAdmin({ role: 'admin' })).toBe(true)
    expect(isAdmin({ role: 'member' })).toBe(false)
    expect(isAdmin({ role: ['admin'] })).toBe(false)
    expect(isAdmin({})).toBe(false)
    expect(isAdmin(null)).toBe(false)
    expect(isAdmin('admin')).toBe(false)
  })
})
