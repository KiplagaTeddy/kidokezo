import type { VercelRequest, VercelResponse } from "@vercel/node";
import { validateSyncedLearner, type SyncedLearnerRecord } from "../shared/learnerData.js";
import { getSessionUser } from "./_lib/session.js";
import { redis } from "./_lib/redis.js";

const SAVE_LEARNER_IF_VERSION_MATCHES = `
local current = redis.call("GET", KEYS[1])
local currentVersion = 0
if current then
  currentVersion = cjson.decode(current).version
end
if currentVersion ~= tonumber(ARGV[1]) then
  return {0, current or ""}
end
redis.call("SET", KEYS[1], ARGV[2])
return {1, ARGV[2]}
`;

function parseBody(body: unknown): unknown | null {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSyncedLearnerRecord(value: unknown): value is SyncedLearnerRecord {
  if (!isRecord(value) || !Number.isSafeInteger(value.version) || (value.version as number) < 1) {
    return false;
  }
  const checked = validateSyncedLearner(value.learner);
  return checked.ok;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "PUT") {
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Use GET or PUT." });
  }
  if (!redis) return res.status(503).json({ error: "Account storage is not configured." });

  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    if (user.role !== "learner") {
      return res.status(403).json({ error: "Only learner accounts can sync learner data." });
    }

    const key = `learner-data:${user.id}`;
    if (req.method === "GET") {
      const record = await redis.get<unknown>(key);
      if (record === null) return res.status(200).json({ record: null });
      if (!isSyncedLearnerRecord(record)) {
        return res.status(500).json({ error: "Saved learner data could not be read." });
      }
      const checked = validateSyncedLearner(record.learner);
      if (!checked.ok) return res.status(500).json({ error: "Saved learner data could not be read." });
      return res.status(200).json({ record: { ...record, learner: checked.learner } });
    }

    const body = parseBody(req.body);
    if (
      !isRecord(body) ||
      !Number.isSafeInteger(body.expectedVersion) ||
      (body.expectedVersion as number) < 0 ||
      (body.expectedVersion as number) >= Number.MAX_SAFE_INTEGER
    ) {
      return res.status(400).json({ error: "A valid expected version is required." });
    }
    const checked = validateSyncedLearner(body.learner);
    if (!checked.ok) return res.status(400).json({ error: checked.error });

    const nextRecord: SyncedLearnerRecord = {
      learner: checked.learner,
      version: (body.expectedVersion as number) + 1,
    };
    const result = await redis.eval<unknown[], [number, string]>(
      SAVE_LEARNER_IF_VERSION_MATCHES,
      [key],
      [String(body.expectedVersion), JSON.stringify(nextRecord)],
    );
    if (!Array.isArray(result) || result.length !== 2) {
      return res.status(500).json({ error: "Learner data could not be saved." });
    }

    const current = result[1] ? JSON.parse(result[1]) as unknown : null;
    if (result[0] !== 1) {
      if (current !== null && !isSyncedLearnerRecord(current)) {
        return res.status(500).json({ error: "Saved learner data could not be read." });
      }
      if (current === null) {
        return res.status(409).json({ error: "Newer learner data is already saved.", record: null });
      }
      const currentLearner = validateSyncedLearner(current.learner);
      if (!currentLearner.ok) return res.status(500).json({ error: "Saved learner data could not be read." });
      return res.status(409).json({
        error: "Newer learner data is already saved.",
        record: { ...current, learner: currentLearner.learner },
      });
    }
    return res.status(200).json({ record: nextRecord });
  } catch {
    return res.status(500).json({ error: "Learner data service is unavailable. Please try again." });
  }
}
