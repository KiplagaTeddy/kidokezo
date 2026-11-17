import { useEffect, useRef, useState } from 'react'
import { useAppState } from '../AppState'
import Link from '../components/Link'
import type { Lesson } from '../lesson'
import { parseLesson } from '../parseLesson'
import { LIMITS, validateLesson } from '../../shared/lessonSchema'

const DRAFT_KEY = 'kidokezo-draft'

const EXAMPLE = `Title: Healthy hands
Summary: Why we wash our hands.

# Why wash?
Germs are tiny living things. They hide on our hands. Washing removes them.

# How to wash
Wet your hands with clean water. Rub them with soap for twenty seconds. Rinse and dry.

? What do we use to remove germs?
- *Soap and water
- Mud
- Sand
Explanation: Soap and water wash germs away.

? How long should we rub our hands with soap?
- Two seconds
- *Twenty seconds
- Two minutes
Explanation: Twenty seconds is long enough to remove germs.
`

function loadDraft(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveDraft(text: string) {
  try {
    if (text) localStorage.setItem(DRAFT_KEY, text)
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // storage unavailable: the draft just won't be remembered
  }
}

export default function TeacherEditor() {
  const { addLesson } = useAppState()
  const [text, setText] = useState(loadDraft)
  const [errors, setErrors] = useState<string[]>([])
  const [saved, setSaved] = useState<Lesson | null>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const errorsRef = useRef<HTMLDivElement>(null)
  const savedRef = useRef<HTMLHeadingElement>(null)

  // A long lesson must survive an accidental Back, a reload, or a dead battery.
  useEffect(() => {
    saveDraft(text)
  }, [text])

  // Errors and success replace what the teacher was looking at, so move focus to them.
  useEffect(() => {
    if (errors.length > 0) errorsRef.current?.focus()
  }, [errors])
  useEffect(() => {
    if (saved) savedRef.current?.focus()
  }, [saved])

  function save() {
    const parsed = parseLesson(text)
    if (!parsed.ok) {
      setErrors(parsed.errors)
      return
    }
    // The same size limits the server uses, so a lesson that saves here can also be shared.
    const check = validateLesson(parsed.lesson)
    if (!check.ok) {
      setErrors([check.error])
      return
    }
    addLesson(check.lesson)
    setErrors([])
    setText('')
    setSaved(check.lesson)
  }

  if (saved) {
    return (
      <>
        <h1 ref={savedRef} tabIndex={-1}>
          Lesson saved
        </h1>
        <p>“{saved.title}” is now in the lesson list on this device.</p>
        <div className="row">
          <Link to={`/lessons/${encodeURIComponent(saved.id)}`} className="button">
            See it as a learner
          </Link>
          <button
            className="button"
            data-variant="quiet"
            onClick={() => {
              setSaved(null)
              setTimeout(() => textRef.current?.focus(), 0)
            }}
          >
            Write another
          </button>
          <Link to="/settings/teacher" className="button" data-variant="quiet">
            Back to teacher area
          </Link>
        </div>
      </>
    )
  }

  return (
    <>
      <Link to="/settings/teacher" className="back-link">
        Back to teacher area
      </Link>
      <h1>Write a lesson</h1>
      <p>
        Write the lesson in plain text. End every sentence with a full stop, so the voice can read
        it one sentence at a time.
      </p>

      <details className="help">
        <summary>How to write a lesson</summary>
        <ul>
          <li>Start with Title: and Summary: lines.</li>
          <li>Start each section with # and a heading, then its text.</li>
          <li>Start each question with ?</li>
          <li>Start each answer with -, and put * before the correct one.</li>
          <li>Optionally add an Explanation: line after the answers.</li>
          <li>
            A lesson can have up to {LIMITS.sections} sections and {LIMITS.questions} questions, with
            up to {LIMITS.options} answers each.
          </li>
        </ul>
        {/* Only offered on an empty page, so it can never wipe out someone's writing. */}
        {text.trim() === '' && (
          <button className="button" data-variant="quiet" onClick={() => setText(EXAMPLE)}>
            Fill with an example
          </button>
        )}
      </details>

      <label className="field-label" htmlFor="lesson-text">
        Lesson text
      </label>
      <textarea
        id="lesson-text"
        ref={textRef}
        className="text-area"
        value={text}
        aria-describedby="draft-hint"
        onChange={(e) => setText(e.target.value)}
      />
      <p id="draft-hint" className="field-hint">
        Your writing is kept on this device until you save the lesson.
      </p>

      {errors.length > 0 && (
        <div ref={errorsRef} tabIndex={-1} className="error-box">
          <h2>Please fix these</h2>
          <ul>
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="row">
        <button className="button" onClick={save}>
          Save lesson
        </button>
      </div>
    </>
  )
}