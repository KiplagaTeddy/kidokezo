import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { applySettings } from '../applySettings'
import { useAppState } from '../AppState'
import Shell from '../components/Shell'
import { DEFAULT_SETTINGS, THEMES } from '../storage'
import type { Settings } from '../storage'

// Three of the five sizes in storage.ts: fewer choices are easier to decide between.
const SIZE_CHOICES = [
  { label: 'Normal', sizeIndex: 1 },
  { label: 'Large', sizeIndex: 2 },
  { label: 'Extra large', sizeIndex: 4 },
]

const MAX_NAME = 30

// "Amina " and "amina" count as the same name.
function key(name: string): string {
  return name.trim().toLowerCase()
}

type Props = { onDone: () => void; onCancel?: () => void }

export default function Welcome({ onDone, onCancel }: Props) {
  const { profiles, addProfile, startAdding, leaveProfile } = useAppState()
  const [step, setStep] = useState<1 | 2>(1)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Settings>(DEFAULT_SETTINGS)
  const [addedCount, setAddedCount] = useState(0)
  const [status, setStatus] = useState('')
  const [bulk, setBulk] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const bulkRef = useRef<HTMLTextAreaElement>(null)
  const welcomeRef = useRef<HTMLHeadingElement>(null)
  const looksRef = useRef<HTMLHeadingElement>(null)
  // Where focus should land the next time step 1 is shown.
  const focusStep1 = useRef<'heading' | 'name' | null>(null)

  // Show each choice the moment it's made, even though the profile doesn't exist yet.
  useEffect(() => {
    applySettings(draft)
  }, [draft])

  // The button that was pressed disappears when the step changes, so move focus
  // to the right place. The first time the screen opens we leave focus alone.
  useEffect(() => {
    if (step === 2) {
      looksRef.current?.focus()
      return
    }
    if (focusStep1.current === 'heading') welcomeRef.current?.focus()
    if (focusStep1.current === 'name') nameRef.current?.focus()
    focusStep1.current = null
  }, [step])

  function nameIsOk(): boolean {
    if (name.trim().length === 0) {
      setError('Type the learner’s name to continue.')
      nameRef.current?.focus()
      return false
    }
    if (profiles.some((p) => key(p.name) === key(name))) {
      setError(`There is already a learner called ${name.trim()}. Add a last initial, for example ${name.trim()} K.`)
      nameRef.current?.focus()
      return false
    }
    setError('')
    return true
  }

  function goToLooks(e: FormEvent) {
    e.preventDefault()
    if (nameIsOk()) setStep(2)
  }

  function goBack() {
    focusStep1.current = 'heading'
    setStep(1)
  }

  // Saves this learner, then gets ready for the next one. startAdding() keeps
  // the Welcome screen open even on the very first run.
  function saveAndAddAnother() {
    if (step === 1 && !nameIsOk()) return
    addProfile(name, draft)
    startAdding()
    setAddedCount((n) => n + 1)
    setStatus(`Added ${name.trim()}. Learners added this time: ${addedCount + 1}.`)
    setName('')
    setError('')
    setDraft(DEFAULT_SETTINGS)
    if (step === 2) {
      focusStep1.current = 'name'
      setStep(1)
    } else {
      nameRef.current?.focus()
    }
  }

  // One name per line. Blank lines, repeats and names already in use are skipped.
  function addMany() {
    const seen = new Set(profiles.map((p) => key(p.name)))
    const toAdd: string[] = []
    let skipped = 0

    for (const line of bulk.split(/\r?\n/)) {
      const n = line.trim().slice(0, MAX_NAME)
      if (n === '') continue
      if (seen.has(key(n))) {
        skipped++
        continue
      }
      seen.add(key(n))
      toAdd.push(n)
    }

    if (toAdd.length === 0) {
      setStatus(
        skipped > 0
          ? `No new names to add. ${skipped} already on the list.`
          : 'Type or paste at least one name, one name on each line.',
      )
      bulkRef.current?.focus()
      return
    }

    for (const n of toAdd) addProfile(n, DEFAULT_SETTINGS)
    startAdding()
    setAddedCount((c) => c + toAdd.length)
    setBulk('')
    setStatus(
      `Added ${toAdd.length} ${toAdd.length === 1 ? 'learner' : 'learners'}.` +
        (skipped > 0 ? ` Skipped ${skipped} already on the list.` : ''),
    )
    bulkRef.current?.focus()
  }

  // Ends a batch: leave the last learner so the picker shows, then close.
  function finishBatch() {
    leaveProfile()
    onDone()
  }

  function finish() {
    addProfile(name, draft)
    onDone()
  }

  if (step === 1) {
    return (
      <Shell title="Welcome" showNav={false}>
        <h1 ref={welcomeRef} tabIndex={-1}>
          Welcome to Kidokezo
        </h1>
        <p className="note">Step 1 of 2</p>
        {addedCount === 0 && (
          <p className="note">
            Adding a class? Use Save and add another, or add many learners at once below.
          </p>
        )}
        <p className="note" role="status">
          {status}
        </p>
        <form onSubmit={goToLooks} noValidate>
          <label className="field-label" htmlFor="name">
            Learner’s name
          </label>
          <input
            id="name"
            ref={nameRef}
            className="text-input"
            type="text"
            value={name}
            maxLength={MAX_NAME}
            autoComplete="off"
            autoCapitalize="words"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'name-error' : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          {error && (
            <p id="name-error" className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <button type="submit" className="button">
              Next
            </button>
            <button
              type="button"
              className="button"
              data-variant="quiet"
              onClick={saveAndAddAnother}
            >
              Save and add another
            </button>
            {addedCount > 0 ? (
              <button type="button" className="button" data-variant="quiet" onClick={finishBatch}>
                I’m done
              </button>
            ) : (
              onCancel && (
                <button type="button" className="button" data-variant="quiet" onClick={onCancel}>
                  Cancel
                </button>
              )
            )}
          </div>
        </form>

        <details className="help">
          <summary>Add many learners at once</summary>
          <label className="field-label" htmlFor="bulk-names">
            One name on each line
          </label>
          <textarea
            id="bulk-names"
            ref={bulkRef}
            className="text-area"
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
          />
          <div className="row">
            <button type="button" className="button" onClick={addMany}>
              Add these learners
            </button>
          </div>
        </details>
      </Shell>
    )
  }

  return (
    <Shell title="Make it easy to read" showNav={false}>
      <h1 ref={looksRef} tabIndex={-1}>
        Make it easy to read
      </h1>
      <p className="note">Step 2 of 2</p>
      <p className="sample">
        Plants make sugar for food. <span className="reading">They also give out oxygen.</span>
      </p>

      <h2 id="size-label">Size of words</h2>
      <div className="row" role="group" aria-labelledby="size-label">
        {SIZE_CHOICES.map((c) => (
          <button
            key={c.sizeIndex}
            className="button"
            data-variant="quiet"
            aria-pressed={draft.sizeIndex === c.sizeIndex}
            onClick={() => setDraft({ ...draft, sizeIndex: c.sizeIndex })}
          >
            {c.label}
          </button>
        ))}
      </div>

      <h2 id="theme-label">Colours</h2>
      <div className="row" role="group" aria-labelledby="theme-label">
        {THEMES.map((t) => (
          <button
            key={t.id}
            className="button"
            data-variant="quiet"
            aria-pressed={draft.theme === t.id}
            onClick={() => setDraft({ ...draft, theme: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="row">
        <button className="button" data-variant="quiet" onClick={goBack}>
          Back
        </button>
        <button className="button" data-variant="quiet" onClick={saveAndAddAnother}>
          Save and add another
        </button>
        <button className="button" onClick={finish}>
          Start learning
        </button>
      </div>
    </Shell>
  )
}