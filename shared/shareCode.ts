// Rules for reading and showing share codes. Used by both the app and the API,
// so the two can never disagree about what a valid code is.

// 31 characters: no 0/O and no 1/I/L, so a code read off a board can't be misread.
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6

export type CodeCheck = { ok: true; code: string } | { ok: false; error: string }

// Accepts "k7m-4pq", "K7M 4PQ" or "K7M4PQ", and says what is wrong with anything else.
export function checkCode(input: string): CodeCheck {
  const code = input.toUpperCase().replace(/[\s-]/g, '')
  if (code.length !== CODE_LENGTH) {
    return { ok: false, error: `A code has ${CODE_LENGTH} letters and numbers.` }
  }
  if ([...code].some((ch) => !ALPHABET.includes(ch))) {
    return {
      ok: false,
      error: 'That code has a character we never use. Codes never use I, L, O, 0 or 1.',
    }
  }
  return { ok: true, code }
}

export function normalizeCode(input: string): string | null {
  const check = checkCode(input)
  return check.ok ? check.code : null
}

// Codes are shown as K7M-4PQ because short groups are easier to read and type.
export function formatCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`
}