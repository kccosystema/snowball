// Trainer mode: the people a personal trainer works with, each with a profile, a self-assessment
// and an outfit per session, and the workouts the trainer logged for them. Pure rules only; the
// store that keeps the list is store/useClients.js and the screens are views/Clients.jsx.
//
// A session is one day with one client: { d, weightKg?, scores?, outfit?, workout? }. The two
// things a trainer does on the day, the self-assessment and the workout, both land in that day's
// session, so a later comparison reads what the client thought next to what was measured.
//
// Weights are kept in kg whatever unit the trainer types in.
import { LB_TO_KG } from './recovery.ts'

/** What the client scores about themselves, 0 (far from happy) to 100 (beach ready). */
export const AREAS = [
  { key: 'tone', label: 'Overall body tone' },
  { key: 'chest', label: 'Chest' },
  { key: 'arms', label: 'Arms' },
  { key: 'waist', label: 'Waist' },
  { key: 'booty', label: 'Booty' },
  { key: 'legs', label: 'Legs' },
] as const
export type AreaKey = typeof AREAS[number]['key']
export type Scores = Record<AreaKey, number>

export const GOALS = [
  { value: 'loss', label: 'Weight loss' },
  { value: 'muscle', label: 'Muscle gain' },
  { value: 'fitness', label: 'General fitness' },
  { value: 'tone', label: 'Toning' },
  { value: 'strength', label: 'Strength' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'mobility', label: 'Mobility and flexibility' },
  { value: 'sport', label: 'Sport performance' },
  { value: 'rehab', label: 'Injury recovery' },
  { value: 'event', label: 'Event prep' },
] as const
export const goalLabel = (value: string): string => GOALS.find(g => g.value === value)?.label || value || ''

export interface WorkoutSet { w: number | null; r: number | null }
export interface WorkoutEntry { exId: string; name: string; sets: WorkoutSet[] }
export interface ClientWorkout { entries: WorkoutEntry[]; note?: string }
export interface Session {
  d: string
  weightKg?: number | null
  scores?: Scores | null
  outfit?: string
  workout?: ClientWorkout | null
}
export interface Client {
  id: string
  name: string
  club: string
  age: number | null
  goal: string
  startWeightKg: number | null
  created: string
  sessions: Session[]
}

export const toKg = (v: number | null | undefined, unit: string): number | null =>
  (v == null || !Number.isFinite(v) ? null : unit === 'lb' ? v * LB_TO_KG : v)
/** A stored kg value in the trainer's unit, to one decimal. */
export const fromKg = (kg: number | null | undefined, unit: string): number | null =>
  (kg == null || !Number.isFinite(kg) ? null : Math.round((unit === 'lb' ? kg / LB_TO_KG : kg) * 10) / 10)

const clamp = (n: unknown): number => Math.min(100, Math.max(0, Math.round(Number(n) || 0)))
export const cleanScores = (s: Partial<Record<AreaKey, unknown>> | null | undefined): Scores =>
  Object.fromEntries(AREAS.map(a => [a.key, clamp(s?.[a.key] ?? 50)])) as Scores
/** One number for a whole assessment: the plain average of the six. */
export const overall = (s: Scores | null | undefined): number | null =>
  (s ? Math.round(AREAS.reduce((n, a) => n + clamp(s[a.key]), 0) / AREAS.length) : null)

export const sortedSessions = (c: Client): Session[] => [...(c.sessions || [])].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
export const sessionOn = (c: Client, d: string): Session | null => (c.sessions || []).find(s => s.d === d) || null

/** `c` with `patch` laid over its session on day `d` (made if that day has none yet). */
export function withSession(c: Client, d: string, patch: Partial<Session>): Client {
  const had = sessionOn(c, d)
  const next: Session = { ...(had || { d }), ...patch, d }
  return { ...c, sessions: had ? c.sessions.map(s => (s.d === d ? next : s)) : [...(c.sessions || []), next] }
}
export const withoutSession = (c: Client, d: string): Client => ({ ...c, sessions: (c.sessions || []).filter(s => s.d !== d) })

/** The sets that count: at least one rep entered. */
export const doneSets = (w: ClientWorkout | null | undefined): WorkoutSet[] =>
  (w?.entries || []).flatMap(e => e.sets || []).filter(s => (s.r || 0) > 0)
/** Weight times reps over a workout, in kg. A bodyweight set adds nothing. */
export const volumeKg = (w: ClientWorkout | null | undefined): number =>
  Math.round(doneSets(w).reduce((n, s) => n + (s.w || 0) * (s.r || 0), 0))
/** A workout as it is kept: empty rows and exercises with nothing logged are dropped. */
export function cleanWorkout(w: ClientWorkout | null | undefined): ClientWorkout | null {
  const entries = (w?.entries || [])
    .map(e => ({ ...e, sets: (e.sets || []).filter(s => (s.r || 0) > 0) }))
    .filter(e => e.sets.length)
  if (!entries.length) return null
  const note = (w?.note || '').trim()
  return note ? { entries, note } : { entries }
}

/** The body weight a client started at: the profile's, else the first session that has one. */
export const startWeight = (c: Client): number | null =>
  c.startWeightKg ?? sortedSessions(c).find(s => s.weightKg != null)?.weightKg ?? null
export const latestWeight = (c: Client): number | null =>
  [...sortedSessions(c)].reverse().find(s => s.weightKg != null)?.weightKg ?? c.startWeightKg ?? null

export interface Comparison {
  sessions: number
  workouts: number
  first: Scores | null
  last: Scores | null
  /** Per area and overall: latest minus first, or null with fewer than two assessments. */
  change: Partial<Record<AreaKey | 'overall', number>> | null
  weightStart: number | null
  weightNow: number | null
  weightChange: number | null
  volumeFirst: number | null
  volumeLast: number | null
  /** Lifted volume, latest workout against the first, in percent. */
  volumeChangePct: number | null
}

/**
 * What the client thinks against what was measured, first session to latest: the self-scores,
 * the scale, and the volume lifted (the nearest thing to "muscle gained" that a log can show).
 */
export function compare(c: Client): Comparison {
  const all = sortedSessions(c)
  const scored = all.filter(s => s.scores)
  const lifted = all.filter(s => volumeKg(s.workout) > 0)
  const first = scored[0]?.scores || null
  const last = scored.length > 1 ? scored[scored.length - 1]!.scores || null : null
  const change = first && last
    ? { ...Object.fromEntries(AREAS.map(a => [a.key, last[a.key] - first[a.key]])), overall: overall(last)! - overall(first)! }
    : null
  const weightStart = startWeight(c)
  const weightNow = latestWeight(c)
  const volumeFirst = lifted.length ? volumeKg(lifted[0]!.workout) : null
  const volumeLast = lifted.length > 1 ? volumeKg(lifted[lifted.length - 1]!.workout) : null
  return {
    sessions: all.length,
    workouts: all.filter(s => s.workout).length,
    first, last, change,
    weightStart, weightNow,
    weightChange: weightStart != null && weightNow != null ? Math.round((weightNow - weightStart) * 10) / 10 : null,
    volumeFirst, volumeLast,
    volumeChangePct: volumeFirst && volumeLast != null ? Math.round((volumeLast / volumeFirst - 1) * 100) : null,
  }
}

/** The outfits a client trained in, newest first, for looking back at the same one months apart. */
export const outfits = (c: Client): { d: string; outfit: string }[] =>
  sortedSessions(c).filter(s => (s.outfit || '').trim()).map(s => ({ d: s.d, outfit: s.outfit!.trim() })).reverse()

/** Earlier days the client wore the same outfit as on `d` (case and spacing aside), newest first. */
export function sameOutfitBefore(c: Client, d: string): string[] {
  const norm = (s: string | undefined) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const mine = norm(sessionOn(c, d)?.outfit)
  if (!mine) return []
  return sortedSessions(c).filter(s => s.d < d && norm(s.outfit) === mine).map(s => s.d).reverse()
}

/** The clubs a trainer has clients at, most clients first: the choices offered for a new client. */
export function clubsOf(clients: Client[]): string[] {
  const n = new Map<string, number>()
  for (const c of clients) { const k = (c.club || '').trim(); if (k) n.set(k, (n.get(k) || 0) + 1) }
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(e => e[0])
}

/** The stored list as it should be: only well-formed clients, each with its sessions array. */
export function cleanClients(list: unknown): Client[] {
  if (!Array.isArray(list)) return []
  return list.filter(c => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string')
    .map(c => ({ ...c, club: c.club || '', goal: c.goal || '', age: c.age ?? null, startWeightKg: c.startWeightKg ?? null, sessions: Array.isArray(c.sessions) ? c.sessions.filter((s: Session) => s && typeof s.d === 'string') : [] }))
}

/* ---- the overall score ----
 * One number per assessment (the average of the six sliders, `overall`), so a glance says whether
 * a client feels better or worse than last time. The ratings behind it stay one tap away. */
export interface ScorePoint {
  d: string
  score: number
  /** Against the assessment before it; null for the first. */
  delta: number | null
  scores: Scores
  /** Per area against the assessment before it; null for the first. */
  areaDelta: Record<AreaKey, number> | null
}
/** Every assessment as its overall score, oldest first, each with its move since the one before. */
export function scoreHistory(c: Client): ScorePoint[] {
  let prev: Scores | null = null
  return sortedSessions(c).filter(s => s.scores).map(s => {
    const scores = cleanScores(s.scores)
    const point: ScorePoint = {
      d: s.d, score: overall(scores)!, scores,
      delta: prev ? overall(scores)! - overall(prev)! : null,
      areaDelta: prev ? Object.fromEntries(AREAS.map(a => [a.key, scores[a.key] - prev![a.key]])) as Record<AreaKey, number> : null,
    }
    prev = scores
    return point
  })
}
export interface ScoreTrend {
  now: number
  d: string
  /** Since the assessment before the latest; null with only one. */
  delta: number | null
  /** Since the very first; null with only one. */
  sinceStart: number | null
  best: number
  count: number
  direction: 'up' | 'down' | 'flat' | 'new'
}
/** Where a client's overall score stands and which way it is going; null before the first assessment. */
export function scoreTrend(c: Client): ScoreTrend | null {
  const h = scoreHistory(c)
  const last = h[h.length - 1]
  if (!last) return null
  return {
    now: last.score, d: last.d, delta: last.delta,
    sinceStart: h.length > 1 ? last.score - h[0]!.score : null,
    best: Math.max(...h.map(x => x.score)), count: h.length,
    direction: last.delta == null ? 'new' : last.delta > 0 ? 'up' : last.delta < 0 ? 'down' : 'flat',
  }
}

/* ---- backups ----
 * The trainer's clients ride along in the app's own backup file (Settings, Data & backup) under
 * one extra key, so one file holds everything. The key is taken out again before the rest is
 * imported: the profile itself never carries the clients. */
export const BACKUP_KEY = 'hugeafClients'

/** `state` as it is written to a backup file: with the clients beside it (none, and it is left as it is). */
export function withClientsBackup<T extends object>(state: T, clients: Client[]): T {
  return clients.length ? { ...state, [BACKUP_KEY]: { v: 1, clients } } : state
}
/** A backup as it was read, split: the profile without the key, and its clients (null when it has none). */
export function takeClientsBackup<T extends object>(state: T): { state: T; clients: Client[] | null } {
  if (!state || typeof state !== 'object' || !(BACKUP_KEY in state)) return { state, clients: null }
  const { [BACKUP_KEY]: box, ...rest } = state as Record<string, any>
  return { state: rest as T, clients: cleanClients(box?.clients) }
}
/**
 * The clients after an import: each one in the backup replaces the one here with the same id,
 * and a client the backup does not know stays. Nothing is deleted by importing.
 */
export function mergeClients(current: Client[], incoming: Client[]): Client[] {
  const byId = new Map(incoming.map(c => [c.id, c]))
  return [...current.map(c => byId.get(c.id) || c), ...incoming.filter(c => !current.some(x => x.id === c.id))]
}

/* ---- the account's copy (lib/cloud-sync.ts) ----
 * Signed in, the clients are kept on the account too, and two devices can both change them. Every
 * client carries when it was last changed (`u`, ms) and a removed one leaves its id and time in
 * `gone`, so the newer change of each client wins and a deleted client stays deleted. A client is
 * merged whole: two devices editing the same client at once keep the later edit. */
export interface ClientSet { list: Client[]; gone: Record<string, number> }

const changed = (c: Client): number => Number((c as Client & { u?: number }).u) || 0

export function cleanClientSet(v: unknown): ClientSet {
  const o = (v && typeof v === 'object' ? v : {}) as { list?: unknown; gone?: unknown }
  const gone: Record<string, number> = {}
  if (o.gone && typeof o.gone === 'object') for (const [id, at] of Object.entries(o.gone as object)) if (Number(at) > 0) gone[id] = Number(at)
  return { list: cleanClients(o.list), gone }
}

/** `a` and `b` as one set: per client the later change, unless it was removed after that. */
export function mergeClientSets(a: ClientSet, b: ClientSet): ClientSet {
  const gone: Record<string, number> = { ...a.gone }
  for (const [id, at] of Object.entries(b.gone)) gone[id] = Math.max(gone[id] || 0, at)
  const other = new Map(b.list.map(c => [c.id, c]))
  const list = [
    ...a.list.map(c => { const o = other.get(c.id); return o && changed(o) > changed(c) ? o : c }),
    ...b.list.filter(c => !a.list.some(x => x.id === c.id)),
  ].filter(c => !(gone[c.id]! >= changed(c)))
  // A removal older than the client it names has done its work: the client was brought back.
  for (const c of list) delete gone[c.id]
  return { list, gone }
}
