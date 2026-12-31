// Trainer mode's own store (lib/clients.ts has the rules): the trainer's clients and the workout
// being entered for one of them. Kept apart from the trainer's own profile (store/useStore.js) on
// purpose: a client's sessions never mix into the trainer's history, streak or progression, and
// this list is the part that moves to a database with accounts later.
//
// Saved to this browser only, under its own key, on every change.
import { create } from 'zustand'
import { cleanClients, cleanWorkout, mergeClients, withSession, withoutSession } from '../lib/clients.ts'
import { todayISO, uid } from '../lib/format.ts'
import { exampleClients, isExample } from '../lib/clients-example.ts'

export const CLIENTS_KEY = 'hugeaf_clients_v1'

function load() {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(CLIENTS_KEY) || 'null')
    return { clients: cleanClients(raw?.clients), draft: raw?.draft && typeof raw.draft === 'object' ? raw.draft : null }
  } catch { return { clients: [], draft: null } }
}
function save({ clients, draft }) {
  try { globalThis.localStorage?.setItem(CLIENTS_KEY, JSON.stringify({ v: 1, clients, draft })) } catch { /* storage full or off: the list still works for this visit */ }
}

export const useClients = create((set, get) => {
  const write = patch => { set(patch); save(get()) }
  const edit = (id, fn) => write({ clients: get().clients.map(c => (c.id === id ? fn(c) : c)) })
  return {
    ...load(),

    /** Adds a client and answers its id. */
    addClient(profile) {
      const c = { id: uid(), created: todayISO(), sessions: [], ...profile }
      write({ clients: [...get().clients, c] })
      return c.id
    },
    updateClient(id, profile) { edit(id, c => ({ ...c, ...profile })) },
    /** Puts the example clients in (lib/clients-example.ts), replacing an earlier set of them. */
    loadExamples() { write({ clients: [...get().clients.filter(c => !isExample(c)), ...exampleClients()] }) },
    /** Brings in the clients of a backup file (lib/clients.ts mergeClients). */
    importClients(list) { write({ clients: mergeClients(get().clients, cleanClients(list)) }) },
    removeClient(id) { write({ clients: get().clients.filter(c => c.id !== id), draft: get().draft?.clientId === id ? null : get().draft }) },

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
      set({ clients: get().clients.map(c => (c.id === d.clientId ? withSession(c, d.d, { workout }) : c)), draft: null })
      save(get())
      return true
    },
  }
})
