import { useAppState } from '../AppState'
import LessonCard from '../components/LessonCard'

export default function Practice() {
  const { lessons, active } = useAppState()
  const progress = active?.progress ?? {}

  return (
    <>
      <h1>Practice</h1>
      <p className="note">Test what you know. There is no timer, and your best score is always kept.</p>
      <ul className="stack card-list">
        {lessons.map((l) => {
          const p = progress[l.id]
          return (
            <li key={l.id}>
              <LessonCard
                lesson={l}
                to={`/practice/${encodeURIComponent(l.id)}`}
                status={p ? `Best score: ${p.best} of ${p.total}` : 'Not tried yet'}
              />
            </li>
          )
        })}
      </ul>
    </>
  )
}