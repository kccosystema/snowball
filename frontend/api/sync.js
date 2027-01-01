// GET and PUT /api/sync: the signed-in account's document (api/_sync-core.js has the rule).
// GET ?head=1 answers the revision alone, which is what a device polls.
import { userOf } from './_auth.js'
import { db } from './_db.js'
import { handle } from './_sync-core.js'
import { CLERK_ISSUER, databaseNames } from './_config.js'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const store = db()
    if (!store) return res.status(503).json({ error: 'no database', code: 'no-database', found: databaseNames() })
    const uid = await userOf(req.headers.authorization, { issuer: CLERK_ISSUER })
    const out = await handle({ store, uid, method: req.method, head: req.query?.head === '1', body: req.body })
    res.status(out.status).json(out.body)
  } catch (e) {
    console.error('sync failed', e)
    res.status(500).json({ error: 'server error' })
  }
}
