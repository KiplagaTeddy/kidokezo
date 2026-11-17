import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppState } from '../AppState'
import Link from '../components/Link'
import type { Lesson } from '../lesson'
import { speechSupported, splitSentences, useReadAloud } from '../speech'
import { DEFAULT_SETTINGS, SPEEDS } from '../storage'

// Split in two because hooks can't run after an early return:
// Reader does the lookup, LessonReader does the reading.
export default function Reader({ lessonId }: { lessonId: string }) {
  const { lessons } = useAppState()
  const lesson = lessons.find((l) => l.id === lessonId)

  if (!lesson) {
    return (
      <>
        <h1>We can't find that lesson</h1>
        <p>It may have been removed from this device.</p>
        <p>
          <Link to="/lessons">Back to lessons</Link>
        </p>
      </>
    )
  }

  // key: opening a different lesson starts again at its first section
  return <LessonReader key={lesson.id} lesson={lesson} />
}

function LessonReader({ lesson }: { lesson: Lesson }) {
  const { active } = useAppState()
  const [index, setIndex] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownIndex = useRef(index)

  const total = lesson.sections.length
  const section = lesson.sections[index]
  const sentences = useMemo(() => splitSentences(section.text), [section.text])
  const rate = SPEEDS[active?.settings.speedIndex ?? DEFAULT_SETTINGS.speedIndex].rate
  const { current, listen, stop } = useReadAloud(sentences, rate)

  // Moving to another section is a screen change in all but URL, so move focus
  // to its heading. Screen readers then read the new section.
  useEffect(() => {
    if (shownIndex.current === index) return
    shownIndex.current = index
    headingRef.current?.focus()
  }, [index])

  function goTo(i: number) {
    stop()
    setIndex(i)
  }

  return (
    <>
      <Link to="/lessons" className="back-link">
        Back to lessons
      </Link>
      <h1>{lesson.title}</h1>
      <p className="note">
        Part {index + 1} of {total}
      </p>
      <progress className="reader-meter" value={index + 1} max={total} aria-hidden="true" />

      {speechSupported ? (
        <div className="row">
          <button className="button" onClick={current === null ? listen : stop}>
            {current === null ? 'Listen' : 'Stop'}
          </button>
        </div>
      ) : (
        <p className="note">Listening is not available on this device.</p>
      )}

      <h2 ref={headingRef} tabIndex={-1}>
        {section.title}
      </h2>
      <p className="reader-text">
        {sentences.map((s, i) => (
          <span key={i} className={i === current ? 'reading' : undefined}>
            {s}{' '}
          </span>
        ))}
      </p>

      <div className="reader-nav">
        {index > 0 && (
          <button className="button" data-variant="quiet" onClick={() => goTo(index - 1)}>
            Back
          </button>
        )}
        {index < total - 1 ? (
          <button className="button" onClick={() => goTo(index + 1)}>
            Next
          </button>
        ) : (
          <Link to={`/practice/${encodeURIComponent(lesson.id)}`} className="button">
            Test yourself
          </Link>
        )}
      </div>
    </>
  )
}