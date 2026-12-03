import type { Classroom, ClassroomDetails, ClassroomMember } from "../../shared/classroom";

export type ClassroomResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isClassroom(value: unknown): value is Classroom {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    Number.isSafeInteger(value.createdAt)
  );
}

function isMember(value: unknown): value is ClassroomMember {
  if (!isRecord(value) || typeof value.accountId !== "string" || !Number.isSafeInteger(value.version)) {
    return false;
  }
  const learner = value.learner;
  return (
    isRecord(learner) &&
    typeof learner.name === "string" &&
    typeof learner.grade === "string" &&
    Array.isArray(learner.completedLessons) &&
    learner.completedLessons.every((lesson) => typeof lesson === "string") &&
    Array.isArray(learner.weeklyMinutes) &&
    learner.weeklyMinutes.length === 7 &&
    learner.weeklyMinutes.every((minutes) => typeof minutes === "number")
  );
}

async function request<T>(
  path: string,
  init: RequestInit,
  read: (body: unknown) => T | null,
): Promise<ClassroomResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = isRecord(body) && typeof body.error === "string"
        ? body.error
        : "Classroom service is unavailable.";
      return { ok: false, error };
    }
    const value = read(body);
    return value === null
      ? { ok: false, error: "The classroom service returned invalid data." }
      : { ok: true, value };
  } catch {
    return { ok: false, error: "Classroom service is unavailable." };
  }
}

const isClassroomList = (body: unknown): Classroom[] | null => {
  if (!isRecord(body) || !Array.isArray(body.classrooms) || !body.classrooms.every(isClassroom)) return null;
  return body.classrooms;
};

const isClassroomResponse = (body: unknown): Classroom | null =>
  isRecord(body) && isClassroom(body.classroom) ? body.classroom : null;

const isClassroomDetails = (body: unknown): ClassroomDetails | null => {
  if (
    !isRecord(body) ||
    !isClassroom(body.classroom) ||
    !Array.isArray(body.members) ||
    !body.members.every(isMember)
  ) return null;
  return { classroom: body.classroom, members: body.members };
};

const isMemberResponse = (body: unknown): ClassroomMember | null =>
  isRecord(body) && isMember(body.member) ? body.member : null;

export function getClassrooms(): Promise<ClassroomResult<Classroom[]>> {
  return request("/api/classrooms", { method: "GET" }, isClassroomList);
}

export function createClassroom(name: string): Promise<ClassroomResult<Classroom>> {
  return request("/api/classrooms", {
    method: "POST",
    body: JSON.stringify({ name }),
  }, isClassroomResponse);
}

export function getClassroom(id: string): Promise<ClassroomResult<ClassroomDetails>> {
  return request(`/api/classrooms/${encodeURIComponent(id)}`, { method: "GET" }, isClassroomDetails);
}

export function renameClassroom(id: string, name: string): Promise<ClassroomResult<Classroom>> {
  return request(`/api/classrooms/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  }, isClassroomResponse);
}

export function deleteClassroom(id: string): Promise<ClassroomResult<boolean>> {
  return request(`/api/classrooms/${encodeURIComponent(id)}`, {
    method: "DELETE",
  }, (body) => isRecord(body) && body.ok === true ? true : null);
}

export function addClassroomLearner(
  classroomId: string,
  username: string,
): Promise<ClassroomResult<ClassroomMember>> {
  return request(`/api/classrooms/${encodeURIComponent(classroomId)}/members`, {
    method: "POST",
    body: JSON.stringify({ username }),
  }, isMemberResponse);
}

export function updateClassroomLearner(
  classroomId: string,
  member: ClassroomMember,
  name: string,
  grade: string,
): Promise<ClassroomResult<ClassroomMember>> {
  return request(`/api/classrooms/${encodeURIComponent(classroomId)}/members`, {
    method: "PATCH",
    body: JSON.stringify({
      accountId: member.accountId,
      expectedVersion: member.version,
      name,
      grade,
    }),
  }, isMemberResponse);
}

export function removeClassroomLearner(
  classroomId: string,
  accountId: string,
): Promise<ClassroomResult<boolean>> {
  return request(`/api/classrooms/${encodeURIComponent(classroomId)}/members`, {
    method: "DELETE",
    body: JSON.stringify({ accountId }),
  }, (body) => isRecord(body) && body.ok === true ? true : null);
}
