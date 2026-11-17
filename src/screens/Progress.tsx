import { useAppState } from '../AppState'
import Link from '../components/Link'
import Stars from '../components/Stars'
import { MAX_STARS, starsFor } from '../stars'

export default function Progress() {
  const { lessons, active } = useAppState()
  const progress = active?.progress ?? {}

  // null = never tried
  const starsOf = (id: string): number | null => {
    const p = progress[id]
    return p ? starsFor(p.best, p.total) : null
  }

  const earned = lessons.reduce((sum, l) => sum + (starsOf(l.id) ?? 0), 0)
  const max = lessons.length * MAX_STARS

  // What to do next: something untried first, otherwise the lesson with the fewest stars.
  const untried = lessons.find((l) => starsOf(l.id) === null)
  const weakest = lessons
    .filter((l) => {
      const s = starsOf(l.id)
      return s !== null && s < MAX_STARS
    })
    .sort((a, b) => (starsOf(a.id) ?? 0) - (starsOf(b.id) ?? 0))[0]

  return (
    <>
      <h1>Progress</h1>
      <p className="big-number">
        {earned} of {max} stars
      </p>
      <progress className="reader-meter" value={earned} max={max} aria-hidden="true" />

      <div className="next-step">
        <h2>Next step</h2>
        {untried ? (
          <>
            <p>Try a new lesson: {untried.title}</p>
            <Link to={`/lessons/${encodeURIComponent(untried.id)}`} className="button">
              Start lesson
            </Link>
          </>
        ) : weakest ? (
          <>
            <p>Win more stars in {weakest.title}.</p>
            <Link to={`/practice/${encodeURIComponent(weakest.id)}`} className="button">
              Practice again
            </Link>
          </>
        ) : (
          <p>You have every star. Well done!</p>
        )}
      </div>

      <ol className="path">
        {lessons.map((l, i) => {
          const p = progress[l.id]
          const stars = starsOf(l.id)
          return (
            <li key={l.id} className="path-item" data-tried={p ? '' : undefined}>
              <span className="path-node" aria-hidden="true">
                {p ? (
                  <svg viewBox="0 0 24 24" focusable="false">
                    <polyline points="5,13 10,18 19,7" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <h2 className="path-title">{l.title}</h2>
              <Stars earned={stars ?? 0} />
              <p className="note path-status">
                {p ? `Best score: ${p.best} of ${p.total}` : 'Not tried yet'}
              </p>
              {p ? (
                <Link
                  to={`/practice/${encodeURIComponent(l.id)}`}
                  className="button"
                  data-variant="quiet"
                >
                  Practice again
                </Link>
              ) : (
                <Link to={`/lessons/${encodeURIComponent(l.id)}`} className="button">
                  Start lesson
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}