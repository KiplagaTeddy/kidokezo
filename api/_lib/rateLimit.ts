import { createHash } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { redis } from './redis.js'

// We only ever store a short hash of the identity (an IP or a username),
// never the raw value.
const shortHash = (value: string) =>
  createHash('sha256').update(value).digest('hex').slice(0, 16)

function clientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
    ?.split(',')[0]
    ?.trim()
  return first || (req.headers['x-real-ip'] as string | undefined) || 'unknown'
}

// Counts requests for any identity string. Returns true if the request was
// refused (a 429 has already been sent, so the handler should just `return`).
export async function isRateLimitedFor(
  res: VercelResponse,
  scope: string,
  identity: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  try {
    const now = Math.floor(Date.now() / 1000)
    const windowId = Math.floor(now / windowSeconds)
    const key = `rl:${scope}:${shortHash(identity)}:${windowId}`

    const [count] = await redis
      .pipeline()
      .incr(key)
      .expire(key, windowSeconds)
      .exec<[number, number]>()

    if (count > limit) {
      const retryAfter = (windowId + 1) * windowSeconds - now
      res.setHeader('Retry-After', String(retryAfter))
      res.status(429).json({
        error: `Too many requests. Please wait ${Math.ceil(retryAfter / 60)} minute(s) and try again.`,
      })
      return true
    }
    return false
  } catch {
    // The limiter is a guard, not the feature: if it breaks, let the request through.
    return false
  }
}

// Limit per client address, as before.
export function isRateLimited(
  req: VercelRequest,
  res: VercelResponse,
  scope: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  return isRateLimitedFor(res, scope, clientIp(req), limit, windowSeconds)
}