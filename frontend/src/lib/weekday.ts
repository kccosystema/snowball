// What a day of the week usually looks like (the two cards under Home's week card,
// components/TodayCards.jsx): the exercises the person does most on this weekday, and the clients
// who usually train on it. Both read history only; nothing here plans anything.
//
// "Expected today" reads the trainer's clients for now. Friends will join them once there are
// accounts.
import type { Client } from './clients.ts'
import { isoOf } from './format.ts'

/** 0 (Sunday) to 6 (Saturday) for an ISO day, read at noon so no time zone moves it. */
export const weekdayOf = (iso: string): number => new Date(iso + 'T12:00:00').getDay()
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

interface LoggedSet { r?: number | null; done?: boolean }
interface LoggedEntry { id?: string; exId?: string; sets?: LoggedSet[] }
interface LoggedWorkout { d: string; entries?: LoggedEntry[] }

export interface TopExercise { id: string; days: number; sets: number }
/**
 * The exercises done on the most days that fell on `weekday`, most often first; among equals,
 * the one with more sets. An exercise done twice in one day counts that day once.
 */
export function topExercisesOn(workouts: LoggedWorkout[] | null | undefined, weekday: number, n = 3): TopExercise[] {
  const by = new Map<string, { days: Set<string>; sets: number }>()
  for (const w of workouts || []) {
    if (!w || typeof w.d !== 'string' || weekdayOf(w.d) !== weekday) continue
    for (const e of w.entries || []) {
      const id = e?.id || e?.exId
      if (!id) continue
      const row = by.get(id) || { days: new Set<string>(), sets: 0 }
      row.days.add(w.d)
      row.sets += (e.sets || []).length
      by.set(id, row)
    }
  }
  return [...by.entries()].map(([id, r]) => ({ id, days: r.days.size, sets: r.sets }))
    .sort((a, b) => b.days - a.days || b.sets - a.sets || (a.id < b.id ? -1 : 1)).slice(0, n)
}

export interface Expected { id: string; name: string; club: string; days: number; last: string; here: boolean }
/**
 * The clients who have trained on `weekday` before, the most regular first. Only sessions within
 * `weeks` weeks of `today` count, so someone who stopped coming drops off. `here` says they
 * already have a session today.
 */
export function expectedOn(clients: Client[] | null | undefined, today: string, { weeks = 8, n = 3 } = {}): Expected[] {
  const weekday = weekdayOf(today)
  const from = new Date(today + 'T12:00:00'); from.setDate(from.getDate() - weeks * 7)
  const since = isoOf(from)
  const out: Expected[] = []
  for (const c of clients || []) {
    const days = (c.sessions || []).map(s => s.d).filter(d => d < today && d >= since && weekdayOf(d) === weekday)
    const here = (c.sessions || []).some(s => s.d === today)
    if (!days.length && !here) continue
    out.push({ id: c.id, name: c.name, club: c.club, days: days.length, last: days.sort()[days.length - 1] || today, here })
  }
  return out.sort((a, b) => b.days - a.days || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || a.name.localeCompare(b.name)).slice(0, n)
}
