import type { VercelRequest, VercelResponse } from "@vercel/node";
import { validateSyncedLearner } from "../shared/learnerData.js";
import { getSessionUser } from "./_lib/session.js";
import { redis } from "./_lib/redis.js";
import { readLearnerData, saveLearnerData } from "./_lib/learnerData.js";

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

    if (req.method === "GET") {
      return res.status(200).json({ record: await readLearnerData(user.id) });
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

    const result = await saveLearnerData(
      user.id,
      checked.learner,
      body.expectedVersion as number,
    );
    if (!result.ok) {
      return res.status(409).json({
        error: "Newer learner data is already saved.",
        record: result.record,
      });
    }
    return res.status(200).json({ record: result.record });
  } catch {
    return res.status(500).json({ error: "Learner data service is unavailable. Please try again." });
  }
}
