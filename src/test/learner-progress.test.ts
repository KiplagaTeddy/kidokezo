import { describe, expect, it } from "vitest";

import { updateQuizResult, type QuizResult } from "@/components/kidokezo/learner-progress";

describe("updateQuizResult", () => {
  it("tracks the latest and best scores and increments attempts", () => {
    const previous: QuizResult = {
      latestScore: 3,
      bestScore: 4,
      total: 5,
      attempts: 2,
      completedAt: "2025-01-01T10:00:00.000Z",
    };

    expect(updateQuizResult(previous, 2, 5, "2025-01-02T10:00:00.000Z")).toEqual({
      latestScore: 2,
      bestScore: 4,
      total: 5,
      attempts: 3,
      completedAt: "2025-01-02T10:00:00.000Z",
    });
  });

  it("starts a fresh result when the question count changes", () => {
    const previous: QuizResult = {
      latestScore: 3,
      bestScore: 4,
      total: 5,
      attempts: 2,
      completedAt: "2025-01-01T10:00:00.000Z",
    };

    expect(updateQuizResult(previous, 1, 3, "2025-01-02T10:00:00.000Z")).toEqual({
      latestScore: 1,
      bestScore: 1,
      total: 3,
      attempts: 1,
      completedAt: "2025-01-02T10:00:00.000Z",
    });
  });
});
