import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const mocks = vi.hoisted(() => ({
  redis: {
    eval: vi.fn(),
    get: vi.fn(),
  },
  getSessionUser: vi.fn(),
}));

vi.mock("../../api/_lib/redis.js", () => ({ redis: mocks.redis }));
vi.mock("../../api/_lib/session.js", () => ({ getSessionUser: mocks.getSessionUser }));

import handler from "../../api/learner-data";

const validLearner = {
  id: "local-1",
  name: "Demo Learner",
  grade: "Class 4",
  completedLessons: [],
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
  weekStart: "",
  lessonProgress: {},
  quizResults: {},
};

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

function requestStub(method: string, body?: unknown) {
  return { method, body, headers: {} } as VercelRequest;
}

describe("learner data API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "account-1",
      username: "learner1",
      role: "learner",
    });
  });

  it("only exposes learner data to a signed-in learner account", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "teacher-1",
      username: "teacher1",
      role: "teacher",
    });
    const response = responseStub();

    await handler(requestStub("GET"), response);

    expect(response.statusCode).toBe(403);
    expect(mocks.redis.get).not.toHaveBeenCalled();
  });

  it("stores a validated learner record using optimistic versioning", async () => {
    mocks.redis.eval.mockResolvedValue([1, JSON.stringify({ learner: validLearner, version: 1 })]);
    const response = responseStub();

    await handler(requestStub("PUT", { learner: validLearner, expectedVersion: 0 }), response);

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ record: { learner: validLearner, version: 1 } });
  });

  it("returns the current server copy when the expected version is stale", async () => {
    const current = { learner: { ...validLearner, name: "Newer server copy" }, version: 2 };
    mocks.redis.eval.mockResolvedValue([0, JSON.stringify(current)]);
    const response = responseStub();

    await handler(requestStub("PUT", { learner: validLearner, expectedVersion: 1 }), response);

    expect(response.statusCode).toBe(409);
    expect(response.body).toEqual({
      error: "Newer learner data is already saved.",
      record: current,
    });
  });
});
