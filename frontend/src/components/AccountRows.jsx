// Settings, "Your data": who is signed in, with the way to their Clerk account and out
// (lib/auth.ts). Loaded only in a build with a Clerk key; it needs components/AuthGate.jsx around it.
import { useClerk, useUser } from '@clerk/react'
import { Row } from './ui.jsx'
import { confirmSheet } from '../sheets.jsx'
import { SEEN_KEY, isAdmin } from '../lib/auth.ts'
import { useCloud } from '../store/useCloud.js'

// How the account sync is doing, in plain words (lib/cloud-sync.ts).
const SYNC = {
  synced: ['cloud', 'Saved to your account', 'Your training and clients follow you to any device you sign in on.'],
  syncing: ['cloud', 'Saving to your account…', null],
  offline: ['cloud', 'Not saved to your account yet', 'No connection. Everything is kept on this device and sent when you are back online.'],
  off: ['lock', 'Saved on this device only', 'The account storage is not set up yet.'],
  'signed-out': ['cloud', 'Not saved to your account yet', 'Sign in again to carry on saving.'],
  error: ['cloud', 'Not saved to your account yet', 'Something went wrong. It is tried again in a minute; everything is kept on this device.'],
}
export function SyncRow() {
  const status = useCloud(s => s.status)
  const row = SYNC[status]
  if (!row) return null
  return <Row icon={row[0]} iconTint={status === 'synced' || status === 'syncing' ? 'var(--acc)' : 'var(--orange, var(--red))'} title={row[1]} subtitle={row[2]} />
}

export default function AccountRows() {
  const clerk = useClerk()
  const { user } = useUser()
  // Opened without a network (lib/auth.ts gateState): Clerk never answered, so there is nobody to name.
  if (!user) return <Row icon="person" iconTint="var(--acc)" title="Signed in" subtitle="Offline: your account shows once you are back online." />
  const mail = user.primaryEmailAddress?.emailAddress
  return <>
    <Row icon="person" iconTint="var(--acc)" title={user.fullName || mail || 'Signed in'} subtitle={[user.fullName ? mail : 'Your account', isAdmin(user.publicMetadata) && 'Admin'].filter(Boolean).join(' · ')} accessory="chevron"
      onClick={() => clerk.openUserProfile()} />
    <SyncRow />
    <Row icon="signOut" iconTint="var(--red)" title="Sign out" accessory="chevron" onClick={() => confirmSheet({
      title: 'Sign out?', message: 'Anything not yet saved to your account stays on this device until you sign in here again.',
      confirmText: 'Sign out', danger: true,
      onConfirm: () => { try { localStorage.removeItem(SEEN_KEY) } catch { /* private mode */ } return clerk.signOut() },
    })} />
  </>
}
