import { useState } from 'react'
import { useAppState } from '../AppState'
import ChoiceGroup from '../components/ChoiceGroup'
import ConfirmDialog from '../components/ConfirmDialog'
import { navigate } from '../router'
import { speechSupported, useReadAloud } from '../speech'
import { DEFAULT_SETTINGS, SIZES, SPEEDS, THEMES } from '../storage'
import AccountSummary from '../components/AccountSummary'
import Link from '../components/Link'

const SIZE_LABELS = ['Small', 'Normal', 'Large', 'Larger', 'Extra large']
const SAMPLE = ['Plants make sugar for food.', 'They also give out oxygen.']

const SIZE_OPTIONS = SIZES.map((_, i) => ({ id: String(i), label: SIZE_LABELS[i] }))
const SPEED_OPTIONS = SPEEDS.map((s, i) => ({ id: String(i), label: s.label }))

export default function Settings() {
  const { active, profiles, updateSettings, clearProgress, deleteProfile, leaveProfile, startAdding } =
    useAppState()
  const [confirming, setConfirming] = useState<'progress' | 'delete' | null>(null)
  const [notice, setNotice] = useState('')

  const rate = SPEEDS[active?.settings.speedIndex ?? DEFAULT_SETTINGS.speedIndex].rate
  const { current, listen, stop } = useReadAloud(SAMPLE, rate)

  if (!active) return null // can't happen inside the Gate; keeps TypeScript honest
  const { settings, name } = active

  function switchLearner() {
    navigate('/lessons') // whoever is chosen next starts from the beginning
    leaveProfile()
  }

  return (
    <>
      <h1>Settings</h1>
      <p className="note">These are saved on this device for {name}.</p>

      <section className="settings-section" aria-labelledby="reading-h">
        <h2 id="reading-h">Reading</h2>
        <ChoiceGroup
          label="Size of words"
          options={SIZE_OPTIONS}
          value={String(settings.sizeIndex)}
          onChange={(id) => updateSettings({ sizeIndex: Number(id) })}
        />
        <ChoiceGroup
          label="Colours"
          options={THEMES}
          value={settings.theme}
          onChange={(id) => updateSettings({ theme: id })}
        />
        <ChoiceGroup
          label="Reading speed"
          options={SPEED_OPTIONS}
          value={String(settings.speedIndex)}
          onChange={(id) => updateSettings({ speedIndex: Number(id) })}
        />

        <p className="sample">
          {SAMPLE.map((s, i) => (
            <span key={i} className={i === current ? 'reading' : undefined}>
              {s}{' '}
            </span>
          ))}
        </p>
        <div className="row">
          {speechSupported && (
            <button className="button" onClick={current === null ? listen : stop}>
              {current === null ? 'Hear a sample' : 'Stop'}
            </button>
          )}
          <button
            className="button"
            data-variant="quiet"
            onClick={() => updateSettings(DEFAULT_SETTINGS)}
          >
            Reset reading settings
          </button>
        </div>
      </section>

      <section className="settings-section" aria-labelledby="learners-h">
        <h2 id="learners-h">Learners</h2>
        <p>
          You are learning as <strong>{name}</strong>.
        </p>
        <div className="row">
          {profiles.length > 1 && (
            <button className="button" data-variant="quiet" onClick={switchLearner}>
              Switch learner
            </button>
          )}
          <button className="button" data-variant="quiet" onClick={startAdding}>
            Add a learner
          </button>
        </div>
      </section>
            <AccountSummary />
                  <section className="settings-section" aria-labelledby="teachers-h">
        <h2 id="teachers-h">For teachers</h2>
        <p>Write your own lessons and manage the ones on this device.</p>
        <div className="row">
          <Link to="/settings/teacher" className="button" data-variant="quiet">
            Open teacher area
          </Link>
        </div>
      </section>

      <section className="settings-section" aria-labelledby="remove-h">
        <h2 id="remove-h">Clear or delete</h2>
        <div className="row">
          <button className="button" data-variant="quiet" onClick={() => setConfirming('progress')}>
            Clear my scores
          </button>
          <button className="button" data-variant="quiet" onClick={() => setConfirming('delete')}>
            Delete {name}
          </button>
        </div>
        {/* A live region that exists before it has text, so screen readers announce it. */}
        <p className="note" role="status">
          {notice}
        </p>
      </section>

      <ConfirmDialog
        open={confirming === 'progress'}
        title="Clear your scores?"
        message={`${name}’s scores and stars will be removed. Lessons are not affected.`}
        cancelLabel="Keep scores"
        confirmLabel="Clear scores"
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          clearProgress()
          setConfirming(null)
          setNotice('Scores cleared.')
        }}
      />
      <ConfirmDialog
        open={confirming === 'delete'}
        title={`Delete ${name}?`}
        message={`This removes ${name}’s name, settings and scores from this device. It can’t be undone.`}
        cancelLabel="Keep"
        confirmLabel={`Delete ${name}`}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null)
          navigate('/lessons')
          deleteProfile(active.id)
        }}
      />
    </>
  )
}