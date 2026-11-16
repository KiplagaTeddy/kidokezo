import type { Lesson } from './lesson'
import type { Role } from '../shared/authSchema'

export type User = { id: string; username: string; role: Role }
export type SharedLesson = { code: string; display: string; expiresInDays: number }

// status 0 means the request never reached the server (offline).
// Learning must keep working offline, so this is an expected state, not a crash.
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch {
    // fetch only throws when the network itself fails
    throw new ApiError(0, 'No connection. Check your internet and try again.')
  }

  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // empty or non-JSON body
  }

  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ?? 'Something went wrong. Please try again.'
    throw new ApiError(res.status, message)
  }
  return data as T
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
})

export async function register(username: string, password: string, role: Role): Promise<User> {
  const { user } = await request<{ user: User }>('/api/auth/register', json('POST', { username, password, role }))
  return user
}

export async function login(username: string, password: string): Promise<User> {
  const { user } = await request<{ user: User }>('/api/auth/login', json('POST', { username, password }))
  return user
}

export const logout = () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' })

// "Not signed in" is a normal answer here, not an error, so it returns null.
export async function currentUser(): Promise<User | null> {
  try {
    const { user } = await request<{ user: User }>('/api/auth/me')
    return user
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null
    throw e
  }
}

export const publishLesson = (lesson: Lesson) =>
  request<SharedLesson>('/api/lessons', json('POST', { lesson }))

export async function fetchLesson(code: string): Promise<Lesson> {
  // encodeURIComponent because the code is text a person typed, going into a URL
  const { lesson } = await request<{ lesson: Lesson }>(`/api/lessons/${encodeURIComponent(code)}`)
  return lesson
}
