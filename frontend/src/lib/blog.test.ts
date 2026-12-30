import { describe, expect, it } from 'vitest'
import { POSTS, postBySlug, posts, readMinutes } from './blog.ts'
import { EXIDX } from './exercises.ts'

describe('the blog', () => {
  it('starts with five posts, each on its own exercise from the library', () => {
    expect(POSTS).toHaveLength(5)
    expect(new Set(POSTS.map(p => p.slug)).size).toBe(5)
    expect(new Set(POSTS.map(p => p.exId)).size).toBe(5)
    for (const p of POSTS) expect(EXIDX[p.exId], p.slug + ' names an exercise in the catalogue').toBeTruthy()
  })

  it('lists newest first and finds a post by its address', () => {
    const dates = posts().map(p => p.date)
    expect(dates).toEqual([...dates].sort().reverse())
    expect(postBySlug('first-pull-up')?.exId).toBe('0652')
    expect(postBySlug('nope')).toBe(null)
  })

  it('every post has a summary, sections with text, and a reading time', () => {
    for (const p of POSTS) {
      expect(p.summary.length).toBeGreaterThan(40)
      expect(p.sections.length).toBeGreaterThan(2)
      for (const s of p.sections) expect((s.p || []).length + (s.list || []).length).toBeGreaterThan(0)
      expect(readMinutes(p)).toBeGreaterThanOrEqual(1)
    }
  })

  it('is written plainly: no em dashes', () => {
    expect(JSON.stringify(POSTS)).not.toMatch(/\u2014/)
  })
})
