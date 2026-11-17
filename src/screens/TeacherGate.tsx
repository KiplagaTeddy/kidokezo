import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useAppState } from '../AppState'
import Link from '../components/Link'
import { focusMain } from '../focus'

// Shows the content when there is no PIN or it has been entered; the PIN form otherwise.
export default function TeacherGate({ children }: { children: ReactNode }) {
  const { hasPin, unlocked } = useAppState()
  if (!hasPin || unlocked) return <>{children}</>
  return <PinEntry />
}

function PinEntry() {
  const { unlock } = useAppState()
  const [entry, setEntry] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (unlock(entry)) {
      // This form is about to be replaced by the real content. Focus would be lost with
      // it, so after the swap, put it back at the top of the screen.
      setTimeout(focusMain, 0)
      return
    }
    setError('That PIN is not right. Try again.')
    setEntry('')
    inputRef.current?.focus()
  }

  return (
    <>
      <Link to="/settings" className="back-link">
        Back to settings
      </Link>
      <h1>Teacher PIN</h1>
      <form onSubmit={submit} noValidate>
        <label className="field-label" htmlFor="pin-entry">
          Enter the 4-digit PIN
        </label>
        <input
          id="pin-entry"
          ref={inputRef}
          className="text-input pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={entry}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'pin-entry-error' : undefined}
          onChange={(e) => {
            setEntry(e.target.value.replace(/\D/g, ''))
            setError('')
          }}
        />
        {error && (
          <p id="pin-entry-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button type="submit" className="button">
            Unlock
          </button>
        </div>
      </form>
      <p className="note">
        Forgot the PIN? It cannot be reset from inside the app. Clearing this site’s data in your
        browser settings removes it, along with all saved learners and lessons on this device.
      </p>
    </>
  )
}