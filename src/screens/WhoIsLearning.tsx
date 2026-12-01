import { useAppState } from '../AppState'
import Frame from '../components/Frame'
import Shell from '../components/Shell'

export default function WhoIsLearning() {
  const { profiles, chooseProfile, startAdding } = useAppState()

  return (
    <Shell title="Who is learning?" showNav={false}>
      <h1>Who is learning?</h1>
      <ul className="card-list">
        {profiles.map((p) => (
          <li key={p.id}>
            <Frame seed={p.id} flush>
              <button className="card-button" onClick={() => chooseProfile(p.id)}>
                {p.name}
              </button>
            </Frame>
          </li>
        ))}
      </ul>
      <div className="row">
        <button className="button" data-variant="quiet" onClick={startAdding}>
          Add a learner
        </button>
      </div>
    </Shell>
  )
}