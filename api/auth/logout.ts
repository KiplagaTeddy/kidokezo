import type { VercelRequest, VercelResponse } from '@vercel/node'
import { destroySession } from '../_lib/session.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST to sign out.' })
  }
  try {
    await destroySession(req, res)
    return res.status(200).json({ ok: true })
  } catch {
    return res.status(500).json({ error: 'Could not sign out. Please try again.' })
  }
}
