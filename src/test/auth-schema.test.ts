import { describe, expect, it } from "vitest";

import { validateRegistration } from "../../shared/authSchema";

describe("registration validation", () => {
  it("accepts a valid teacher", () => {
    expect(validateRegistration({
      username: " Teacher_One ",
      password: "correct-horse",
      role: "teacher",
    })).toEqual({
      ok: true,
      username: "teacher_one",
      password: "correct-horse",
      role: "teacher",
    });
  });

  it("rejects short, invalid, and oversized values", () => {
    expect(validateRegistration({
      username: "x",
      password: "short",
      role: "learner",
    }).ok).toBe(false);
    expect(validateRegistration({
      username: "valid-user",
      password: "x".repeat(129),
      role: "learner",
    }).ok).toBe(false);
  });

  it("rejects unsupported roles", () => {
    expect(validateRegistration({
      username: "valid-user",
      password: "correct-horse",
      role: "admin",
    }).ok).toBe(false);
  });
});
