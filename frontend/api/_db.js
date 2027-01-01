// The Postgres behind the account API: one table, one row per user. Plain SQL through `pg`, so it
// runs on Neon now and on any other Postgres later.
import pg from 'pg'
import { DATABASE_URL } from './_config.js'

let pool = null
let ready = null
const TABLE = `create table if not exists hugeaf_profiles (
  user_id text primary key,
  rev integer not null default 0,
  state jsonb not null,
  clients jsonb,
  updated_at timestamptz not null default now()
)`

export function db(url = DATABASE_URL) {
  if (!url) return null
  if (!pool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url)
    pool = new pg.Pool({ connectionString: url, max: 3, ...(local ? {} : { ssl: { rejectUnauthorized: true } }) })
    ready = pool.query(TABLE)
  }
  return {
    async get(uid) {
      await ready
      const r = await pool.query('select rev, state, clients from hugeaf_profiles where user_id = $1', [uid])
      return r.rows[0] || null
    },
    // One statement, so the compare and the write cannot be split by another device's write.
    async put(uid, baseRev, doc) {
      await ready
      const r = await pool.query(
        `insert into hugeaf_profiles (user_id, rev, state, clients) values ($1, 1, $2, $3)
         on conflict (user_id) do update set rev = hugeaf_profiles.rev + 1, state = excluded.state, clients = excluded.clients, updated_at = now()
         where hugeaf_profiles.rev = $4
         returning rev`,
        [uid, JSON.stringify(doc.state), doc.clients == null ? null : JSON.stringify(doc.clients), baseRev])
      if (!r.rows[0]) return null
      // A first write claims revision 1: only right when the device believed there was nothing yet.
      return r.rows[0].rev
    },
  }
}
