import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppState } from '../AppState'
import ConfirmDialog from './ConfirmDialog'

export default function PinSettings() {
  const { hasPin, setPin, removePin } = useAppState()
  const [entry, setEntry] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function save(e: FormEvent) {
    e.preventDefault()
    if (!/^\d{4}$/.test(entry)) {
      setError('The PIN must be exactly 4 digits.')
      setMessage('')
      inputRef.current?.focus()
      return
    }
    setPin(entry)
    setEntry('')
    setError('')
    setMessage(`PIN ${hasPin ? 'changed' : 'saved'}. Write it down, because it cannot be recovered.`)
  }

  return (
    <section className="settings-section" aria-labelledby="pin-h">
      <h2 id="pin-h">Teacher PIN</h2>
      <p>
        {hasPin
          ? 'A PIN is set. Learners cannot open this page without it.'
          : 'No PIN is set, so anyone using this device can open this page.'}
      </p>

      <form onSubmit={save} noValidate>
        <label className="field-label" htmlFor="pin-new">
          {hasPin ? 'New 4-digit PIN' : 'Choose a 4-digit PIN'}
        </label>
        <input
          id="pin-new"
          ref={inputRef}
          className="text-input pin-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={entry}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'pin-hint pin-error' : 'pin-hint'}
          onChange={(e) => {
            setEntry(e.target.value.replace(/\D/g, ''))
            setError('')
            setMessage('')
          }}
        />
        <p id="pin-hint" className="field-hint">
          Choose a PIN you do not use anywhere else. This is a simple lock to stop accidents, not
          strong security.
        </p>
        {error && (
          <p id="pin-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        {/* A live region that exists before it has text, so screen readers announce it. */}
        <p className="note" role="status">
          {message}
        </p>
        <div className="row">
          <button type="submit" className="button">
            {hasPin ? 'Change PIN' : 'Set PIN'}
          </button>
          {hasPin && (
            <button
              type="button"
              className="button"
              data-variant="quiet"
              onClick={() => setConfirmingRemove(true)}
            >
              Remove PIN
            </button>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={confirmingRemove}
        title="Remove the PIN?"
        message="Anyone using this device will be able to open the teacher area."
        cancelLabel="Keep PIN"
        confirmLabel="Remove PIN"
        onCancel={() => setConfirmingRemove(false)}
        onConfirm={() => {
          removePin()
          setConfirmingRemove(false)
          setMessage('PIN removed.')
        }}
      />
    </section>
  )
}