import { describe, expect, it } from 'vitest'
import { exampleClients, isExample } from './clients-example.ts'
import { cleanClients, compare, outfits } from './clients.ts'
import { EXIDX } from './exercises.ts'

describe('example clients', () => {
  const today = new Date('2026-12-30T12:00:00')
  const list = exampleClients(today)

  it('are the same three people every time, at two clubs', () => {
    expect(list.map(c => c.name)).toEqual(['Maya Lopez', 'Dan Okafor', 'Priya Shah'])
    expect(new Set(list.map(c => c.club)).size).toBe(2)
    expect(exampleClients(today)).toEqual(list)
    expect(list.every(isExample)).toBe(true)
    expect(cleanClients(list)).toHaveLength(3)
  })

  it('have dated sessions up to now, one a day, with real exercises', () => {
    for (const c of list) {
      const days = c.sessions.map(s => s.d)
      expect(new Set(days).size).toBe(days.length)
      expect([...days].sort()).toEqual(days)
      expect(days[days.length - 1]! <= '2026-12-30').toBe(true)
      for (const s of c.sessions) for (const e of s.workout!.entries) expect(EXIDX[e.exId]).toBeTruthy()
    }
  })

  it('give the comparison and the outfit history something to show', () => {
    const maya = compare(list[0]!)
    expect(maya.change!.overall).toBeGreaterThan(20)
    expect(maya.weightChange).toBeLessThan(0)
    expect(maya.volumeChangePct).not.toBe(null)
    expect(outfits(list[0]!).length).toBeGreaterThan(5)
  })
})
