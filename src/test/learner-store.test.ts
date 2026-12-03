import { describe, expect, it } from "vitest";
import {
  ACTIVE_LEARNER_KEY,
  cleanLearners,
  DEFAULT_PREFERENCES,
  LEARNER_STORE_KEY,
  LEARNER_SYNC_CACHE_PREFIX,
  clearLocalLearnerData,
  readLearners,
} from "../components/kidokezo/learner-store";

const good = {
  id: "a1",
  name: "Amina",
  grade: "Class 4",
  completedLessons: ["water-cycle"],
  preferences: { ...DEFAULT_PREFERENCES, highContrast: true },
  weeklyMinutes: [0, 5, 0, 0, 0, 0, 0],
  streak: 2,
  lastActiveDate: "2026-12-01",
  weekStart: "2026-11-30",
  lessonProgress: { "water-cycle": 2 },
  quizResults: {
    "water-cycle": {
      latestScore: 2,
      bestScore: 3,
      total: 3,
      attempts: 2,
      completedAt: "2026-12-01T10:00:00.000Z",
    },
  },
};

describe("cleanLearners", () => {
  it("bounds profile names and grade labels", () => {
    const [learner] = cleanLearners([{
      id: "bounded",
      name: "x".repeat(80),
      grade: "g".repeat(80),
    }]);
    expect(learner.name).toHaveLength(60);
    expect(learner.grade).toHaveLength(30);
  });

  it("keeps a valid learner unchanged", () => {
    expect(cleanLearners([good])).toEqual([good]);
  });

  it("drops entries that cannot be used", () => {
    const result = cleanLearners([
      null,
      5,
      "x",
      {},
      { id: "", name: "A" },
      { id: "b" },
      { id: "c", name: "   " },
      good,
    ]);
    expect(result.map((l) => l.id)).toEqual(["a1"]);
  });

  it("drops duplicate ids", () => {
    expect(cleanLearners([good, { ...good, name: "Copy" }])).toHaveLength(1);
  });

  it("fills missing fields with safe defaults", () => {
    const [learner] = cleanLearners([{ id: "z", name: "Zuri" }]);
    expect(learner.preferences).toEqual(DEFAULT_PREFERENCES);
    expect(learner.weeklyMinutes).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(learner.streak).toBe(0);
    expect(learner.lastActiveDate).toBeNull();
    expect(learner.grade).toBe("Other");
    expect(learner.completedLessons).toEqual([]);
  });

  it("replaces invalid preference values", () => {
    const bad = { ...good, preferences: { textSize: "huge", speechSpeed: 7, captions: "yes" } };
    const [learner] = cleanLearners([bad]);
    expect(learner.preferences.textSize).toBe("standard");
    expect(learner.preferences.speechSpeed).toBe("steady");
    expect(learner.preferences.captions).toBe(true);
  });

  it("rejects impossible quiz scores", () => {
    const impossible = { latestScore: 5, bestScore: 5, total: 3, attempts: 1, completedAt: "x" };
    const backwards = { latestScore: 3, bestScore: 1, total: 3, attempts: 1, completedAt: "x" };
    const [learner] = cleanLearners([
      { ...good, quizResults: { ...good.quizResults, bad1: impossible, bad2: backwards } },
    ]);
    expect(Object.keys(learner.quizResults ?? {})).toEqual(["water-cycle"]);
  });

  it("ignores __proto__ keys", () => {
    const hostile = JSON.parse(
      '{"id":"p","name":"P",' +
        '"lessonProgress":{"__proto__":3,"ok":1},' +
        '"quizResults":{"__proto__":{"latestScore":1,"bestScore":1,"total":1,"attempts":1,"completedAt":"x"}}}',
    );
    const [learner] = cleanLearners([hostile]);
    expect(learner.lessonProgress).toEqual({ ok: 1 });
    expect(Object.getPrototypeOf(learner.quizResults)).toBe(Object.prototype);
    expect(Object.keys(learner.quizResults ?? {})).toEqual([]);
  });
});

describe("readLearners", () => {
  it("treats a missing key as an empty list", () => {
    expect(readLearners(() => null)).toEqual({ ok: true, learners: [], dropped: 0 });
  });

  it("reports unreadable storage instead of an empty list", () => {
    expect(readLearners(() => "{broken").ok).toBe(false);
    expect(readLearners(() => '{"a":1}').ok).toBe(false);
    expect(
      readLearners(() => {
        throw new Error("blocked");
      }).ok,
    ).toBe(false);
  });

  it("counts entries it had to drop", () => {
    const result = readLearners(() => JSON.stringify([null, good]));
    expect(result.ok && result.dropped).toBe(1);
    expect(result.ok && result.learners).toHaveLength(1);
  });
});

describe("clearLocalLearnerData", () => {
  it("removes old local profiles and sync caches without touching unrelated data", () => {
    const values = new Map([
      [LEARNER_STORE_KEY, JSON.stringify([good])],
      [ACTIVE_LEARNER_KEY, good.id],
      [`${LEARNER_SYNC_CACHE_PREFIX}account-1`, JSON.stringify({ learner: good })],
      ["kidokezo.teacherPlans.teacher-1", "[]"],
      ["unrelated-setting", "value"],
    ]);
    const storage = {
      get length() {
        return values.size;
      },
      key: (index: number) => [...values.keys()][index] ?? null,
      removeItem: (key: string) => values.delete(key),
    };

    clearLocalLearnerData(storage);

    expect([...values.keys()]).toEqual(["kidokezo.teacherPlans.teacher-1", "unrelated-setting"]);
  });
});