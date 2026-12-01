import { useAppState } from '../AppState'
import LessonCard from '../components/LessonCard'
import Link from '../components/Link'
import type { Lesson } from '../lesson'

export default function Lessons() {
  const { lessons, active } = useAppState()
  const progress = active?.progress ?? {}
  const finished = lessons.filter((l) => progress[l.id]).length

  const groups = new Map<string, Lesson[]>()
  for (const l of lessons) {
    const subject = l.subject ?? 'More lessons'
    groups.set(subject, [...(groups.get(subject) ?? []), l])
  }

  return (
    <>
      <h1>Lessons</h1>
      <p className="note">
        {finished === 0 ? 'Pick a lesson to start.' : `${finished} of ${lessons.length} finished`}
      </p>
      {[...groups].map(([subject, items]) => (
        <section key={subject}>
          <h2 className="subject-heading">{subject}</h2>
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