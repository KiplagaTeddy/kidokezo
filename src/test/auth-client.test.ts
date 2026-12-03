import { afterEach, describe, expect, it, vi } from "vitest";

import { registerAccount } from "@/lib/auth-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("registerAccount", () => {
  it("sends the complete registration payload to the API", async () => {
    const user = { id: "account-1", username: "testuser", role: "learner" as const };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const payload = {
      username: "testuser",
      email: "test@example.com",
      password: "password123",
      role: "learner" as const,
    };
    const result = await registerAccount(payload);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/register",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
    expect(result).toEqual({ ok: true, user });
  });
});
