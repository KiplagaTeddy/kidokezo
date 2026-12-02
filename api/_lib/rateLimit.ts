import type { VercelRequest, VercelResponse } from "@vercel/node";
import { redis } from "./redis.js";

function clientAddress(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress ?? "unknown";
}

async function limited(
  res: VercelResponse,
  namespace: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  if (!redis) {
    res.status(503).json({ error: "Account storage is not configured." });
    return true;
  }
  const key = `ratelimit:${namespace}:${identifier}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, windowSeconds);
  if (count <= limit) return false;

  res.setHeader("Retry-After", String(windowSeconds));
  res.status(429).json({ error: "Too many attempts. Please try again later." });
  return true;
}

export function isRateLimited(
  req: VercelRequest,
  res: VercelResponse,
  namespace: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  return limited(res, namespace, clientAddress(req).replace(/[^a-zA-Z0-9.:_-]/g, "_"), limit, windowSeconds);
}

export function isRateLimitedFor(
  res: VercelResponse,
  namespace: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const safe = encodeURIComponent(identifier).replace(/\./g, "_").slice(0, 120);
  return limited(res, namespace, safe, limit, windowSeconds);
}
