import { useState } from "react"
import type { FormEvent } from "react"

type Props = {
  pin: string
  onSuccess: () => void
  onCancel: () => void
}

function PinPrompt({ pin, onSuccess, onCancel }: Props) {
  const [entry, setEntry] = useState("")
  const [error, setError] = useState("")

  function submit(e: FormEvent) {
    e.preventDefault()
    if (entry === pin) {
      onSuccess()
    } else {
      setError("That PIN is not right. Try again.")
      setEntry("")
    }
  }

  return (
    <>
      <button className="back" onClick={onCancel}>
        ← All lessons
      </button>

      <h2>Teacher PIN</h2>

      <form onSubmit={submit}>
        <label htmlFor="pin-entry">Enter the 4-digit PIN</label>
        <input
          id="pin-entry"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={entry}
          onChange={(e) => {
            setEntry(e.target.value.replace(/\D/g, ""))
            setError("")
          }}
        />
        <div role="alert" className="form-error">
          {error}
        </div>
        <button type="submit" className="listen">
          Unlock
        </button>
      </form>

      <p className="progress">
        Forgot the PIN? It cannot be reset from inside the app. Clearing this
        site's data in your browser settings removes it, along with all saved
        learners and lessons on this device.
      </p>
    </>
  )
}

export default PinPrompt