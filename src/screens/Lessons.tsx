import { useState } from 'react'
import { useAppState } from '../AppState'
import LessonCard from '../components/LessonCard'
import Link from '../components/Link'
import type { Lesson } from '../lesson'

// Below this many lessons, the filter controls would only add clutter.
const FILTER_FROM = 8

const subjectOf = (l: Lesson) => l.subject ?? 'More lessons'

export default function Lessons() {
  const { lessons, active } = useAppState()
  const [subject, setSubject] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const progress = active?.progress ?? {}
  const finished = lessons.filter((l) => progress[l.id]).length

  const showFilters = lessons.length >= FILTER_FROM
  const subjects = [...new Set(lessons.map(subjectOf))]
  // If the chosen subject has gone (its last lesson was deleted), treat it as "All".
  const chosen = subject !== null && subjects.includes(subject) ? subject : null
  const q = query.trim().toLowerCase()

  const visible = showFilters
    ? lessons.filter(
        (l) =>
          (chosen === null || subjectOf(l) === chosen) && l.title.toLowerCase().includes(q),
      )
    : lessons

  const groups = new Map<string, Lesson[]>()
  for (const l of visible) {
    const s = subjectOf(l)
    groups.set(s, [...(groups.get(s) ?? []), l])
  }

  const filtered = showFilters && visible.length !== lessons.length
  const status = filtered
    ? visible.length === 0
      ? 'No lessons match. Clear the search or choose All.'
      : `Showing ${visible.length} of ${lessons.length} lessons.`
    : ''

  return (
    <>
      <h1>Lessons</h1>
      <p className="note">
        {finished === 0 ? 'Pick a lesson to start.' : `${finished} of ${lessons.length} finished`}
      </p>

      {showFilters && (
        <div className="field-block">
          <label className="field-label" htmlFor="lesson-search">
            Search lessons
          </label>
          <input
            id="lesson-search"
            className="text-input"
            type="search"
            value={query}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
          />
          <p id="subject-label" className="field-label">
            Subject
          </p>
          <div className="row" role="group" aria-labelledby="subject-label">
            <button
              className="button"
              data-variant="quiet"
              aria-pressed={chosen === null}
              onClick={() => setSubject(null)}
            >
              All
            </button>
            {subjects.map((s) => (
              <button
                key={s}
                className="button"
                data-variant="quiet"
                aria-pressed={chosen === s}
                onClick={() => setSubject(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* A live region that exists before it has text, so screen readers announce changes. */}
      <p className="note" role="status">
        {status}
      </p>

      {[...groups].map(([s, items]) => (
        <section key={s}>
          <h2 className="subject-heading">{s}</h2>
          <ul className="card-list">
            {items.map((l) => {
              const p = progress[l.id]
              return (
                <li key={l.id}>
                  <LessonCard
                    lesson={l}
                    to={`/lessons/${encodeURIComponent(l.id)}`}
                    status={p ? `Best score: ${p.best} of ${p.total}` : 'Not tried yet'}
                    done={Boolean(p)}
                  />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <div className="row">
        <Link to="/code" className="button" data-variant="quiet">
          Got a code?
        </Link>
      </div>
    </>
  )
}