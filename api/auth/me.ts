import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getSessionUser } from '../_lib/session.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Use GET.' })
  }
  try {
    const user = await getSessionUser(req)
    res.setHeader('Cache-Control', 'no-store')
    if (!user) return res.status(401).json({ error: 'Not signed in.' })
    return res.status(200).json({ user })
  } catch {
    return res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
}