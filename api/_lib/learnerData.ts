import { redis } from "./redis.js";
import { validateSyncedLearner, type SyncedLearnerRecord } from "../../shared/learnerData.js";
import type { Learner } from "../../src/components/kidokezo/learner-store.js";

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

export function isSyncedLearnerRecord(value: unknown): value is SyncedLearnerRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!Number.isSafeInteger(record.version) || (record.version as number) < 1) return false;
  return validateSyncedLearner(record.learner).ok;
}

export async function readLearnerData(userId: string): Promise<SyncedLearnerRecord | null> {
  if (!redis) throw new Error("Learner data storage is not configured.");
  const record = await redis.get<unknown>(`learner-data:${userId}`);
  if (record === null) return null;
  if (!isSyncedLearnerRecord(record)) throw new Error("Saved learner data could not be read.");
  const checked = validateSyncedLearner(record.learner);
  if (!checked.ok) throw new Error("Saved learner data could not be read.");
  return { ...record, learner: checked.learner };
}

export type SaveLearnerDataResult =
  | { ok: true; record: SyncedLearnerRecord }
  | { ok: false; record: SyncedLearnerRecord | null };

export async function saveLearnerData(
  userId: string,
  learner: Learner,
  expectedVersion: number,
): Promise<SaveLearnerDataResult> {
  if (!redis) throw new Error("Learner data storage is not configured.");
  if (
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    expectedVersion >= Number.MAX_SAFE_INTEGER
  ) throw new Error("A valid learner data version is required.");
  const checked = validateSyncedLearner(learner);
  if (!checked.ok) throw new Error(checked.error);
  const nextRecord = { learner: checked.learner, version: expectedVersion + 1 };
  const result = await redis.eval<unknown[], [number, string]>(
    SAVE_LEARNER_IF_VERSION_MATCHES,
    [`learner-data:${userId}`],
    [String(expectedVersion), JSON.stringify(nextRecord)],
  );
  if (!Array.isArray(result) || result.length !== 2) {
    throw new Error("Learner data could not be saved.");
  }
  if (result[0] === 1) return { ok: true, record: nextRecord };
  const current = result[1] ? JSON.parse(result[1]) as unknown : null;
  if (current === null) return { ok: false, record: null };
  if (!isSyncedLearnerRecord(current)) throw new Error("Saved learner data could not be read.");
  const latest = validateSyncedLearner(current.learner);
  if (!latest.ok) throw new Error("Saved learner data could not be read.");
  return { ok: false, record: { ...current, learner: latest.learner } };
}
