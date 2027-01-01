// Settings, "Your data": who is signed in, with the way to their Clerk account and out
// (lib/auth.ts). Loaded only in a build with a Clerk key; it needs components/AuthGate.jsx around it.
import { useClerk, useUser } from '@clerk/react'
import { Row } from './ui.jsx'
import { confirmSheet } from '../sheets.jsx'
import { SEEN_KEY, isAdmin } from '../lib/auth.ts'

export default function AccountRows() {
  const clerk = useClerk()
  const { user } = useUser()
  // Opened without a network (lib/auth.ts gateState): Clerk never answered, so there is nobody to name.
  if (!user) return <Row icon="person" iconTint="var(--acc)" title="Signed in" subtitle="Offline: your account shows once you are back online." />
  const mail = user.primaryEmailAddress?.emailAddress
  return <>
    <Row icon="person" iconTint="var(--acc)" title={user.fullName || mail || 'Signed in'} subtitle={[user.fullName ? mail : 'Your account', isAdmin(user.publicMetadata) && 'Admin'].filter(Boolean).join(' · ')} accessory="chevron"
      onClick={() => clerk.openUserProfile()} />
    <Row icon="signOut" iconTint="var(--red)" title="Sign out" accessory="chevron" onClick={() => confirmSheet({
      title: 'Sign out?', message: 'Your training and clients stay in this browser. Anyone who signs in here will see them.',
      confirmText: 'Sign out', danger: true,
      onConfirm: () => { try { localStorage.removeItem(SEEN_KEY) } catch { /* private mode */ } return clerk.signOut() },
    })} />
  </>
}
