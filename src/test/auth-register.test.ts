import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const mocks = vi.hoisted(() => ({
  redis: {
    del: vi.fn(),
    set: vi.fn(),
  },
  isRateLimited: vi.fn(),
  hashPassword: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("../../api/_lib/redis.js", () => ({ redis: mocks.redis }));
vi.mock("../../api/_lib/rateLimit.js", () => ({ isRateLimited: mocks.isRateLimited }));
vi.mock("../../api/_lib/password.js", () => ({ hashPassword: mocks.hashPassword }));
vi.mock("../../api/_lib/session.js", () => ({ createSession: mocks.createSession }));

import handler from "../../api/auth/register";

function responseStub() {
  const response = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
      return this;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return response as unknown as VercelResponse & typeof response;
}

function requestStub(body: unknown) {
  return { method: "POST", body, headers: {} } as VercelRequest;
}

describe("account registration API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isRateLimited.mockResolvedValue(false);
    mocks.hashPassword.mockResolvedValue("hashed-password");
    mocks.redis.set.mockResolvedValue("OK");
    mocks.createSession.mockResolvedValue(undefined);
  });

  it("stores the validated email without exposing it in the public account response", async () => {
    const response = responseStub();

    await handler(requestStub({
      username: "testuser",
      email: "  TEST@example.com ",
      password: "password123",
      role: "learner",
    }), response);

    expect(response.statusCode).toBe(201);
    expect(mocks.redis.set).toHaveBeenCalledTimes(2);
    expect(mocks.redis.set.mock.calls[0][1]).toMatchObject({
      username: "testuser",
      email: "test@example.com",
      role: "learner",
      passwordHash: "hashed-password",
    });
    expect(response.body).toEqual({
      user: expect.objectContaining({ username: "testuser", role: "learner" }),
    });
    expect(response.body).not.toHaveProperty("user.email");
  });

  it("rejects malformed email before writing to account storage", async () => {
    const response = responseStub();

    await handler(requestStub({
      username: "testuser",
      email: "not-an-email",
      password: "password123",
      role: "learner",
    }), response);

    expect(response.statusCode).toBe(400);
    expect(mocks.redis.set).not.toHaveBeenCalled();
  });
});
