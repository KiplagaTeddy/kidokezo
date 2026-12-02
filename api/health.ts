import type { VercelRequest, VercelResponse } from "@vercel/node";
import { redis } from "./_lib/redis.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Use GET." });
  }

  res.setHeader("Cache-Control", "no-store");
  if (!redis) {
    return res.status(503).json({ status: "unavailable", reason: "Redis configuration is missing." });
  }

  try {
    const ping = await redis.ping();
    return res.status(200).json({ status: ping === "PONG" ? "ok" : "degraded" });
  } catch {
    return res.status(503).json({ status: "unavailable", reason: "Redis is not reachable." });
  }
}
