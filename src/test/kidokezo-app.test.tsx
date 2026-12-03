import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { KidokezoApp } from "@/components/kidokezo/kidokezo-app";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Kidokezo learner flow", () => {
  it("requires account access before showing learning content", () => {
    vi.stubGlobal("window", {
      localStorage: { length: 0, key: () => null, removeItem: vi.fn() },
    });

    const markup = renderToStaticMarkup(<KidokezoApp />);

    expect(markup).toContain("Learning starts with you.");
    expect(markup).toContain("Sign in or create an account");
    expect(markup).not.toContain('aria-labelledby="library-title"');
    expect(markup).not.toContain('aria-labelledby="week-title"');
  });

  it("does not grant content access from legacy browser learner data", () => {
    const values = new Map<string, string>([
      ["kidokezo.learners", JSON.stringify([{ name: "Legacy learner" }])],
      ["kidokezo.activeLearner", "legacy-id"],
      ["kidokezo.syncedLearner.account-1", JSON.stringify({ learner: { name: "Cached learner" } })],
    ]);
    vi.stubGlobal("window", {
      localStorage: {
        get length() { return values.size; },
        key: (index: number) => [...values.keys()][index] ?? null,
        removeItem: (key: string) => values.delete(key),
      },
    });

    const markup = renderToStaticMarkup(<KidokezoApp />);

    expect(markup).toContain("Sign in or create an account");
    expect(markup).not.toContain("Legacy learner");
    expect(markup).not.toContain("Cached learner");
    expect(markup).not.toContain('aria-labelledby="library-title"');
  });
});
