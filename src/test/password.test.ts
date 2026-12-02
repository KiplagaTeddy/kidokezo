import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../../api/_lib/password";

describe("password hashing", () => {
  it("verifies the correct password", async () => {
    const stored = await hashPassword("correct-horse");
    expect(await verifyPassword("correct-horse", stored)).toBe(true);
  });

  it("rejects the wrong password", async () => {
    const stored = await hashPassword("correct-horse");
    expect(await verifyPassword("wrong-horse", stored)).toBe(false);
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("password", "not-a-valid-hash")).toBe(false);
  });

  it("uses a unique salt for repeated hashes", async () => {
    const first = await hashPassword("same-password");
    const second = await hashPassword("same-password");
    expect(first).not.toBe(second);
  });
});
