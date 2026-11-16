import { useState } from "react"
import type { FormEvent } from "react"

type Props = {
  pin: string | null
  onChange: (pin: string | null) => void
}

function PinSettings({ pin, onChange }: Props) {
  const [entry, setEntry] = useState("")
  const [message, setMessage] = useState("")

  function save(e: FormEvent) {
    e.preventDefault()
    if (!/^\d{4}$/.test(entry)) {
      setMessage("The PIN must be exactly 4 digits.")
      return
    }
    onChange(entry)
    setEntry("")
    setMessage("PIN saved. Write it down, because it cannot be recovered.")
  }

  function remove() {
    if (window.confirm("Remove the teacher PIN? Anyone will be able to edit lessons.")) {
      onChange(null)
      setMessage("PIN removed.")
    }
  }

  return (
    <>
      <h2>Teacher PIN</h2>
      <p>
        {pin
          ? "A PIN is set. Learners cannot open this page without it."
          : "No PIN is set. Anyone can add or delete lessons."}
      </p>

      <form onSubmit={save}>
        <label htmlFor="pin-new">
          {pin ? "New 4-digit PIN" : "Choose a 4-digit PIN"}
        </label>
        <input
          id="pin-new"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={entry}
          onChange={(e) => {
            setEntry(e.target.value.replace(/\D/g, ""))
            setMessage("")
          }}
        />
        <p className="progress">
          Choose a PIN you do not use anywhere else. This is a simple lock to
          stop accidents, not strong security.
        </p>
        <div role="status" className="form-error">
          {message}
        </div>
        <button type="submit" className="listen">
          {pin ? "Change PIN" : "Set PIN"}
        </button>
      </form>

      {pin && (
        <button className="reset" onClick={remove}>
          Remove PIN
        </button>
      )}
    </>
  )
}

export default PinSettings