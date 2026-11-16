import type { Lesson } from "./lesson"
import { isLesson } from "./storage"

const FILE_NAME = "kidokezo-lessons.json"
const MAX_LESSONS = 50
export const MAX_FILE_BYTES = 1_000_000

export async function exportLessons(
  lessons: Lesson[]
): Promise<"shared" | "downloaded" | "cancelled"> {
  const json = JSON.stringify({ kidokezo: 1, lessons }, null, 2)
  const file = new File([json], FILE_NAME, { type: "application/json" })

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Kidokezo lessons" })
      return "shared"
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return "cancelled"
      }
      // sharing failed for another reason: fall back to a download
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement("a")
  link.href = url
  link.download = FILE_NAME
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return "downloaded"
}

export type ImportResult =
  | { ok: true; lessons: Lesson[]; invalid: number }
  | { ok: false; error: string }

export function parseImport(text: string): ImportResult {
  const notLessons = "This file is not a Kidokezo lesson file."

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: notLessons }
  }

  const d = data as { kidokezo?: unknown; lessons?: unknown } | null
  if (!d || d.kidokezo !== 1 || !Array.isArray(d.lessons)) {
    return { ok: false, error: notLessons }
  }
  if (d.lessons.length === 0) {
    return { ok: false, error: "This file has no lessons in it." }
  }
  if (d.lessons.length > MAX_LESSONS) {
    return { ok: false, error: `This file has too many lessons (the limit is ${MAX_LESSONS}).` }
  }

  const valid = d.lessons.filter(
    (l): l is Lesson => isLesson(l) && l.id.startsWith("custom-")
  )
  if (valid.length === 0) {
    return { ok: false, error: "None of the lessons in this file could be used." }
  }

  return { ok: true, lessons: valid, invalid: d.lessons.length - valid.length }
}
