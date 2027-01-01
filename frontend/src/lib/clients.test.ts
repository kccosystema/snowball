import { describe, expect, it } from 'vitest'
import {
  cleanClients, cleanScores, cleanWorkout, clubsOf, compare, fromKg, outfits, overall, sameOutfitBefore,
  toKg, volumeKg, withSession, withoutSession, type Client,
  BACKUP_KEY, cleanClientSet, mergeClientSets, mergeClients, takeClientsBackup, withClientsBackup, scoreHistory, scoreTrend,
} from './clients.ts'

const client = (over: Partial<Client> = {}): Client => ({
  id: 'c1', name: 'Sam', club: 'Iron Works', age: 34, goal: 'loss', startWeightKg: 90, created: '2026-01-05', sessions: [], ...over,
})
const scores = (n: number) => ({ tone: n, chest: n, arms: n, waist: n, booty: n, legs: n })

describe('client sessions', () => {
  it('keeps one session a day and lays later entries over it', () => {
    let c = withSession(client(), '2026-01-05', { scores: scores(40) })
    c = withSession(c, '2026-01-05', { outfit: 'Black leggings, grey tee' })
    c = withSession(c, '2026-01-12', { weightKg: 88.5 })
    expect(c.sessions).toHaveLength(2)
    expect(c.sessions[0]).toEqual({ d: '2026-01-05', scores: scores(40), outfit: 'Black leggings, grey tee' })
    expect(withoutSession(c, '2026-01-05').sessions.map(s => s.d)).toEqual(['2026-01-12'])
  })

  it('scores stay whole numbers between 0 and 100, and average into one', () => {
    expect(cleanScores({ tone: 140, chest: -3, arms: 61.6 })).toEqual({ tone: 100, chest: 0, arms: 62, waist: 50, booty: 50, legs: 50 })
    expect(overall({ tone: 10, chest: 20, arms: 30, waist: 40, booty: 50, legs: 60 })).toBe(35)
    expect(overall(null)).toBe(null)
  })

  it('converts between the trainer\'s unit and kg', () => {
    expect(toKg(200, 'lb')).toBeCloseTo(90.718, 2)
    expect(fromKg(90.718474, 'lb')).toBe(200)
    expect(fromKg(82.44, 'kg')).toBe(82.4)
    expect(toKg(null, 'kg')).toBe(null)
  })
})

describe('a client\'s workout', () => {
  const w = { entries: [
    { exId: 'squat', name: 'Squat', sets: [{ w: 60, r: 8 }, { w: 60, r: 0 }, { w: null, r: null }] },
    { exId: 'plank', name: 'Plank', sets: [{ w: null, r: null }] },
    { exId: 'pushup', name: 'Push-up', sets: [{ w: null, r: 12 }] },
  ], note: '  felt strong ' }

  it('counts weight times reps over the sets that have reps', () => {
    expect(volumeKg(w)).toBe(480)
    expect(volumeKg(null)).toBe(0)
  })

  it('drops empty rows and exercises with nothing logged when it is kept', () => {
    expect(cleanWorkout(w)).toEqual({ entries: [
      { exId: 'squat', name: 'Squat', sets: [{ w: 60, r: 8 }] },
      { exId: 'pushup', name: 'Push-up', sets: [{ w: null, r: 12 }] },
    ], note: 'felt strong' })
    expect(cleanWorkout({ entries: [{ exId: 'plank', name: 'Plank', sets: [] }] })).toBe(null)
  })
})

describe('self-assessment against the numbers', () => {
  it('needs two assessments before it speaks of a change', () => {
    const c = withSession(client(), '2026-01-05', { scores: scores(40) })
    const r = compare(c)
    expect(r.first).toEqual(scores(40))
    expect(r.change).toBe(null)
    expect(r.weightChange).toBe(0)
  })

  it('reads first against latest: scores, body weight and lifted volume', () => {
    let c = client()
    c = withSession(c, '2026-03-02', { scores: { ...scores(70), waist: 55 }, weightKg: 84.2, workout: { entries: [{ exId: 'squat', name: 'Squat', sets: [{ w: 80, r: 10 }] }] } })
    c = withSession(c, '2026-01-05', { scores: scores(40), workout: { entries: [{ exId: 'squat', name: 'Squat', sets: [{ w: 50, r: 10 }] }] } })
    c = withSession(c, '2026-02-02', { weightKg: 87 })
    const r = compare(c)
    expect(r.sessions).toBe(3)
    expect(r.workouts).toBe(2)
    expect(r.change).toMatchObject({ tone: 30, waist: 15, overall: 28 })
    expect(r.weightStart).toBe(90)
    expect(r.weightNow).toBe(84.2)
    expect(r.weightChange).toBe(-5.8)
    expect(r.volumeChangePct).toBe(60)
  })

  it('falls back to the first weighed session when the profile has no starting weight', () => {
    const c = withSession(withSession(client({ startWeightKg: null }), '2026-01-05', { weightKg: 70 }), '2026-02-05', { weightKg: 72 })
    expect(compare(c).weightChange).toBe(2)
  })
})

describe('outfits and clubs', () => {
  it('lists outfits newest first and finds the same one worn before', () => {
    let c = withSession(client(), '2026-01-05', { outfit: 'Red shorts, white tank' })
    c = withSession(c, '2026-02-05', { outfit: 'Black leggings' })
    c = withSession(c, '2026-07-05', { outfit: ' red shorts,  white tank ' })
    expect(outfits(c).map(o => o.d)).toEqual(['2026-07-05', '2026-02-05', '2026-01-05'])
    expect(sameOutfitBefore(c, '2026-07-05')).toEqual(['2026-01-05'])
    expect(sameOutfitBefore(c, '2026-02-05')).toEqual([])
  })

  it('offers the clubs already in use, busiest first', () => {
    expect(clubsOf([client(), client({ id: 'c2', club: 'Peak' }), client({ id: 'c3', club: 'Peak' }), client({ id: 'c4', club: ' ' })])).toEqual(['Peak', 'Iron Works'])
  })

  it('keeps only well-formed clients from storage', () => {
    expect(cleanClients('nope')).toEqual([])
    const [c] = cleanClients([{ id: 'c1', name: 'Sam' }, null, { name: 'no id' }])
    expect(c).toMatchObject({ id: 'c1', club: '', age: null, startWeightKg: null, sessions: [] })
  })
})

describe('clients in a backup', () => {
  it('ride along under one key and come out again, leaving the profile as it was', () => {
    const profile = { unit: 'kg', workouts: [{ id: 'w1' }] }
    const file = withClientsBackup(profile, [client()])
    expect(Object.keys(file)).toEqual(['unit', 'workouts', BACKUP_KEY])
    const back = takeClientsBackup(JSON.parse(JSON.stringify(file)))
    expect(back.state).toEqual(profile)
    expect(back.clients).toEqual([client()])
  })

  it('a backup without clients says so, and no clients add no key', () => {
    expect(takeClientsBackup({ unit: 'kg' })).toEqual({ state: { unit: 'kg' }, clients: null })
    expect(withClientsBackup({ unit: 'kg' }, [])).toEqual({ unit: 'kg' })
    expect(takeClientsBackup({ [BACKUP_KEY]: { clients: 'broken' } }).clients).toEqual([])
  })

  it('importing replaces a client by id, adds new ones and deletes nobody', () => {
    const here = [client({ name: 'Sam old' }), client({ id: 'c2', name: 'Only here' })]
    const merged = mergeClients(here, [client({ name: 'Sam new' }), client({ id: 'c3', name: 'From backup' })])
    expect(merged.map(c => c.name)).toEqual(['Sam new', 'Only here', 'From backup'])
  })
})

describe('the overall score', () => {
  it('is nothing before the first assessment and new after it', () => {
    expect(scoreTrend(client())).toBe(null)
    const one = scoreTrend(withSession(client(), '2026-01-05', { scores: scores(40) }))
    expect(one).toMatchObject({ now: 40, delta: null, sinceStart: null, direction: 'new', count: 1 })
  })

  it('says which way it moved since last time, and since the start', () => {
    let c = withSession(client(), '2026-01-05', { scores: scores(40) })
    c = withSession(c, '2026-01-12', { scores: scores(58) })
    c = withSession(c, '2026-01-15', { weightKg: 88 })          // a session without an assessment does not count
    c = withSession(c, '2026-01-19', { scores: { ...scores(55), legs: 43 } })
    expect(scoreTrend(c)).toMatchObject({ now: 53, d: '2026-01-19', delta: -5, sinceStart: 13, best: 58, count: 3, direction: 'down' })
    const h = scoreHistory(c)
    expect(h.map(x => [x.d, x.score, x.delta])).toEqual([['2026-01-05', 40, null], ['2026-01-12', 58, 18], ['2026-01-19', 53, -5]])
    expect(h[2]!.areaDelta).toMatchObject({ tone: -3, legs: -15 })
    expect(h[0]!.areaDelta).toBe(null)
  })

  it('a score that did not move is flat', () => {
    const c = withSession(withSession(client(), '2026-01-05', { scores: scores(40) }), '2026-01-12', { scores: scores(40) })
    expect(scoreTrend(c)!.direction).toBe('flat')
  })
})

describe('two devices\' clients', () => {
  const at = (u: number, o: Partial<Client> = {}) => ({ ...client(o), u }) as Client
  it('keep the later change of each client and the clients only one side has', () => {
    const merged = mergeClientSets(
      { list: [at(5, { name: 'Sam early' }), at(9, { id: 'c2', name: 'Here later' })], gone: {} },
      { list: [at(8, { name: 'Sam late' }), at(3, { id: 'c2', name: 'There early' }), at(1, { id: 'c3', name: 'Only there' })], gone: {} })
    expect(merged.list.map(c => c.name)).toEqual(['Sam late', 'Here later', 'Only there'])
  })

  it('keep a deleted client deleted, unless it was changed after that', () => {
    const here = { list: [at(5), at(20, { id: 'c2' })], gone: {} }
    const merged = mergeClientSets(here, { list: [], gone: { c1: 10, c2: 10 } })
    expect(merged.list.map(c => c.id)).toEqual(['c2'])
    expect(merged.gone).toEqual({ c1: 10 })
    // and the other way round
    expect(mergeClientSets({ list: [], gone: { c1: 10 } }, { list: [at(5)], gone: {} }).list).toEqual([])
  })

  it('read a stored set safely', () => {
    expect(cleanClientSet(null)).toEqual({ list: [], gone: {} })
    expect(cleanClientSet({ list: [client()], gone: { a: 3, b: 'x', c: 0 } })).toEqual({ list: [client()], gone: { a: 3 } })
  })
})
