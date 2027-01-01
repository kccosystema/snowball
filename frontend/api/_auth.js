// Who is calling: the Clerk session token in the Authorization header, checked against the
// instance's public keys (its JWKS). No secret key is needed or used: a token is only accepted
// when Clerk signed it, it has not expired and it was issued by our instance.
import crypto from 'node:crypto'

const b64 = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')
const KEYS_TTL_MS = 60 * 60 * 1000
let cache = { at: 0, issuer: '', keys: [] }

async function keysOf(issuer, fetchImpl, fresh) {
  if (!fresh && cache.issuer === issuer && Date.now() - cache.at < KEYS_TTL_MS) return cache.keys
  const r = await fetchImpl(issuer + '/.well-known/jwks.json')
  if (!r.ok) throw new Error('jwks ' + r.status)
  const keys = (await r.json()).keys || []
  cache = { at: Date.now(), issuer, keys }
  return keys
}

/**
 * The user id (`sub`) a valid token names, or null. `now` in ms. A key id the cached set does
 * not know is looked up once more, since Clerk rotates its keys.
 */
export async function userOf(authorization, { issuer, fetchImpl = fetch, now = Date.now() } = {}) {
  const m = /^Bearer\s+([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(authorization || '')
  if (!m || !issuer) return null
  let head, claims
  try { head = JSON.parse(b64(m[1])); claims = JSON.parse(b64(m[2])) } catch { return null }
  if (head.alg !== 'RS256' || !head.kid) return null
  let jwk = (await keysOf(issuer, fetchImpl, false)).find(k => k.kid === head.kid)
  if (!jwk) jwk = (await keysOf(issuer, fetchImpl, true)).find(k => k.kid === head.kid)
  if (!jwk) return null
  let ok = false
  try { ok = crypto.verify('RSA-SHA256', Buffer.from(m[1] + '.' + m[2]), crypto.createPublicKey({ key: jwk, format: 'jwk' }), b64(m[3])) } catch { return null }
  if (!ok) return null
  const s = now / 1000, skew = 10
  if (claims.iss !== issuer || typeof claims.sub !== 'string' || !claims.sub) return null
  if (typeof claims.exp !== 'number' || claims.exp < s - skew) return null
  if (typeof claims.nbf === 'number' && claims.nbf > s + skew) return null
  return claims.sub
}
