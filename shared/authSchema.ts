export type Role = 'teacher' | 'learner'

export const AUTH_LIMITS = { passwordMin: 8, passwordMax: 128 }

// 3 to 30 characters: letters, numbers, dot, dash, underscore; must start with a letter or number.
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase()
}

export type RegistrationCheck =
  | { ok: true; username: string; password: string; role: Role }
  | { ok: false; error: string }

export function validateRegistration(value: unknown): RegistrationCheck {
  if (typeof value !== 'object' || value === null) {
    return { ok: false, error: 'Please fill in the form.' }
  }
  const { username, password, role } = value as Record<string, unknown>

  if (typeof username !== 'string' || !USERNAME_PATTERN.test(normalizeUsername(username))) {
    return {
      ok: false,
      error: 'Usernames use 3 to 30 letters, numbers, dots, dashes or underscores.',
    }
  }
  if (typeof password !== 'string' || password.length < AUTH_LIMITS.passwordMin) {
    return { ok: false, error: `Your password needs at least ${AUTH_LIMITS.passwordMin} characters.` }
  }
  // An upper limit matters too: hashing a megabyte-long password would be a cheap attack.
  if (password.length > AUTH_LIMITS.passwordMax) {
    return { ok: false, error: `Your password can have at most ${AUTH_LIMITS.passwordMax} characters.` }
  }
  if (role !== 'teacher' && role !== 'learner') {
    return { ok: false, error: 'Please choose teacher or learner.' }
  }
  return { ok: true, username: normalizeUsername(username), password, role }
}