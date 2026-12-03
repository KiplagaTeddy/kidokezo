import type { Learner } from "@/components/kidokezo/learner-store";
import type { SyncedLearnerRecord } from "../../shared/learnerData";

export type BackendUser = {
  id: string;
  username: string;
  role: "teacher" | "learner";
};

export type AuthResult =
  | { ok: true; user: BackendUser }
  | { ok: false; error: string };

export type LearnerDataResult =
  | { ok: true; record: SyncedLearnerRecord | null }
  | {
      ok: false;
      error: string;
      conflictRecord?: SyncedLearnerRecord | null;
      retryable?: boolean;
    };

function isSyncedLearnerRecord(value: unknown): value is SyncedLearnerRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    Number.isInteger(record.version) &&
    (record.version as number) >= 1 &&
    !!record.learner &&
    typeof record.learner === "object" &&
    !Array.isArray(record.learner)
  );
}

async function authRequest(path: string, init?: RequestInit): Promise<AuthResult> {
  try {
    const response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
    const body = await response.json().catch(() => ({})) as
      | { user?: BackendUser; error?: string }
      | undefined;
    if (!response.ok || !body?.user) {
      return { ok: false, error: body?.error ?? "The account service is unavailable." };
    }
    return { ok: true, user: body.user };
  } catch {
    return { ok: false, error: "The account service is unavailable." };
  }
}

export async function getSyncedLearner(): Promise<LearnerDataResult> {
  try {
    const response = await fetch("/api/learner-data", { credentials: "same-origin" });
    const body = await response.json().catch(() => ({})) as {
      record?: unknown;
      error?: string;
    };
    if (!response.ok) {
      return {
        ok: false,
        error: body.error ?? "Learner data could not be loaded.",
        retryable: response.status === 408 || response.status === 429 || response.status >= 500,
      };
    }
    if (body.record === null) return { ok: true, record: null };
    if (!isSyncedLearnerRecord(body.record)) {
      return { ok: false, error: "The saved learner data could not be read." };
    }
    return { ok: true, record: body.record };
  } catch {
    return { ok: false, error: "Learner data service is unavailable.", retryable: true };
  }
}

export async function saveSyncedLearner(
  learner: Learner,
  expectedVersion: number,
): Promise<LearnerDataResult> {
  try {
    const response = await fetch("/api/learner-data", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ learner, expectedVersion }),
    });
    const body = await response.json().catch(() => ({})) as {
      record?: unknown;
      error?: string;
    };
    if (response.status === 409) {
      const conflictRecord = body.record === null
        ? null
        : isSyncedLearnerRecord(body.record) ? body.record : undefined;
      return {
        ok: false,
        error: body.error ?? "Newer learner data is already saved.",
        ...(conflictRecord !== undefined ? { conflictRecord } : {}),
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        error: body.error ?? "Learner data could not be saved.",
        retryable: response.status === 408 || response.status === 429 || response.status >= 500,
      };
    }
    if (!isSyncedLearnerRecord(body.record)) {
      return { ok: false, error: "The saved learner data could not be read." };
    }
    return { ok: true, record: body.record };
  } catch {
    return { ok: false, error: "Learner data service is unavailable.", retryable: true };
  }
}

export async function getCurrentUser(): Promise<BackendUser | null> {
  try {
    const response = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (!response.ok) return null;
    const body = await response.json().catch(() => null) as { user?: BackendUser } | null;
    return body?.user ?? null;
  } catch {
    return null;
  }
}

export function registerAccount(input: {
  username: string;
  email: string;
  password: string;
  role: "teacher" | "learner";
}): Promise<AuthResult> {
  return authRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function loginAccount(username: string, password: string): Promise<AuthResult> {
  return authRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function logoutAccount(): Promise<boolean> {
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
    });
    return response.ok;
  } catch {
    return false;
  }
}
