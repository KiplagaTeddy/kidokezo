import { randomUUID } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { redis } from '../_lib/redis.js'
import { isRateLimited } from '../_lib/rateLimit.js'
import { hashPassword } from '../_lib/password.js'
import { createSession, type StoredUser } from '../_lib/session.js'
import { validateRegistration } from '../../shared/authSchema.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST to register.' })
  }
  // Generous, because a whole class may register from one school network.
  if (await isRateLimited(req, res, 'register', 100, 60 * 60)) return

  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'The request was not valid JSON.' })
    }
  }
  const check = validateRegistration(body)
  if (!check.ok) return res.status(400).json({ error: check.error })

  try {
    const redisClient = redis
    if (!redisClient) {
      return res.status(503).json({ error: "Account storage is not configured." });
    }
    const id = randomUUID()
    const user: StoredUser = {
      id,
      username: check.username,
      email: check.email,
      role: check.role,
      passwordHash: await hashPassword(check.password),
      createdAt: Date.now(),
    }

    // Order matters: save the user first, then claim the username last.
    // If anything fails in between, we're left with a harmless unused record
    // instead of a username that's claimed by nobody.
    await redisClient.set(`user:${id}`, user)
    const claimed = await redisClient.set(`username:${check.username}`, id, { nx: true })
    if (claimed !== 'OK') {
      await redisClient.del(`user:${id}`)
      return res.status(409).json({ error: 'That username is already taken. Please choose another.' })
    }

    await createSession(req, res, id)
    return res.status(201).json({ user: { id, username: user.username, role: user.role } })
  } catch {
    return res.status(500).json({ error: 'Could not create the account. Please try again.' })
  }
}