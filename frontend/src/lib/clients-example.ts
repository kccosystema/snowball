// Example clients for trainer mode, beside the example training history (lib/demoSeed.js): three
// people at two clubs with a few months of sessions each, so the list, the comparison and the
// outfit history have something to show. Their ids start with "ex-", which is how loading the
// examples a second time replaces them instead of doubling them.
import type { Client, Session } from './clients.ts'
import { isoOf } from './format.ts'

export const EXAMPLE_PREFIX = 'ex-'
export const isExample = (c: Client): boolean => c.id.startsWith(EXAMPLE_PREFIX)

const AREAS = ['tone', 'chest', 'arms', 'waist', 'booty', 'legs'] as const
// A small seeded generator: the same clients every time.
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

interface Plan {
  id: string; name: string; club: string; age: number; goal: string
  weeks: number; perWeek: number
  weight: [number, number]          // kg, first session to today
  score: [number, number]           // self score, first to today
  outfits: string[]
  lifts: [string, string, number, number][]   // catalogue id, name, start kg, kg added by the end
}
const PLANS: Plan[] = [
  { id: 'ex-maya', name: 'Maya Lopez', club: 'Iron Works', age: 29, goal: 'tone', weeks: 16, perWeek: 2, weight: [68.4, 64.9], score: [38, 71],
    outfits: ['Black leggings, grey tank', 'Blue shorts, white tee', 'Burgundy set', 'Black leggings, grey tank'],
    lifts: [['1060', 'Barbell Hip Thrust', 40, 35], ['0043', 'Barbell Full Squat', 30, 22.5], ['0652', 'Pull-up', 0, 0]] },
  { id: 'ex-dan', name: 'Dan Okafor', club: 'Iron Works', age: 41, goal: 'loss', weeks: 12, perWeek: 2, weight: [104.2, 96.8], score: [30, 52],
    outfits: ['Grey joggers, black tee', 'Navy shorts, club tee', 'Grey joggers, black tee'],
    lifts: [['0025', 'Barbell Bench Press', 50, 15], ['0032', 'Barbell Deadlift', 70, 40], ['0043', 'Barbell Full Squat', 50, 25]] },
  { id: 'ex-priya', name: 'Priya Shah', club: 'Peak Fitness', age: 35, goal: 'muscle', weeks: 8, perWeek: 1, weight: [57.0, 58.6], score: [55, 60],
    outfits: ['Green leggings, cropped hoodie', 'Black shorts, pink tank'],
    lifts: [['0032', 'Barbell Deadlift', 45, 20], ['0025', 'Barbell Bench Press', 25, 7.5], ['1060', 'Barbell Hip Thrust', 50, 30]] },
]

const round = (n: number, step: number) => Math.round(n / step) * step

/** The example clients, their sessions ending around `today`. */
export function exampleClients(today: Date = new Date()): Client[] {
  return PLANS.map((p, pi) => {
    const rnd = rng(7919 * (pi + 1))
    const total = p.weeks * p.perWeek
    const sessions: Session[] = []
    for (let i = 0; i < total; i++) {
      const k = total > 1 ? i / (total - 1) : 1
      const day = new Date(today); day.setHours(12, 0, 0, 0)
      // Twice a week, every other session lands on today's weekday, the latest a week ago: the
      // "at the gym today" card on Home (lib/weekday.ts) then has its regulars whatever day it is.
      day.setDate(day.getDate() - Math.round((total - 1 - i) * (7 / p.perWeek)) - (p.perWeek === 1 ? 2 : 7))
      const base = p.score[0] + (p.score[1] - p.score[0]) * k
      // People do not feel better in a straight line: a few points of mood either way.
      const scores = Object.fromEntries(AREAS.map((a, ai) => [a, Math.max(0, Math.min(100, Math.round(base + (ai - 2.5) * 3 + (rnd() - 0.5) * 12)))])) as Session['scores']
      const entries = p.lifts.filter((_, li) => (i + li) % 3 !== 2).map(([exId, name, from, gain]) => ({
        exId, name,
        sets: [0, 1, 2].map(s => ({ w: from ? round(from + gain * k, 2.5) : null, r: Math.max(3, Math.round((from ? 10 : 4 + 4 * k) - s - rnd() * 2)) })),
      }))
      sessions.push({
        d: isoOf(day),
        scores,
        // Weighed every other session or so, as it goes in real life.
        ...(i === 0 || i === total - 1 || rnd() < 0.5 ? { weightKg: Math.round((p.weight[0] + (p.weight[1] - p.weight[0]) * k + (rnd() - 0.5) * 0.8) * 10) / 10 } : {}),
        outfit: p.outfits[i === total - 1 ? p.outfits.length - 1 : Math.floor(rnd() * p.outfits.length)],
        workout: { entries },
      })
    }
    return { id: p.id, name: p.name, club: p.club, age: p.age, goal: p.goal, startWeightKg: p.weight[0], created: sessions[0]!.d, sessions }
  })
}
