import { describe, expect, it } from "vitest";

import { validateSyncedLearner } from "../../shared/learnerData";

const learner = {
  id: "local-1",
  name: "Demo Learner",
  grade: "Class 4",
  completedLessons: ["water-cycle"],
  preferences: {
    highContrast: false,
    wideSpacing: false,
    plainLanguage: false,
    captions: true,
    readAloud: true,
    hapticFeedback: false,
    textSize: "standard",
    speechSpeed: "steady",
  },
  weeklyMinutes: [0, 5, 0, 0, 0, 0, 0],
  streak: 1,
  lastActiveDate: "2026-12-01",
  weekStart: "2026-11-30",
  lessonProgress: { "water-cycle": 2 },
  quizResults: {},
};

describe("validateSyncedLearner", () => {
  it("accepts a profile and removes fields outside the learner schema", () => {
    const result = validateSyncedLearner({ ...learner, unrelated: "discarded" });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.learner.name).toBe("Demo Learner");
      expect("unrelated" in result.learner).toBe(false);
    }
  });

  it("rejects non-profile input", () => {
    expect(validateSyncedLearner(null).ok).toBe(false);
    expect(validateSyncedLearner([learner]).ok).toBe(false);
    expect(validateSyncedLearner({ id: "", name: "" }).ok).toBe(false);
  });

  it("rejects oversized payloads before cleaning", () => {
    const result = validateSyncedLearner({ ...learner, extra: "x".repeat(65_000) });

    expect(result).toEqual({ ok: false, error: "Learner data is too large to sync." });
  });
});
