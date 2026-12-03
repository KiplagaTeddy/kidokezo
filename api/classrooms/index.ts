import { randomUUID } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { Classroom } from "../../shared/classroom.js";
import { getSessionUser } from "../_lib/session.js";
import { redis } from "../_lib/redis.js";
import {
  classroomKey,
  isClassroom,
  publicClassroom,
  teacherClassroomsKey,
} from "../_lib/classrooms.js";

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Use GET or POST." });
  }
  if (!redis) return res.status(503).json({ error: "Classroom storage is not configured." });
  const redisClient = redis;

  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    if (user.role !== "teacher") {
      return res.status(403).json({ error: "Only teacher accounts can manage classrooms." });
    }

    if (req.method === "GET") {
      const ids = await redisClient.smembers<string[]>(teacherClassroomsKey(user.id));
      const classrooms = await Promise.all(ids.map(async (id) => {
        const classroom = await redisClient.get<unknown>(classroomKey(id));
        return isClassroom(classroom) && classroom.teacherId === user.id
          ? publicClassroom(classroom)
          : null;
      }));
      return res.status(200).json({ classrooms: classrooms.filter((item): item is Classroom => item !== null) });
    }

    const body = parseBody(req.body);
    const name = isRecord(body) && typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 60) {
      return res.status(400).json({ error: "Classroom names must be 1 to 60 characters." });
    }

    const classroom = {
      id: randomUUID(),
      name,
      teacherId: user.id,
      createdAt: Date.now(),
    };
    await redisClient.set(classroomKey(classroom.id), classroom);
    await redisClient.sadd(teacherClassroomsKey(user.id), classroom.id);
    return res.status(201).json({ classroom: publicClassroom(classroom) });
  } catch {
    return res.status(500).json({ error: "Classrooms could not be loaded. Please try again." });
  }
}
