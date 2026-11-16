import { useAppState } from '../AppState'
import Frame from '../components/Frame'
import Shell from '../components/Shell'

export default function WhoIsLearning({ onAdd }: { onAdd: () => void }) {
  const { profiles, chooseProfile } = useAppState()

  return (
    <Shell title="Who is learning?" showNav={false}>
      <h1>Who is learning?</h1>
      <div className="stack">
        {profiles.map((p) => (
          <Frame key={p.id} seed={p.id} flush>
            <button className="card-button" onClick={() => chooseProfile(p.id)}>
              {p.name}
            </button>
          </Frame>
        ))}
      </div>
      <div className="row">
        <button className="button" data-variant="quiet" onClick={onAdd}>
          Add a learner
        </button>
      </div>
    </Shell>
  )
}