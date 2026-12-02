import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { KidokezoApp } from "@/components/kidokezo/kidokezo-app";

const learner = {
  id: "learner-test-1",
  name: "Test learner",
  grade: "Class 4",
  completedLessons: [],
  practiceCompleted: false,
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
  weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
  streak: 0,
  lastActiveDate: null,
  weekStart: "2026-11-30",
  lessonProgress: {},
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Kidokezo learner flow", () => {
  it("shows setup instead of inventing a learner when the device is new", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: () => null },
    });

    const markup = renderToStaticMarkup(<KidokezoApp />);

    expect(markup).toContain("Who is learning?");
    expect(markup).toContain("Use a nickname");
    expect(markup).not.toContain("Amani");
  });

  it("loads the saved learner profile from this browser", () => {
    const values = new Map([
      ["kidokezo.learners", JSON.stringify([learner])],
      ["kidokezo.activeLearner", learner.id],
    ]);
    vi.stubGlobal("window", {
      localStorage: { getItem: (key: string) => values.get(key) ?? null },
    });

    const markup = renderToStaticMarkup(<KidokezoApp />);

    expect(markup).toContain("Good to see you, Test learner.");
    expect(markup).toContain("Class 4 learner");
  });
});
