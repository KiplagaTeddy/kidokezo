export type Role = 'teacher' | 'learner'

export const AUTH_LIMITS = { passwordMin: 8, passwordMax: 128 }

// 3 to 30 characters: letters, numbers, dot, dash, underscore; must start with a letter or number.
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase()
}

// `field` says which input a message belongs to, so a form can show it in the
// right place and move focus there.
export type RegistrationField = 'username' | 'email' | 'password' | 'form'

export type RegistrationCheck =
  | { ok: true; username: string; email: string; password: string; role: Role }
  | { ok: false; error: string; field: RegistrationField }

export function validateRegistration(value: unknown): RegistrationCheck {
  if (typeof value !== 'object' || value === null) {
    return { ok: false, error: 'Please fill in the form.', field: 'form' }
  }
  const { username, email, password, role } = value as Record<string, unknown>

  if (typeof username !== 'string' || !USERNAME_PATTERN.test(normalizeUsername(username))) {
    return {
      ok: false,
      error: 'Usernames use 3 to 30 letters, numbers, dots, dashes or underscores.',
      field: 'username',
    }
  }
  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return { ok: false, error: 'Enter a valid email address.', field: 'email' }
  }
  if (typeof password !== 'string' || password.length < AUTH_LIMITS.passwordMin) {
    return {
      ok: false,
      error: `Your password needs at least ${AUTH_LIMITS.passwordMin} characters.`,
      field: 'password',
    }
  }
  // An upper limit matters too: hashing a megabyte-long password would be a cheap attack.
  if (password.length > AUTH_LIMITS.passwordMax) {
    return {
      ok: false,
      error: `Your password can have at most ${AUTH_LIMITS.passwordMax} characters.`,
      field: 'password',
    }
  }
  if (role !== 'teacher' && role !== 'learner') {
    return { ok: false, error: 'Please choose teacher or learner.', field: 'form' }
  }
  return {
    ok: true,
    username: normalizeUsername(username),
    email: email.trim().toLowerCase(),
    password,
    role,
  }
}