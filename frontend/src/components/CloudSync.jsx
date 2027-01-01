// Runs the account sync (lib/cloud-sync.ts has the rules) while someone is signed in: it hands the
// rules the two stores, the browser's storage and the network, and says when to sync: at sign-in,
// a moment after every change, when the app comes back to the front or online, and once a minute.
// Draws nothing.
import { useEffect } from 'react'
import { useAuth } from '@clerk/react'
import { useStore } from '../store/useStore.js'
import { useClients } from '../store/useClients.js'
import { useCloud } from '../store/useCloud.js'
import { createCloudSync } from '../lib/cloud-sync.ts'

const META_KEY = 'hugeaf_cloud'
const STASH_KEY = 'hugeaf_cloud_stash_'
const AFTER_EDIT_MS = 2500
const POLL_MS = 60000

const readJson = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export default function CloudSync() {
  const { userId, getToken } = useAuth()
  useEffect(() => {
    if (!userId) return
    const cloud = createCloudSync({
      async request(method, { head, body } = {}) {
        const token = await getToken()
        if (!token) return { status: 401, body: {} }
        const r = await fetch('/api/sync' + (head ? '?head=1' : ''), {
          method, cache: 'no-store',
          headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
          body: body ? JSON.stringify(body) : undefined,
        })
        // Anything that is not the API's own JSON (a missing route, an error page) is an error, not a document.
        let json = null
        try { json = await r.json() } catch { /* not JSON */ }
        return json ? { status: r.status, body: json } : { status: r.ok ? 500 : r.status, body: {} }
      },
      read() {
        // A workout running here lives on this device only.
        const { active, ...state } = useStore.getState().S
        const { clients, gone } = useClients.getState()
        return { state, clients: { list: clients, gone } }
      },
      apply(remote, replace) {
        if (remote.state || replace) useStore.getState().adoptCloud(remote.state, { replace })
        if (remote.clients || replace) useClients.getState().adoptCloud(remote.clients, { replace })
      },
      reset() {
        useStore.getState().adoptCloud(null, { replace: true })
        useClients.getState().adoptCloud(null, { replace: true })
      },
      meta: { get: () => readJson(META_KEY), set: m => { writeJson(META_KEY, m) } },
      stash: {
        take(uid) { const d = readJson(STASH_KEY + uid); try { localStorage.removeItem(STASH_KEY + uid) } catch { /* nothing to remove */ } return d },
        put(uid, doc) { writeJson(STASH_KEY + uid, doc) },
      },
      status: status => useCloud.setState(status === 'synced' ? { status, at: Date.now() } : { status }),
    })

    cloud.begin(userId)
    let tm = null
    const soon = () => { clearTimeout(tm); tm = setTimeout(() => cloud.sync(), AFTER_EDIT_MS) }
    const edited = () => { cloud.touched(); soon() }
    const offS = useStore.subscribe((s, p) => { if (s.S !== p.S) edited() })
    const offC = useClients.subscribe((s, p) => { if (s.clients !== p.clients || s.gone !== p.gone) edited() })
    const now = () => { if (document.visibilityState !== 'hidden') cloud.sync() }
    document.addEventListener('visibilitychange', now)
    addEventListener('online', now)
    // A change still waiting when the page is put away goes out at once.
    const leaving = () => { if (tm) { clearTimeout(tm); tm = null; cloud.sync() } }
    addEventListener('pagehide', leaving)
    const poll = setInterval(now, POLL_MS)
    cloud.sync()
    return () => {
      offS(); offC(); clearTimeout(tm); clearInterval(poll)
      document.removeEventListener('visibilitychange', now); removeEventListener('online', now); removeEventListener('pagehide', leaving)
    }
  }, [userId, getToken])
  return null
}
