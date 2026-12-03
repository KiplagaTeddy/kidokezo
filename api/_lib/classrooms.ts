import { redis } from "./redis.js";
import type { Classroom } from "../../shared/classroom.js";

export function teacherClassroomsKey(teacherId: string): string {
  return `teacher-classrooms:${teacherId}`;
}

export function classroomKey(classroomId: string): string {
  return `classroom:${classroomId}`;
}

export function classroomMembersKey(classroomId: string): string {
  return `classroom-members:${classroomId}`;
}

export function isClassroom(value: unknown): value is Classroom & { teacherId: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    record.name.trim().length > 0 &&
    typeof record.teacherId === "string" &&
    Number.isSafeInteger(record.createdAt)
  );
}

export async function getOwnedClassroom(
  classroomId: string,
  teacherId: string,
): Promise<(Classroom & { teacherId: string }) | null> {
  if (!redis) throw new Error("Classroom storage is not configured.");
  const classroom = await redis.get<unknown>(classroomKey(classroomId));
  if (!isClassroom(classroom) || classroom.teacherId !== teacherId) return null;
  return classroom;
}

export function publicClassroom(
  classroom: Classroom & { teacherId: string },
): Classroom {
  return { id: classroom.id, name: classroom.name, createdAt: classroom.createdAt };
}
