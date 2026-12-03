import { describe, expect, it } from "vitest";

import { validateRegistration } from "../../shared/authSchema";

describe("registration validation", () => {
  it("accepts a valid teacher", () => {
    expect(validateRegistration({
      username: " Teacher_One ",
      email: "  Teacher@Example.com ",
      password: "correct-horse",
      role: "teacher",
    })).toEqual({
      ok: true,
      username: "teacher_one",
      email: "teacher@example.com",
      password: "correct-horse",
      role: "teacher",
    });
  });

  it("rejects malformed or oversized email addresses", () => {
    expect(validateRegistration({
      username: "valid-user",
      email: "not-an-email",
      password: "correct-horse",
      role: "learner",
    })).toMatchObject({ ok: false, field: "email" });
    expect(validateRegistration({
      username: "valid-user",
      email: `${"a".repeat(250)}@example.com`,
      password: "correct-horse",
      role: "learner",
    })).toMatchObject({ ok: false, field: "email" });
  });

  it("rejects short, invalid, and oversized values", () => {
    expect(validateRegistration({
      username: "x",
      email: "test@example.com",
      password: "short",
      role: "learner",
    }).ok).toBe(false);
    expect(validateRegistration({
      username: "valid-user",
      email: "test@example.com",
      password: "x".repeat(129),
      role: "learner",
    }).ok).toBe(false);
  });

  it("rejects unsupported roles", () => {
    expect(validateRegistration({
      username: "valid-user",
      email: "test@example.com",
      password: "correct-horse",
      role: "admin",
    }).ok).toBe(false);
  });
});
