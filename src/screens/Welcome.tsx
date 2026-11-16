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

type Props = { onDone: () => void; onCancel?: () => void }

export default function Welcome({ onDone, onCancel }: Props) {
  const { addProfile } = useAppState()
  const [step, setStep] = useState<1 | 2>(1)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Settings>(DEFAULT_SETTINGS)
  const nameRef = useRef<HTMLInputElement>(null)
  const looksRef = useRef<HTMLHeadingElement>(null)

  // Show each choice the moment it's made, even though the profile doesn't exist yet.
  useEffect(() => {
    applySettings(draft)
  }, [draft])

  // The button that was pressed disappears on step 2, so move focus to the new heading.
  useEffect(() => {
    if (step === 2) looksRef.current?.focus()
  }, [step])

  function goToLooks(e: FormEvent) {
    e.preventDefault()
    if (name.trim().length === 0) {
      setError('Type your name to continue.')
      nameRef.current?.focus()
      return
    }
    setError('')
    setStep(2)
  }

  function finish() {
    addProfile(name, draft)
    onDone()
  }

  if (step === 1) {
    return (
      <Shell title="Welcome" showNav={false}>
        <h1>Welcome to Kidokezo</h1>
        <form onSubmit={goToLooks} noValidate>
          <label className="field-label" htmlFor="name">
            What is your name?
          </label>
          <input
            id="name"
            ref={nameRef}
            className="text-input"
            type="text"
            value={name}
            maxLength={30}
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
            {onCancel && (
              <button type="button" className="button" data-variant="quiet" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </Shell>
    )
  }

  return (
    <Shell title="Make it easy to read" showNav={false}>
      <h1 ref={looksRef} tabIndex={-1}>
        Make it easy to read
      </h1>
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
        <button className="button" data-variant="quiet" onClick={() => setStep(1)}>
          Back
        </button>
        <button className="button" onClick={finish}>
          Start learning
        </button>
      </div>
    </Shell>
  )
}