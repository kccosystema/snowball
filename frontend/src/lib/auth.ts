// Sign-in with Clerk (this fork). It is on only when the build was given a publishable key
// (VITE_CLERK_PUBLISHABLE_KEY, set in Vercel): without one the app opens straight away, as
// before, and none of Clerk's code is loaded (components/AuthGate.jsx is imported on demand).
//
// Which ways of signing in exist (Google, email) is set in the Clerk dashboard, not here.
// For now the login only decides who gets in: the data still lives in this browser.
export const CLERK_KEY: string = import.meta.env!.VITE_CLERK_PUBLISHABLE_KEY || ''
export const AUTH: boolean = !!CLERK_KEY

/** Remembers that this browser was signed in, so the app still opens with no network. */
export const SEEN_KEY = 'hugeaf_signed_in'

export type GateState = 'app' | 'welcome' | 'wait'
/**
 * What the gate shows. Signed in: the app. Signed out: the welcome screen. While Clerk has not
 * answered: wait, unless this browser was signed in before and is offline or Clerk is taking too
 * long; a gym with no reception must not lock anyone out of their own workout.
 */
export function gateState(a: { loaded: boolean; signedIn: boolean; seen: boolean; offline: boolean; slow: boolean }): GateState {
  if (a.loaded) return a.signedIn ? 'app' : 'welcome'
  return a.seen && (a.offline || a.slow) ? 'app' : 'wait'
}

/**
 * Whether an account is an admin: its Clerk public metadata says `{ "role": "admin" }`. That is set
 * on the user in the Clerk dashboard and cannot be changed from the browser, so no name or email
 * is written into the app. Everyone else is a plain member.
 */
export function isAdmin(publicMetadata: unknown): boolean {
  return !!publicMetadata && typeof publicMetadata === 'object' && (publicMetadata as { role?: unknown }).role === 'admin'
}
