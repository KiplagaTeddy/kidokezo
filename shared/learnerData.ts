import { cleanLearners, type Learner } from "../src/components/kidokezo/learner-store.js";

export type SyncedLearnerRecord = {
  learner: Learner;
  version: number;
};

export type LearnerDataCheck =
  | { ok: true; learner: Learner }
  | { ok: false; error: string };

const MAX_LEARNER_DATA_CHARS = 64_000;

export function validateSyncedLearner(value: unknown): LearnerDataCheck {
  let serialized: string;
  try {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) return { ok: false, error: "Learner data must be valid JSON." };
    serialized = encoded;
  } catch {
    return { ok: false, error: "Learner data must be valid JSON." };
  }
  if (serialized.length > MAX_LEARNER_DATA_CHARS) {
    return { ok: false, error: "Learner data is too large to sync." };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Learner data must be a profile." };
  }

  const [learner] = cleanLearners([value]);
  if (!learner) return { ok: false, error: "Learner data is not valid." };
  return { ok: true, learner };
}
