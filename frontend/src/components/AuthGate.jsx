// The sign-in gate (lib/auth.ts): wraps the whole app when the build has a Clerk key. Signed out,
// it shows a welcome screen whose buttons go to Clerk's own sign-in pages (Google and email are
// switched on in the Clerk dashboard) and come back here signed in. Clerk's pages are used, not
// embedded forms: the app routes by the URL's hash, which an embedded form would fight over.
import { useEffect, useState } from 'react'
import { ClerkProvider, useAuth, useClerk } from '@clerk/react'
import { CLERK_KEY, SEEN_KEY, gateState } from '../lib/auth.ts'
import { hideBoot } from '../lib/boot.js'
import BrandLogo from './BrandLogo.jsx'
import CloudSync from './CloudSync.jsx'
import '../auth.css'

const seenBefore = () => { try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return false } }
const here = () => location.origin + location.pathname

function Gate({ children }) {
  const { isLoaded, isSignedIn } = useAuth()
  const clerk = useClerk()
  const [slow, setSlow] = useState(false)
  const [offline, setOffline] = useState(() => navigator.onLine === false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000)
    const on = () => setOffline(navigator.onLine === false)
    addEventListener('online', on); addEventListener('offline', on)
    return () => { clearTimeout(t); removeEventListener('online', on); removeEventListener('offline', on) }
  }, [])
  useEffect(() => {
    if (!isLoaded) return
    try { isSignedIn ? localStorage.setItem(SEEN_KEY, '1') : localStorage.removeItem(SEEN_KEY) } catch { /* private mode */ }
  }, [isLoaded, isSignedIn])

  const state = gateState({ loaded: !!isLoaded, signedIn: !!isSignedIn, seen: seenBefore(), offline, slow })
  useEffect(() => { if (state === 'welcome' || (state === 'wait' && slow)) hideBoot() }, [state, slow])

  // Signed in for real (not just let through offline): the account sync runs beside the app.
  if (state === 'app') return <>{isLoaded && isSignedIn && <CloudSync />}{children}</>
  if (state === 'wait') return slow ? <div className="auth"><div className="auth-box">
    <BrandLogo size={44} /><p className="auth-sub">Sign-in is taking a while. Check your connection.</p>
    <button type="button" className="btn primary" onClick={() => location.reload()}>Try again</button>
  </div></div> : null
  const to = { signInFallbackRedirectUrl: here(), signUpFallbackRedirectUrl: here() }
  return <div className="auth"><div className="auth-box">
    <BrandLogo size={44} />
    <p className="auth-sub">Sign in to open your training and your clients.</p>
    <button type="button" className="btn primary" onClick={() => clerk.redirectToSignIn(to)}>Sign in</button>
    <button type="button" className="btn ghost" onClick={() => clerk.redirectToSignUp(to)}>Create an account</button>
  </div></div>
}

export default function AuthGate({ children }) {
  return <ClerkProvider publishableKey={CLERK_KEY} afterSignOutUrl={here()}><Gate>{children}</Gate></ClerkProvider>
}
