import { useEffect, useRef, useState } from 'react'
import { useAppState } from '../AppState'
import LessonMissing from '../components/LessonMissing'
import Link from '../components/Link'
import Stars from '../components/Stars'
import type { Lesson } from '../lesson'
import { starsFor } from '../stars'

export default function Quiz({ lessonId }: { lessonId: string }) {
  const { lessons } = useAppState()
  const lesson = lessons.find((l) => l.id === lessonId)
  if (!lesson) return <LessonMissing />
  return <QuizRun key={lesson.id} lesson={lesson} />
}

function QuizRun({ lesson }: { lesson: Lesson }) {
  const { active, recordScore } = useAppState()
  const questions = lesson.questions
  const total = questions.length

  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState(0)
  const [needAnswer, setNeedAnswer] = useState(false)
  // The best score from before this run (null = never tried). The score is saved as
  // soon as the last answer is checked, so we remember the old best to say "new best".
  const [startBest, setStartBest] = useState<number | null>(
    () => active?.progress[lesson.id]?.best ?? null,
  )

  const fieldsetRef = useRef<HTMLFieldSetElement>(null)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const shownIndex = useRef(index)

  // Moving on is a screen change in all but URL: put focus on the new question (or the
  // result) so screen readers read it.
  useEffect(() => {
    if (shownIndex.current === index) return
    shownIndex.current = index
    if (index >= total) resultRef.current?.focus()
    else fieldsetRef.current?.focus()
  }, [index, total])

  function restart() {
    setStartBest(active?.progress[lesson.id]?.best ?? null)
    setIndex(0)
    setSelected(null)
    setChecked(false)
    setScore(0)
    setNeedAnswer(false)
  }

  if (index >= total) {
    const best = Math.max(startBest ?? 0, score)
    const improved = startBest !== null && score > startBest
    const perfect = score === total
    return (
      <>
        <h1>Practice: {lesson.title}</h1>
        <h2 ref={resultRef} tabIndex={-1}>
          You got {score} of {total} right
        </h2>
        <Stars earned={starsFor(score, total)} />
        <p>
          {perfect ? 'Well done! That is every question.' : 'Read the lesson again, then try once more.'}
          {improved && ' That is a new best score!'}
        </p>
        <p className="note">
          Your best score: {best} of {total}
        </p>
        <div className="row">
          <button className="button" onClick={restart}>
            Try again
          </button>
          {!perfect && (
            <Link to={`/lessons/${encodeURIComponent(lesson.id)}`} className="button" data-variant="quiet">
              Read the lesson
            </Link>
          )}
          <Link to="/practice" className="button" data-variant="quiet">
            Back to practice
          </Link>
        </div>
      </>
    )
  }

  const q = questions[index]
  const correct = selected === q.answer

  function check() {
    if (selected === null) {
      setNeedAnswer(true)
      fieldsetRef.current?.focus()
      return
    }
    setNeedAnswer(false)
    setChecked(true)
    const newScore = selected === q.answer ? score + 1 : score
    setScore(newScore)
    // Save as soon as the last answer is checked, so leaving now loses nothing.
    if (index === total - 1) recordScore(lesson.id, newScore, total)
  }

  function next() {
    setIndex(index + 1)
    setSelected(null)
    setChecked(false)
    setNeedAnswer(false)
  }

  return (
    <>
      <Link to="/practice" className="back-link">
        Back to practice
      </Link>
      <h1>Practice: {lesson.title}</h1>
      <p className="note">
        Question {index + 1} of {total}
      </p>
      <progress className="reader-meter" value={index + 1} max={total} aria-hidden="true" />

      <fieldset className="quiz-fieldset" ref={fieldsetRef} tabIndex={-1}>
        <legend className="quiz-question">{q.question}</legend>
        {q.options.map((option, i) => {
          const isAnswer = checked && i === q.answer
          const isWrongPick = checked && i === selected && i !== q.answer
          return (
            <label
              key={i}
              className="choice"
              data-selected={selected === i ? '' : undefined}
              data-result={isAnswer ? 'right' : isWrongPick ? 'yours' : undefined}
            >
              <input
                type="radio"
                name={`question-${q.id}`}
                checked={selected === i}
                onChange={() => {
                  if (!checked) setSelected(i)
                }}
              />
              <span className="choice-text">{option}</span>
              {isAnswer && <span className="choice-tag">Right answer</span>}
              {isWrongPick && <span className="choice-tag">Your answer</span>}
            </label>
          )
        })}
      </fieldset>

      {needAnswer && (
        <p className="field-error" role="alert">
          Choose an answer first.
        </p>
      )}

      {/* The live region exists before it has any text, so screen readers announce it. */}
      <div role="status" className="feedback">
        {checked && (
          <p className="feedback-box" data-kind={correct ? 'right' : 'miss'}>
            <strong>{correct ? 'Correct!' : 'Not quite.'}</strong>{' '}
            {!correct && <>The answer is “{q.options[q.answer]}”. </>}
            {q.explanation}
          </p>
        )}
      </div>

      {!checked ? (
        <button className="button" onClick={check}>
          Check answer
        </button>
      ) : (
        <button className="button" onClick={next}>
          {index === total - 1 ? 'See my result' : 'Next question'}
        </button>
      )}
    </>
  )
}