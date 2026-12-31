import { describe, expect, it } from 'vitest'
import { expectedOn, topExercisesOn, weekdayOf } from './weekday.ts'
import type { Client } from './clients.ts'

const w = (d: string, ...ids: [string, number][]) => ({ d, entries: ids.map(([id, sets]) => ({ id, sets: Array.from({ length: sets }, () => ({ r: 8 })) })) })
const client = (id: string, name: string, days: string[]): Client =>
  ({ id, name, club: 'Iron Works', age: null, goal: '', startWeightKg: null, created: days[0] || '2026-01-01', sessions: days.map(d => ({ d })) })

describe('a weekday\'s usual exercises', () => {
  it('reads the weekday at noon', () => {
    expect(weekdayOf('2026-12-31')).toBe(4)   // a Thursday
    expect(weekdayOf('2026-12-27')).toBe(0)
  })

  it('ranks by the days an exercise was done on that weekday, then by sets', () => {
    const log = [
      w('2026-12-24', ['squat', 3], ['curl', 5], ['press', 2]),
      w('2026-12-17', ['squat', 3], ['press', 4]),
      w('2026-12-10', ['squat', 3], ['row', 1]),
      w('2026-12-25', ['bench', 9]),                    // a Friday: not counted
      w('2026-12-24', ['squat', 2]),                    // a second workout the same day: one day still
    ]
    expect(topExercisesOn(log, 4)).toEqual([
      { id: 'squat', days: 3, sets: 11 }, { id: 'press', days: 2, sets: 6 }, { id: 'curl', days: 1, sets: 5 },
    ])
    expect(topExercisesOn(log, 5, 3).map(x => x.id)).toEqual(['bench'])
    expect(topExercisesOn(log, 1)).toEqual([])
    expect(topExercisesOn(null, 4)).toEqual([])
  })
})

describe('who is expected today', () => {
  const today = '2026-12-31'
  it('lists clients by how often they trained on this weekday lately', () => {
    const list = expectedOn([
      client('a', 'Ann', ['2026-12-24', '2026-12-17', '2026-12-10']),
      client('b', 'Bo', ['2026-12-24', '2026-12-23']),
      client('c', 'Cy', ['2026-12-23', '2026-12-25']),          // never on a Thursday
      client('d', 'Di', ['2026-09-03', '2026-09-10']),          // Thursdays, but months ago
    ], today)
    expect(list.map(x => [x.name, x.days, x.last])).toEqual([['Ann', 3, '2026-12-24'], ['Bo', 1, '2026-12-24']])
  })

  it('marks someone who already checked in today, even on their first visit', () => {
    const list = expectedOn([client('a', 'Ann', ['2026-12-24', today]), client('n', 'New', [today])], today)
    expect(list.map(x => [x.name, x.here, x.days])).toEqual([['Ann', true, 1], ['New', true, 0]])
  })

  it('keeps to the most regular few', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((id, i) => client(id, 'C' + i, ['2026-12-24', '2026-12-17'].slice(0, i % 2 + 1)))
    expect(expectedOn(many, today)).toHaveLength(3)
    expect(expectedOn(many, today, { n: 5 })).toHaveLength(5)
    expect(expectedOn(null, today)).toEqual([])
  })
})
