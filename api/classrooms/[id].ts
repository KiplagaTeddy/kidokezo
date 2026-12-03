import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { ClassroomMember } from "../../shared/classroom.js";
import { getSessionUser } from "../_lib/session.js";
import { redis } from "../_lib/redis.js";
import {
  classroomKey,
  classroomMembersKey,
  getOwnedClassroom,
  publicClassroom,
  teacherClassroomsKey,
} from "../_lib/classrooms.js";
import { readLearnerData } from "../_lib/learnerData.js";

function classroomId(req: VercelRequest): string | null {
  const value = req.query.id;
  return typeof value === "string" && value.length > 0 ? value : null;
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

function memberView(accountId: string, record: Awaited<ReturnType<typeof readLearnerData>>): ClassroomMember | null {
  if (!record) return null;
  const { name, grade, completedLessons, lessonProgress, quizResults, weeklyMinutes } = record.learner;
  return {
    accountId,
    learner: { name, grade, completedLessons, lessonProgress, quizResults, weeklyMinutes },
    version: record.version,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "PATCH", "DELETE"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, PATCH, DELETE");
    return res.status(405).json({ error: "Use GET, PATCH, or DELETE." });
  }
  if (!redis) return res.status(503).json({ error: "Classroom storage is not configured." });

  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    if (user.role !== "teacher") {
      return res.status(403).json({ error: "Only teacher accounts can manage classrooms." });
    }
    const id = classroomId(req);
    if (!id) return res.status(400).json({ error: "A classroom id is required." });
    const classroom = await getOwnedClassroom(id, user.id);
    if (!classroom) return res.status(404).json({ error: "Classroom not found." });

    if (req.method === "GET") {
      const accountIds = await redis.smembers<string[]>(classroomMembersKey(id));
      const members = await Promise.all(accountIds.map(async (accountId) =>
        memberView(accountId, await readLearnerData(accountId))
      ));
      return res.status(200).json({
        classroom: publicClassroom(classroom),
        members: members.filter((member): member is ClassroomMember => member !== null),
      });
    }

    if (req.method === "PATCH") {
      const body = parseBody(req.body);
      const name = isRecord(body) && typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > 60) {
        return res.status(400).json({ error: "Classroom names must be 1 to 60 characters." });
      }
      const updated = { ...classroom, name };
      await redis.set(classroomKey(id), updated);
      return res.status(200).json({ classroom: publicClassroom(updated) });
    }

    await Promise.all([
      redis.srem(teacherClassroomsKey(user.id), id),
      redis.del(classroomKey(id), classroomMembersKey(id)),
    ]);
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Classroom data is unavailable. Please try again." });
  }
}
