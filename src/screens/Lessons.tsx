import { useAppState } from '../AppState'
import LessonCard from '../components/LessonCard'
import Link from '../components/Link'

export default function Lessons() {
  const { lessons, active } = useAppState()
  const progress = active?.progress ?? {}
  const finished = lessons.filter((l) => progress[l.id]).length

  return (
    <>
      <h1>Lessons</h1>
      <p className="note">
        {finished === 0 ? 'Pick a lesson to start.' : `${finished} of ${lessons.length} finished`}
      </p>
      <ul className="stack card-list">
        {lessons.map((l) => {
          const p = progress[l.id]
          return (
            <li key={l.id}>
              <LessonCard
                lesson={l}
                to={`/lessons/${encodeURIComponent(l.id)}`}
                status={p ? `Best score: ${p.best} of ${p.total}` : 'Not tried yet'}
              />
            </li>
          )
        })}
      </ul>
      <div className="row">
        <Link to="/code" className="button" data-variant="quiet">
          Got a code?
        </Link>
      </div>
    </>
  )
}