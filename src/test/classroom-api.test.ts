import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const mocks = vi.hoisted(() => ({
  redis: {
    del: vi.fn(),
    eval: vi.fn(),
    get: vi.fn(),
    sadd: vi.fn(),
    smembers: vi.fn(),
    srem: vi.fn(),
    set: vi.fn(),
  },
  getSessionUser: vi.fn(),
}));

vi.mock("../../api/_lib/redis.js", () => ({ redis: mocks.redis }));
vi.mock("../../api/_lib/session.js", () => ({ getSessionUser: mocks.getSessionUser }));

import classroomListHandler from "../../api/classrooms/index";
import classroomDetailsHandler from "../../api/classrooms/[id]";
import classroomMembersHandler from "../../api/classrooms/[id]/members";

const classroom = {
  id: "class-1",
  name: "Class 4",
  teacherId: "teacher-1",
  createdAt: 1_798_000_000_000,
};

const learnerRecord = {
  learner: {
    id: "local-profile-1",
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
    quizResults: {
      "water-cycle": {
        latestScore: 2,
        bestScore: 2,
        total: 3,
        attempts: 1,
        completedAt: "2026-12-01T10:00:00.000Z",
      },
    },
  },
  version: 1,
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

function requestStub(method: string, body?: unknown, query: Record<string, string> = {}) {
  return { method, body, query, headers: {} } as VercelRequest;
}

describe("classroom API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "teacher-1",
      username: "teacher1",
      role: "teacher",
    });
  });

  it("limits classroom listing to the signed-in teacher's owned classes", async () => {
    mocks.redis.smembers.mockResolvedValue(["class-1", "class-2"]);
    mocks.redis.get.mockImplementation(async (key: string) =>
      key === "classroom:class-1"
        ? classroom
        : { ...classroom, id: "class-2", teacherId: "other-teacher" },
    );
    const response = responseStub();

    await classroomListHandler(requestStub("GET"), response);

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      classrooms: [{ id: "class-1", name: "Class 4", createdAt: classroom.createdAt }],
    });
  });

  it("does not allow learner accounts to manage classrooms", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "learner-1",
      username: "learner1",
      role: "learner",
    });
    const response = responseStub();

    await classroomListHandler(requestStub("GET"), response);

    expect(response.statusCode).toBe(403);
    expect(mocks.redis.smembers).not.toHaveBeenCalled();
  });

  it("does not let a teacher read a classroom owned by another teacher", async () => {
    mocks.redis.get.mockResolvedValue({
      ...classroom,
      id: "other-class",
      teacherId: "other-teacher",
    });
    const response = responseStub();

    await classroomDetailsHandler(
      requestStub("GET", undefined, { id: "other-class" }),
      response,
    );

    expect(response.statusCode).toBe(404);
    expect(mocks.redis.smembers).not.toHaveBeenCalled();
  });

  it("adds a learner account by username and returns only classroom-visible data", async () => {
    mocks.redis.get.mockImplementation(async (key: string) => {
      if (key === "classroom:class-1") return classroom;
      if (key === "username:learner1") return "learner-account-1";
      if (key === "user:learner-account-1") {
        return {
          id: "learner-account-1",
          username: "learner1",
          role: "learner",
          passwordHash: "not-returned",
          createdAt: 1,
        };
      }
      if (key === "learner-data:learner-account-1") return learnerRecord;
      return null;
    });
    mocks.redis.sadd.mockResolvedValue(1);
    const response = responseStub();

    await classroomMembersHandler(
      requestStub("POST", { username: " Learner1 " }, { id: "class-1" }),
      response,
    );

    expect(response.statusCode).toBe(201);
    expect(response.body).toEqual({
      member: {
        accountId: "learner-account-1",
        learner: {
          name: "Demo Learner",
          grade: "Class 4",
          completedLessons: ["water-cycle"],
          lessonProgress: { "water-cycle": 2 },
          quizResults: learnerRecord.learner.quizResults,
          weeklyMinutes: [0, 5, 0, 0, 0, 0, 0],
        },
        version: 1,
      },
    });
    expect(JSON.stringify(response.body)).not.toContain("preferences");
    expect(JSON.stringify(response.body)).not.toContain("passwordHash");
  });

  it("lets a teacher update only the learner's nickname and grade", async () => {
    mocks.redis.get.mockImplementation(async (key: string) =>
      key === "classroom:class-1" ? classroom
        : key === "learner-data:learner-account-1" ? learnerRecord
          : null,
    );
    mocks.redis.smembers.mockResolvedValue(["learner-account-1"]);
    mocks.redis.eval.mockResolvedValue([1, ""]);
    const response = responseStub();

    await classroomMembersHandler(
      requestStub(
        "PATCH",
        {
          accountId: "learner-account-1",
          expectedVersion: 1,
          name: "Updated Nickname",
          grade: "Class 5",
        },
        { id: "class-1" },
      ),
      response,
    );

    expect(response.statusCode).toBe(200);
    const saved = JSON.parse(mocks.redis.eval.mock.calls[0][2][1] as string);
    expect(saved.version).toBe(2);
    expect(saved.learner.name).toBe("Updated Nickname");
    expect(saved.learner.grade).toBe("Class 5");
    expect(saved.learner.completedLessons).toEqual(["water-cycle"]);
    expect(saved.learner.quizResults).toEqual(learnerRecord.learner.quizResults);
  });
});
