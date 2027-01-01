// Settings of the account API (this fork's Vercel functions). Files that start with "_" are
// helpers, not routes.
//
// CLERK_ISSUER is the address of the Clerk instance whose sign-ins are accepted: the same instance
// the publishable key in vercel.json names (the key is that host, base64). Change both together.
export const CLERK_ISSUER = process.env.CLERK_ISSUER || 'https://evolving-roughy-2785.clerk.accounts.dev'
// The Neon integration on Vercel sets DATABASE_URL; any Postgres address works (Supabase too).
// Connected with a custom prefix, the names carry it (STORAGE_DATABASE_URL), so any name that ends
// the same way counts.
const named = end => Object.keys(process.env).filter(k => k.endsWith(end) && process.env[k]).sort()[0]
export const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env[named('DATABASE_URL')] || process.env[named('POSTGRES_URL')] || ''
/** The names (never the values) of settings that look like a database's, to say what is missing. */
export const databaseNames = () => Object.keys(process.env).filter(k => /DATABASE|POSTGRES|PG|NEON/.test(k)).sort()
