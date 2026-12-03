import { createHash, randomBytes } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { redis } from "./redis.js";

export type StoredUser = {
  id: string;
  username: string;
  email: string;
  role: "teacher" | "learner";
  passwordHash: string;
  createdAt: number;
};

export type PublicUser = Pick<StoredUser, "id" | "username" | "role">;

const SESSION_COOKIE = "kidokezo_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readCookie(req: VercelRequest): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  const pair = header.split(";").map((part) => part.trim()).find((part) =>
    part.startsWith(`${SESSION_COOKIE}=`)
  );
  if (!pair) return null;
  return decodeURIComponent(pair.slice(pair.indexOf("=") + 1));
}

function cookieOptions(req: VercelRequest): string {
  const secure = process.env.NODE_ENV === "production" || req.headers["x-forwarded-proto"] === "https";
  return [
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
    secure ? "Secure" : "",
  ].filter(Boolean).join("; ");
}

export async function createSession(
  req: VercelRequest,
  res: VercelResponse,
  userId: string,
): Promise<void> {
  if (!redis) throw new Error("Redis is not configured");
  const token = randomBytes(32).toString("base64url");
  await redis.set(`session:${tokenHash(token)}`, userId, { ex: SESSION_TTL_SECONDS });
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(req)}`);
}

export async function destroySession(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (redis) {
    const token = readCookie(req);
    if (token) await redis.del(`session:${tokenHash(token)}`);
  }
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
}

export async function getSessionUser(req: VercelRequest): Promise<PublicUser | null> {
  if (!redis) return null;
  const token = readCookie(req);
  if (!token) return null;
  const userId = await redis.get<string>(`session:${tokenHash(token)}`);
  if (!userId) return null;
  const user = await redis.get<StoredUser>(`user:${userId}`);
  if (!user) return null;
  return { id: user.id, username: user.username, role: user.role };
}
