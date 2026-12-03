import type { QuizResult } from "./learner-progress.js";

export type TextSize = "standard" | "large" | "larger";
export type SpeechSpeed = "slow" | "steady" | "quick";

export type Preferences = {
  highContrast: boolean;
  wideSpacing: boolean;
  plainLanguage: boolean;
  captions: boolean;
  readAloud: boolean;
  hapticFeedback: boolean;
  textSize: TextSize;
  speechSpeed: SpeechSpeed;
};

export type Learner = {
  id: string;
  name: string;
  grade: string;
  completedLessons: string[];
  preferences: Preferences;
  weeklyMinutes: number[];
  streak: number;
  lastActiveDate: string | null;
  weekStart: string;
  /** Furthest section index reached per lesson id. Optional so older saved learners still load. */
  lessonProgress?: Record<string, number>;
  /** Latest and best first-try practice scores, scoped to this learner and lesson. */
  quizResults?: Record<string, QuizResult>;
};

export const LEARNER_STORE_KEY = "kidokezo.learners";
export const ACTIVE_LEARNER_KEY = "kidokezo.activeLearner";
export const LEARNER_SYNC_CACHE_PREFIX = "kidokezo.syncedLearner.";

export function clearLocalLearnerData(
  storage: Pick<Storage, "length" | "key" | "removeItem">,
): void {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    .filter((key): key is string => key !== null);
  for (const key of keys) {
    if (
      key === LEARNER_STORE_KEY ||
      key === ACTIVE_LEARNER_KEY ||
      key.startsWith(LEARNER_SYNC_CACHE_PREFIX)
    ) {
      storage.removeItem(key);
    }
  }
}

export const DEFAULT_PREFERENCES: Preferences = {
  highContrast: false,
  wideSpacing: false,
  plainLanguage: false,
  captions: true,
  readAloud: true,
  hapticFeedback: false,
  textSize: "standard",
  speechSpeed: "steady",
};

const TEXT_SIZES: TextSize[] = ["standard", "large", "larger"];
const SPEEDS: SpeechSpeed[] = ["slow", "steady", "quick"];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function cleanPreferences(raw: unknown): Preferences {
  const r = isRecord(raw) ? raw : {};
  const flag = (key: string, fallback: boolean): boolean =>
    typeof r[key] === "boolean" ? (r[key] as boolean) : fallback;
  const d = DEFAULT_PREFERENCES;
  return {
    highContrast: flag("highContrast", d.highContrast),
    wideSpacing: flag("wideSpacing", d.wideSpacing),
    plainLanguage: flag("plainLanguage", d.plainLanguage),
    captions: flag("captions", d.captions),
    readAloud: flag("readAloud", d.readAloud),
    hapticFeedback: flag("hapticFeedback", d.hapticFeedback),
    textSize: TEXT_SIZES.includes(r.textSize as TextSize) ? (r.textSize as TextSize) : d.textSize,
    speechSpeed: SPEEDS.includes(r.speechSpeed as SpeechSpeed)
      ? (r.speechSpeed as SpeechSpeed)
      : d.speechSpeed,
  };
}

// Seven non-negative numbers, one per day. Anything else becomes an empty week.
function cleanWeek(raw: unknown): number[] {
  if (
    Array.isArray(raw) &&
    raw.length === 7 &&
    raw.every((m) => typeof m === "number" && Number.isFinite(m) && m >= 0 && m <= 10080)
  ) {
    return [...raw];
  }
  return [0, 0, 0, 0, 0, 0, 0];
}

function cleanQuizResult(raw: unknown): QuizResult | null {
  if (!isRecord(raw)) return null;
  const { latestScore, bestScore, total, attempts, completedAt } = raw;
  if (!isCount(latestScore) || !isCount(bestScore) || !isCount(total) || !isCount(attempts)) {
    return null;
  }
  if (total < 1 || attempts < 1 || latestScore > total || bestScore > total) return null;
  if (bestScore < latestScore) return null; // the best score can never be below the latest
  if (typeof completedAt !== "string" || completedAt.length > 40) return null;
  return { latestScore, bestScore, total, attempts, completedAt };
}

// Keeps the entries that pass `clean`. "__proto__" is skipped so a crafted file
// cannot change what the resulting object inherits.
function cleanMap<T>(
  raw: unknown,
  clean: (value: unknown) => T | null,
): Record<string, T> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === "__proto__") continue;
    const kept = clean(value);
    if (kept !== null) out[key] = kept;
  }
  return out;
}

export function cleanLearners(raw: unknown[]): Learner[] {
  const seen = new Set<string>();
  const out: Learner[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const { id, name } = item;
    if (typeof id !== "string" || id.length === 0 || seen.has(id)) continue;
    if (typeof name !== "string" || name.trim().length === 0) continue;
    seen.add(id);

    const learner: Learner = {
      id,
      name: name.slice(0, 60),
      grade: typeof item.grade === "string" ? item.grade.slice(0, 30) : "Other",
      completedLessons: Array.isArray(item.completedLessons)
        ? [...new Set(item.completedLessons.filter((l): l is string => typeof l === "string"))]
        : [],
      preferences: cleanPreferences(item.preferences),
      weeklyMinutes: cleanWeek(item.weeklyMinutes),
      streak: isCount(item.streak) ? item.streak : 0,
      lastActiveDate:
        typeof item.lastActiveDate === "string" && DATE_PATTERN.test(item.lastActiveDate)
          ? item.lastActiveDate
          : null,
      weekStart:
        typeof item.weekStart === "string" && DATE_PATTERN.test(item.weekStart)
          ? item.weekStart
          : "",
    };

    const progress = cleanMap(item.lessonProgress, (v) => (isCount(v) ? v : null));
    if (progress) learner.lessonProgress = progress;
    const quizResults = cleanMap(item.quizResults, cleanQuizResult);
    if (quizResults) learner.quizResults = quizResults;

    out.push(learner);
  }
  return out;
}

export type LoadedLearners =
  | { ok: true; learners: Learner[]; dropped: number }
  | { ok: false };

// `read` is a function so that even reading `window.localStorage` (which can throw
// when storage is blocked) happens inside the try.
export function readLearners(read: () => string | null): LoadedLearners {
  let raw: string | null;
  try {
    raw = read();
  } catch {
    return { ok: false };
  }
  if (raw === null) return { ok: true, learners: [], dropped: 0 };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false };
  }
  if (!Array.isArray(parsed)) return { ok: false };

  const learners = cleanLearners(parsed);
  return { ok: true, learners, dropped: parsed.length - learners.length };
}