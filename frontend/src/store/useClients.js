// Trainer mode's own store (lib/clients.ts has the rules): the trainer's clients and the workout
// being entered for one of them. Kept apart from the trainer's own profile (store/useStore.js) on
// purpose: a client's sessions never mix into the trainer's history, streak or progression, and
// this list is the part that moves to a database with accounts later.
//
// Saved to this browser only, under its own key, on every change.
import { create } from 'zustand'
import { cleanClientSet, cleanClients, cleanWorkout, mergeClientSets, mergeClients, withSession, withoutSession } from '../lib/clients.ts'
import { todayISO, uid } from '../lib/format.ts'
import { exampleClients, isExample } from '../lib/clients-example.ts'

export const CLIENTS_KEY = 'hugeaf_clients_v1'

function load() {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(CLIENTS_KEY) || 'null')
    return { clients: cleanClients(raw?.clients), gone: cleanClientSet({ gone: raw?.gone }).gone, draft: raw?.draft && typeof raw.draft === 'object' ? raw.draft : null }
  } catch { return { clients: [], gone: {}, draft: null } }
}
function save({ clients, gone, draft }) {
  try { globalThis.localStorage?.setItem(CLIENTS_KEY, JSON.stringify({ v: 1, clients, gone, draft })) } catch { /* storage full or off: the list still works for this visit */ }
}

export const useClients = create((set, get) => {
  const write = patch => { set(patch); save(get()) }
  // Every change of a client is timed (`u`) and a removal leaves its time in `gone`: what the
  // account's copy is merged by (lib/clients.ts mergeClientSets).
  const now = () => Date.now()
  const edit = (id, fn) => write({ clients: get().clients.map(c => (c.id === id ? { ...fn(c), u: now() } : c)) })
  return {
    ...load(),

    /** Adds a client and answers its id. */
    addClient(profile) {
      const c = { id: uid(), created: todayISO(), sessions: [], ...profile, u: now() }
      write({ clients: [...get().clients, c] })
      return c.id
    },
    updateClient(id, profile) { edit(id, c => ({ ...c, ...profile })) },
    /** Puts the example clients in (lib/clients-example.ts), replacing an earlier set of them. */
    loadExamples() { write({ clients: [...get().clients.filter(c => !isExample(c)), ...exampleClients().map(c => ({ ...c, u: now() }))] }) },
    /** Brings in the clients of a backup file (lib/clients.ts mergeClients). */
    importClients(list) {
      const incoming = cleanClients(list).map(c => ({ ...c, u: now() }))
      const gone = { ...get().gone }
      for (const c of incoming) delete gone[c.id]
      write({ clients: mergeClients(get().clients, incoming), gone })
    },
    /** The account's copy (lib/cloud-sync.ts): merged into this one, or in its place. */
    adoptCloud(remote, { replace = false } = {}) {
      const theirs = cleanClientSet(remote)
      const next = replace ? theirs : mergeClientSets({ list: get().clients, gone: get().gone }, theirs)
      const draft = get().draft
      write({ clients: next.list, gone: next.gone, draft: draft && next.list.some(c => c.id === draft.clientId) ? draft : null })
    },
    removeClient(id) { write({ clients: get().clients.filter(c => c.id !== id), gone: { ...get().gone, [id]: now() }, draft: get().draft?.clientId === id ? null : get().draft }) },

    /** Lays `patch` over the client's session on day `d`. */
    saveSession(id, d, patch) { edit(id, c => withSession(c, d, patch)) },
    removeSession(id, d) { edit(id, c => withoutSession(c, d)) },

    // The workout being entered: { clientId, d, entries, note }. Kept as it is typed, so a
    // reload or a phone call in the middle of a session loses nothing.
    startDraft(clientId, d = todayISO()) {
      const had = get().draft
      if (had && had.clientId === clientId && had.d === d) return
      const saved = get().clients.find(c => c.id === clientId)?.sessions.find(s => s.d === d)?.workout
      write({ draft: { clientId, d, entries: saved ? saved.entries.map(e => ({ ...e, sets: e.sets.map(s => ({ ...s })) })) : [], note: saved?.note || '' } })
    },
    editDraft(fn) { const d = get().draft; if (d) write({ draft: fn(d) }) },
    dropDraft() { write({ draft: null }) },
    /** Saves the draft into its client's session. Answers false when nothing was logged. */
    finishDraft() {
      const d = get().draft
      if (!d) return false
      const workout = cleanWorkout(d)
      if (!workout) return false
      set({ clients: get().clients.map(c => (c.id === d.clientId ? { ...withSession(c, d.d, { workout }), u: now() } : c)), draft: null })
      save(get())
      return true
    },
  }
})
