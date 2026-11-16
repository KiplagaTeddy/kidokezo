import { createHash, randomBytes } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { redis } from './redis.js'
import type { Role } from '../../shared/authSchema.js'

const COOKIE = 'kidokezo_session'
const SESSION_SECONDS = 60 * 60 * 24 * 30

export type StoredUser = {
  id: string
  username: string
  role: Role
  passwordHash: string
  createdAt: number
}

export type SessionUser = { id: string; username: string; role: Role }

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

// Browsers only keep Secure cookies over HTTPS, so skip the flag for local development.
const isLocal = (req: VercelRequest) =>
  /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')

function cookieString(req: VercelRequest, value: string, maxAge: number): string {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`]
  if (!isLocal(req)) parts.push('Secure')
  return parts.join('; ')
}

export async function createSession(
  req: VercelRequest,
  res: VercelResponse,
  userId: string
): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  await redis.set(`session:${hashToken(token)}`, { userId }, { ex: SESSION_SECONDS })
  res.setHeader('Set-Cookie', cookieString(req, token, SESSION_SECONDS))
}

// Deletes the session on the server AND tells the browser to drop the cookie.
// Deleting only the cookie would leave a stolen copy of it working.
export async function destroySession(req: VercelRequest, res: VercelResponse): Promise<void> {
  const token = req.cookies?.[COOKIE]
  if (token) await redis.del(`session:${hashToken(token)}`)
  res.setHeader('Set-Cookie', cookieString(req, '', 0))
}

export async function getSessionUser(req: VercelRequest): Promise<SessionUser | null> {
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  const session = await redis.get<{ userId: string }>(`session:${hashToken(token)}`)
  if (!session) return null
  // Look the user up each time, so a deleted account loses access immediately.
  const user = await redis.get<StoredUser>(`user:${session.userId}`)
  if (!user) return null
  return { id: user.id, username: user.username, role: user.role }
}