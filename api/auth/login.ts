import type { VercelRequest, VercelResponse } from '@vercel/node'
import { redis } from '../_lib/redis.js'
import { isRateLimited, isRateLimitedFor } from '../_lib/rateLimit.js'
import { hashPassword, verifyPassword } from '../_lib/password.js'
import { createSession, type StoredUser } from '../_lib/session.js'
import { AUTH_LIMITS, normalizeUsername } from '../../shared/authSchema.js'

const WRONG = 'Wrong username or password.'

// Used when the username doesn't exist, so we still do the same slow hashing
// work and the response time doesn't reveal whether the account exists.
let dummyHash: Promise<string> | undefined
const getDummyHash = () => (dummyHash ??= hashPassword('not-a-real-password'))

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST to sign in.' })
  }
  // Loose limit per address: a whole class may share one school network.
  if (await isRateLimited(req, res, 'login-ip', 200, 10 * 60)) return

  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'The request was not valid JSON.' })
    }
  }
  const { username: rawName, password } = (body ?? {}) as Record<string, unknown>
  if (typeof rawName !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Please enter your username and password.' })
  }
  const username = normalizeUsername(rawName)
  if (username.length === 0 || username.length > 64) {
    return res.status(401).json({ error: WRONG })
  }

  // Strict limit per username, counted whether or not the account exists.
  if (await isRateLimitedFor(res, 'login-user', username, 10, 15 * 60)) return

  // Too long to be a real password: refuse before spending CPU hashing it.
  if (password.length > AUTH_LIMITS.passwordMax) {
    return res.status(401).json({ error: WRONG })
  }

  try {
    const redisClient = redis
    if (!redisClient) {
      return res.status(503).json({ error: "Account storage is not configured." })
    }
    const id = await redisClient.get<string>(`username:${username}`)
    const user = id ? await redisClient.get<StoredUser>(`user:${id}`) : null

    const ok = user
      ? await verifyPassword(password, user.passwordHash)
      : (await verifyPassword(password, await getDummyHash()), false)

    if (!user || !ok) return res.status(401).json({ error: WRONG })

    await createSession(req, res, user.id)
    return res
      .status(200)
      .json({ user: { id: user.id, username: user.username, role: user.role } })
  } catch {
    return res.status(500).json({ error: 'Could not sign in. Please try again.' })
  }
}