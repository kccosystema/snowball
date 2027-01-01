// The rule of the account's document (api/sync.js serves it): one row per user with a revision.
// A device sends the revision it last saw; if another device wrote in between it gets 409 with
// the current document, merges (frontend lib/cloud-sync.ts) and sends again. So no write ever
// silently replaces one it has not seen.
//
// `store` is the database behind it (api/_db.js; a Map in the tests):
//   get(uid)                      -> { rev, state, clients } | null
//   put(uid, baseRev, doc)        -> the new rev, or null when baseRev is not the stored rev
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const list = v => v == null || Array.isArray(v)

/** What a body must look like to be stored; the reason when it does not. */
export function docError(body) {
  if (!isObj(body)) return 'body required'
  if (!Number.isInteger(body.baseRev) || body.baseRev < 0) return 'baseRev required'
  if (!isObj(body.state) || !Object.keys(body.state).length) return 'state required'
  if (!list(body.state.workouts) || !list(body.state.routines)) return 'invalid state'
  if (body.clients != null && !isObj(body.clients)) return 'invalid clients'
  return null
}

const empty = { rev: 0, state: null, clients: null }

export async function handle({ store, uid, method, head, body }) {
  if (!uid) return { status: 401, body: { error: 'not signed in' } }
  if (method === 'GET') {
    const cur = (await store.get(uid)) || empty
    return { status: 200, body: head ? { rev: cur.rev } : cur }
  }
  if (method === 'PUT') {
    const bad = docError(body)
    if (bad) return { status: 400, body: { error: bad } }
    const rev = await store.put(uid, body.baseRev, { state: body.state, clients: body.clients ?? null })
    if (rev == null) return { status: 409, body: { error: 'conflict', ...((await store.get(uid)) || empty) } }
    return { status: 200, body: { rev } }
  }
  return { status: 405, body: { error: 'method not allowed' } }
}
