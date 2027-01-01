import { describe, expect, it } from 'vitest'
import { createCloudSync, type Doc, type Meta } from './cloud-sync.ts'
import { handle } from '../../api/_sync-core.js'

// The account's side: the real rule (api/_sync-core.js) over a Map.
function server() {
  const rows = new Map<string, any>()
  let down = false
  const store = {
    async get(uid: string) { return rows.get(uid) || null },
    async put(uid: string, baseRev: number, doc: any) {
      if ((rows.get(uid)?.rev || 0) !== baseRev) return null
      rows.set(uid, JSON.parse(JSON.stringify({ rev: baseRev + 1, ...doc })))
      return baseRev + 1
    },
  }
  return {
    rows, wipe: () => rows.clear(), setDown: (v: boolean) => { down = v },
    as: (uid: () => string) => async (method: 'GET' | 'PUT', o: any = {}) => {
      if (down) throw new Error('unreachable')
      const r = await handle({ store, uid: uid(), method, head: !!o.head, body: o.body && JSON.parse(JSON.stringify(o.body)) })
      return { status: r.status, body: JSON.parse(JSON.stringify(r.body)) }
    },
  }
}

// A device: its data is a set of workout ids, merged by union (the stores' own merges are tested
// where they live). Storage is the browser's: shared by whoever signs in on it.
function device(srv: ReturnType<typeof server>) {
  let items: string[] = []
  let meta: Meta | null = null
  const stashed = new Map<string, Doc>()
  let who = ''
  const doc = (): Doc => ({ state: { workouts: items.map(id => ({ id })), routines: [], unit: 'kg' }, clients: { list: [], gone: {} } })
  const ids = (d: Doc) => ((d.state as any)?.workouts || []).map((w: any) => w.id) as string[]
  const sync = createCloudSync({
    request: srv.as(() => who),
    read: doc,
    apply: (remote, replace) => { items = replace ? ids(remote) : [...new Set([...items, ...ids(remote)])]; },
    reset: () => { items = [] },
    meta: { get: () => meta, set: m => { meta = m } },
    stash: { take: uid => { const d = stashed.get(uid) || null; stashed.delete(uid); return d }, put: (uid, d) => { stashed.set(uid, d) } },
  })
  return {
    signIn(uid: string) { who = uid; sync.begin(uid) },
    add(id: string) { items = [...items, id]; sync.touched() },
    remove(id: string) { items = items.filter(x => x !== id); sync.touched() },
    sync: () => sync.sync(),
    get items() { return [...items].sort() },
    get meta() { return meta },
  }
}

describe('the account sync', () => {
  it('sends what a device already had on its first sign-in', async () => {
    const srv = server(), a = device(srv)
    a.add('w1')
    a.signIn('u1')
    expect(await a.sync()).toBe('synced')
    expect(srv.rows.get('u1').state.workouts).toEqual([{ id: 'w1' }])
    expect(a.meta).toEqual({ uid: 'u1', rev: 1, dirty: false })
  })

  it('gives a second device the account\'s copy, and each the other\'s changes', async () => {
    const srv = server(), a = device(srv), b = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    b.signIn('u1'); await b.sync()
    expect(b.items).toEqual(['w1'])
    b.add('w2'); await b.sync()
    await a.sync()
    expect(a.items).toEqual(['w1', 'w2'])
  })

  it('takes a deletion made elsewhere when this device changed nothing', async () => {
    const srv = server(), a = device(srv), b = device(srv)
    a.signIn('u1'); a.add('w1'); a.add('w2'); await a.sync()
    b.signIn('u1'); await b.sync()
    await a.sync()   // b's first sign-in wrote a revision of its own: a catches up before it edits
    a.remove('w1'); await a.sync()
    await b.sync()
    expect(b.items).toEqual(['w2'])
  })

  it('merges when both changed, and neither loses its change', async () => {
    const srv = server(), a = device(srv), b = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    b.signIn('u1'); await b.sync(); await b.sync()
    a.add('fromA'); b.add('fromB')
    await a.sync(); await b.sync(); await a.sync()
    expect(a.items).toEqual(['fromA', 'fromB', 'w1'])
    expect(b.items).toEqual(['fromA', 'fromB', 'w1'])
  })

  it('keeps a change made offline and sends it once the server is back', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    srv.setDown(true)
    a.add('w2')
    expect(await a.sync()).toBe('offline')
    expect(a.meta!.dirty).toBe(true)
    srv.setDown(false)
    expect(await a.sync()).toBe('synced')
    expect(srv.rows.get('u1').state.workouts).toHaveLength(2)
  })

  it('asks for the revision only while nothing changed', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    const rev = srv.rows.get('u1').rev
    await a.sync(); await a.sync()
    expect(srv.rows.get('u1').rev).toBe(rev)
  })

  it('keeps two accounts on one browser apart', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('mine'); await a.sync()
    a.signIn('u2')
    expect(a.items).toEqual([])
    a.add('theirs'); await a.sync()
    a.signIn('u1'); await a.sync()
    expect(a.items).toEqual(['mine'])
    expect(srv.rows.get('u2').state.workouts).toEqual([{ id: 'theirs' }])
    expect(srv.rows.get('u1').state.workouts).toEqual([{ id: 'mine' }])
  })

  it('puts unsent changes aside when someone else signs in, and gives them back', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    srv.setDown(true)
    a.add('unsent'); await a.sync()
    a.signIn('u2')
    expect(a.items).toEqual([])
    srv.setDown(false)
    await a.sync()
    a.signIn('u1'); await a.sync()
    expect(a.items).toEqual(['unsent', 'w1'])
    expect(srv.rows.get('u1').state.workouts).toHaveLength(2)
    expect(srv.rows.get('u2')).toBeUndefined()
  })

  it('gives an account that lost its copy this device\'s again', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('w1'); await a.sync()
    srv.wipe()
    await a.sync()
    expect(srv.rows.get('u1').state.workouts).toEqual([{ id: 'w1' }])
  })

  it('sends a change made while a send was on its way', async () => {
    const srv = server(), a = device(srv)
    a.signIn('u1'); a.add('w1')
    const first = a.sync()
    a.add('w2')
    await first
    await a.sync()
    expect(srv.rows.get('u1').state.workouts).toHaveLength(2)
    expect(a.meta!.dirty).toBe(false)
  })
})
