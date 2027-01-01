import { describe, expect, it } from 'vitest'
import crypto from 'node:crypto'
import { docError, handle } from './_sync-core.js'
import { userOf } from './_auth.js'

function memory() {
  const rows = new Map()
  return {
    async get(uid) { return rows.get(uid) || null },
    async put(uid, baseRev, doc) {
      const cur = rows.get(uid)
      if ((cur?.rev || 0) !== baseRev) return null
      rows.set(uid, { rev: baseRev + 1, ...doc })
      return baseRev + 1
    },
  }
}
const state = n => ({ workouts: Array.from({ length: n }, (_, i) => ({ id: 'w' + i })), routines: [] })

describe('the account document', () => {
  it('refuses a caller that is not signed in', async () => {
    expect((await handle({ store: memory(), uid: null, method: 'GET' })).status).toBe(401)
  })

  it('starts at revision 0 and counts up with every write', async () => {
    const store = memory()
    expect((await handle({ store, uid: 'a', method: 'GET' })).body).toEqual({ rev: 0, state: null, clients: null })
    expect((await handle({ store, uid: 'a', method: 'PUT', body: { baseRev: 0, state: state(1) } })).body).toEqual({ rev: 1 })
    expect((await handle({ store, uid: 'a', method: 'PUT', body: { baseRev: 1, state: state(2), clients: { list: [] } } })).body).toEqual({ rev: 2 })
    expect((await handle({ store, uid: 'a', method: 'GET', head: true })).body).toEqual({ rev: 2 })
    expect((await handle({ store, uid: 'a', method: 'GET' })).body.state.workouts).toHaveLength(2)
  })

  it('answers a write over an unseen one with 409 and the current document', async () => {
    const store = memory()
    await handle({ store, uid: 'a', method: 'PUT', body: { baseRev: 0, state: state(1) } })
    const late = await handle({ store, uid: 'a', method: 'PUT', body: { baseRev: 0, state: state(5) } })
    expect(late.status).toBe(409)
    expect(late.body).toMatchObject({ rev: 1 })
    expect(late.body.state.workouts).toHaveLength(1)
  })

  it('keeps every account to its own row', async () => {
    const store = memory()
    await handle({ store, uid: 'a', method: 'PUT', body: { baseRev: 0, state: state(3) } })
    expect((await handle({ store, uid: 'b', method: 'GET' })).body.rev).toBe(0)
  })

  it('stores nothing that is not a profile', () => {
    expect(docError({ baseRev: 0, state: {} })).toBe('state required')
    expect(docError({ baseRev: 0, state: { workouts: 'x' } })).toBe('invalid state')
    expect(docError({ state: state(1) })).toBe('baseRev required')
    expect(docError({ baseRev: 0, state: state(1), clients: [] })).toBe('invalid clients')
    expect(docError({ baseRev: 0, state: state(1) })).toBe(null)
  })
})

describe('the sign-in token', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
  const issuer = 'https://clerk.test'
  const jwks = { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] }
  const fetchImpl = async () => ({ ok: true, json: async () => jwks })
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url')
  const token = (claims, { kid = 'k1', key = privateKey } = {}) => {
    const body = enc({ alg: 'RS256', kid, typ: 'JWT' }) + '.' + enc(claims)
    return 'Bearer ' + body + '.' + crypto.sign('RSA-SHA256', Buffer.from(body), key).toString('base64url')
  }
  const now = 1_800_000_000_000
  const good = { iss: issuer, sub: 'user_1', exp: now / 1000 + 60 }
  const who = (t, o = {}) => userOf(t, { issuer, fetchImpl, now, ...o })

  it('names the user of a token Clerk signed', async () => { expect(await who(token(good))).toBe('user_1') })
  it('refuses an expired one, another issuer, another key and no token', async () => {
    expect(await who(token({ ...good, exp: now / 1000 - 60 }))).toBe(null)
    expect(await who(token({ ...good, iss: 'https://elsewhere.test' }))).toBe(null)
    const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey
    expect(await who(token(good, { key: other }))).toBe(null)
    expect(await who(token(good, { kid: 'unknown' }))).toBe(null)
    expect(await who('')).toBe(null)
    expect(await who('Bearer a.b.c')).toBe(null)
  })
})
