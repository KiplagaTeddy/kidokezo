import { useAppState } from '../AppState'
import Frame from '../components/Frame'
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
              <Frame seed={l.id} flush>
                <Link to={`/lessons/${encodeURIComponent(l.id)}`} className="card-link">
                  <span className="card-title">{l.title}</span>
                  <span className="card-summary">{l.summary}</span>
                  <span className="card-status">
                    {p ? `Best score: ${p.best} of ${p.total}` : 'Not tried yet'}
                  </span>
                </Link>
              </Frame>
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