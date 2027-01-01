// Keeps this device's data and the signed-in account's copy the same (this fork; the server side
// is api/sync.js). The account holds one document with a revision. This device remembers the
// revision it last matched and whether it has changed anything since:
//
//   nothing changed here, same revision there    nothing to do
//   nothing changed here, a newer one there      take theirs
//   changed here, same revision there            send ours
//   changed on both                              merge theirs into ours, send the result
//
// A send names the revision it was built on; if another device got there first the server answers
// 409 with its document and the last case runs again. So no device overwrites what it has not seen.
//
// One browser, several accounts: the data here belongs to whoever synced last. When someone else
// signs in, it is put aside if it had changes the server never got (and taken back when its owner
// returns), and the newcomer starts from their own account's copy.
//
// Everything that touches the stores, the network or storage is handed in (components/CloudSync.jsx),
// so the rules here are tested with two pretend devices and the real server rule.
export interface Doc { state: unknown; clients: unknown }
export interface Remote extends Doc { rev: number }
export interface Meta { uid: string; rev: number; dirty: boolean }
export type Status = 'syncing' | 'synced' | 'offline' | 'off' | 'signed-out' | 'error'

export interface Deps {
  /** One exchange with /api/sync. Throws when the server cannot be reached. */
  request(method: 'GET' | 'PUT', opts?: { head?: boolean; body?: unknown }): Promise<{ status: number; body: any }>
  /** This device's copy as it goes to the account. */
  read(): Doc
  /** Lays the account's copy over this device's: merged in, or in its place. */
  apply(remote: Doc, replace: boolean): void
  /** This device back to an empty profile. */
  reset(): void
  meta: { get(): Meta | null; set(m: Meta): void }
  stash: { take(uid: string): Doc | null; put(uid: string, doc: Doc): void }
  status?(s: Status): void
}

const TRIES = 4

export function createCloudSync(deps: Deps) {
  let edits = 0
  let quiet = false
  let running: Promise<Status> | null = null
  let again = false
  let uid = ''

  const silently = (fn: () => void) => { quiet = true; try { fn() } finally { quiet = false } }

  /** Whose data this is from now on. Call once per sign-in, before the first sync. */
  function begin(user: string) {
    uid = user
    const m = deps.meta.get()
    if (!m) { deps.meta.set({ uid, rev: 0, dirty: true }); return }   // what is here is theirs now: it goes up
    if (m.uid === uid) return
    if (m.dirty) deps.stash.put(m.uid, deps.read())
    const mine = deps.stash.take(uid)
    silently(() => { deps.reset(); if (mine) deps.apply(mine, true) })
    deps.meta.set({ uid, rev: 0, dirty: !!mine })
  }

  /** Something changed on this device. */
  function touched() {
    if (quiet || !uid) return
    edits++
    const m = deps.meta.get()
    if (m && m.uid === uid && !m.dirty) deps.meta.set({ ...m, dirty: true })
  }

  const refused = (status: number, body: any): Status | null =>
    status === 401 ? 'signed-out' : status === 503 && body?.code === 'no-database' ? 'off' : status >= 400 ? 'error' : null

  async function once(): Promise<Status> {
    let m = deps.meta.get()
    if (!uid || !m || m.uid !== uid) return 'error'
    if (!m.dirty && m.rev > 0) {
      const h = await deps.request('GET', { head: true })
      const no = refused(h.status, h.body)
      if (no) return no
      if (h.body.rev === m.rev) return 'synced'
    }
    const got = await deps.request('GET')
    const no = refused(got.status, got.body)
    if (no) return no
    let remote: Remote = got.body
    for (let i = 0; i < TRIES; i++) {
      m = deps.meta.get()!
      // An account that lost its copy (a database started over) gets this device's again.
      const dirty = m.dirty || (remote.rev === 0 && m.rev > 0)
      if (remote.rev > 0 && remote.rev !== m.rev) silently(() => deps.apply(remote, !dirty))
      if (!dirty) { deps.meta.set({ uid, rev: remote.rev, dirty: false }); return 'synced' }
      const before = edits
      const put = await deps.request('PUT', { body: { baseRev: remote.rev, ...deps.read() } })
      if (put.status === 200) {
        const more = edits !== before
        deps.meta.set({ uid, rev: put.body.rev, dirty: more })
        if (more) again = true
        return 'synced'
      }
      if (put.status !== 409) return refused(put.status, put.body) || 'error'
      remote = put.body
      deps.meta.set({ uid, rev: -1, dirty: true })   // no longer on any revision until the merge is sent
    }
    return 'error'
  }

  /** Brings the two copies together. Calls while one is running are folded into one more run. */
  function sync(): Promise<Status> {
    if (running) { again = true; return running }
    running = (async () => {
      let s: Status
      do {
        again = false
        deps.status?.('syncing')
        try { s = await once() } catch { s = 'offline' }
      } while (again && s === 'synced')
      deps.status?.(s)
      return s
    })().finally(() => { running = null })
    return running
  }

  return { begin, touched, sync }
}
