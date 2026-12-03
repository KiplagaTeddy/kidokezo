import type { VercelRequest, VercelResponse } from "@vercel/node";
import { normalizeUsername } from "../../../shared/authSchema.js";
import type { ClassroomMember } from "../../../shared/classroom.js";
import { getSessionUser, type StoredUser } from "../../_lib/session.js";
import { redis } from "../../_lib/redis.js";
import {
  classroomMembersKey,
  getOwnedClassroom,
} from "../../_lib/classrooms.js";
import {
  readLearnerData,
  saveLearnerData,
} from "../../_lib/learnerData.js";

function requestParams(req: VercelRequest): { classroomId: string; } | null {
  const value = req.query.id;
  return typeof value === "string" && value.length > 0 ? { classroomId: value } : null;
}

function parseBody(body: unknown): unknown | null {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function memberView(accountId: string, record: NonNullable<Awaited<ReturnType<typeof readLearnerData>>>): ClassroomMember {
  const { name, grade, completedLessons, lessonProgress, quizResults, weeklyMinutes } = record.learner;
  return {
    accountId,
    learner: { name, grade, completedLessons, lessonProgress, quizResults, weeklyMinutes },
    version: record.version,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!["POST", "PATCH", "DELETE"].includes(req.method ?? "")) {
    res.setHeader("Allow", "POST, PATCH, DELETE");
    return res.status(405).json({ error: "Use POST, PATCH, or DELETE." });
  }
  if (!redis) return res.status(503).json({ error: "Classroom storage is not configured." });

  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    if (user.role !== "teacher") {
      return res.status(403).json({ error: "Only teacher accounts can manage classrooms." });
    }
    const params = requestParams(req);
    if (!params) return res.status(400).json({ error: "A classroom id is required." });
    const classroom = await getOwnedClassroom(params.classroomId, user.id);
    if (!classroom) return res.status(404).json({ error: "Classroom not found." });

    const body = parseBody(req.body);
    if (!isRecord(body)) return res.status(400).json({ error: "A valid request body is required." });

    if (req.method === "POST") {
      const username = typeof body.username === "string" ? normalizeUsername(body.username) : "";
      if (!username || username.length > 64) {
        return res.status(400).json({ error: "Enter a valid learner username." });
      }
      const learnerId = await redis.get<string>(`username:${username}`);
      if (!learnerId) return res.status(404).json({ error: "No learner account was found with that username." });
      const learnerUser = await redis.get<StoredUser>(`user:${learnerId}`);
      if (!learnerUser || learnerUser.role !== "learner") {
        return res.status(404).json({ error: "No learner account was found with that username." });
      }
      const learnerRecord = await readLearnerData(learnerId);
      if (!learnerRecord) {
        return res.status(409).json({ error: "This learner must first save a profile to their account." });
      }
      const added = await redis.sadd(classroomMembersKey(classroom.id), learnerId);
      if (!added) return res.status(409).json({ error: "That learner is already in this classroom." });
      return res.status(201).json({ member: memberView(learnerId, learnerRecord) });
    }

    const accountId = typeof body.accountId === "string" ? body.accountId : "";
    if (!accountId) return res.status(400).json({ error: "A learner account id is required." });
    const members = await redis.smembers<string[]>(classroomMembersKey(classroom.id));
    if (!members.includes(accountId)) return res.status(404).json({ error: "Learner is not in this classroom." });

    if (req.method === "DELETE") {
      await redis.srem(classroomMembersKey(classroom.id), accountId);
      return res.status(200).json({ ok: true });
    }

    const { name, grade, expectedVersion } = body;
    if (
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.length > 60 ||
      typeof grade !== "string" ||
      grade.trim().length === 0 ||
      grade.length > 30 ||
      typeof expectedVersion !== "number" ||
      !Number.isSafeInteger(expectedVersion) ||
      expectedVersion < 1
    ) {
      return res.status(400).json({ error: "Provide a valid nickname, grade, and version." });
    }
    const record = await readLearnerData(accountId);
    if (!record) return res.status(404).json({ error: "Learner profile not found." });
    const updatedLearner = { ...record.learner, name: name.trim(), grade: grade.trim() };
    const updated = await saveLearnerData(accountId, updatedLearner, expectedVersion);
    if (!updated.ok) {
      return res.status(409).json({
        error: "The learner profile changed elsewhere. Reload the classroom and try again.",
        member: updated.record ? memberView(accountId, updated.record) : null,
      });
    }
    return res.status(200).json({ member: memberView(accountId, updated.record) });
  } catch {
    return res.status(500).json({ error: "Classroom membership could not be changed. Please try again." });
  }
}
