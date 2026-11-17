export const MAX_STARS = 3

// 1 star for finishing, 2 for at least two-thirds right, 3 for all right.
// Only call this for a quiz that was actually attempted.
export function starsFor(score: number, total: number): number {
  if (total <= 0) return 0
  if (score >= total) return 3
  if (score * 3 >= total * 2) return 2
  return 1
}