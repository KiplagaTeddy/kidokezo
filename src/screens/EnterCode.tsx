import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, fetchLesson } from '../api'
import { useAppState } from '../AppState'
import Link from '../components/Link'
import type { Lesson } from '../lesson'
import { navigate } from '../router'
import { validateLesson } from '../../shared/lessonSchema'
import { checkCode } from '../../shared/shareCode'

export default function EnterCode() {
  const { addLesson } = useAppState()
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function fail(message: string) {
    setError(message)
    setLoading(false)
    inputRef.current?.focus()
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (loading) return

    // 1. Check the code on the device: instant, and works offline.
    const check = checkCode(input)
    if (!check.ok) return fail(check.error)

    setError('')
    setLoading(true)
    try {
      // 2. Ask the server.
      const fetched = await fetchLesson(check.code)

      // 3. Data that arrives from the network is checked again before it is saved.
      const valid = validateLesson(fetched)
      if (!valid.ok) {
        return fail('That lesson could not be used. Ask your teacher to share it again.')
      }

      // The prefix keeps a shared lesson from ever replacing a built-in one, and the code
      // in the id means getting the same code twice updates the lesson, not duplicates it.
      const lesson: Lesson = { ...valid.lesson, id: `custom-shared-${check.code}` }
      addLesson(lesson)
      navigate(`/lessons/${encodeURIComponent(lesson.id)}`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        fail('No lesson found for that code. Check it, or ask your teacher for a new one.')
      } else if (err instanceof ApiError) {
        fail(err.message)
      } else {
        fail('Something went wrong. Please try again.')
      }
    }
  }

  return (
    <>
      <h1>Got a code?</h1>
      <p>Type the code your teacher gave you.</p>
      <form onSubmit={submit} noValidate>
        <label className="field-label" htmlFor="code">
          Lesson code
        </label>
        <input
          id="code"
          ref={inputRef}
          className="text-input code-input"
          type="text"
          value={input}
          maxLength={10}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'code-error' : undefined}
          onChange={(e) => setInput(e.target.value)}
        />
        {error && (
          <p id="code-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        {loading && <p role="status">Getting your lesson…</p>}
        <div className="row">
          <button type="submit" className="button" aria-disabled={loading}>
            Get lesson
          </button>
          <Link to="/lessons" className="button" data-variant="quiet">
            Cancel
          </Link>
        </div>
      </form>
    </>
  )
}