// Settings of the account API (this fork's Vercel functions). Files that start with "_" are
// helpers, not routes.
//
// CLERK_ISSUER is the address of the Clerk instance whose sign-ins are accepted: the same instance
// the publishable key in vercel.json names (the key is that host, base64). Change both together.
export const CLERK_ISSUER = process.env.CLERK_ISSUER || 'https://evolving-roughy-2785.clerk.accounts.dev'
// The Neon integration on Vercel sets DATABASE_URL; any Postgres address works (Supabase too).
export const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
