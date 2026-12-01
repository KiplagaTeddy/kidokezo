import { useRef, useState } from 'react'
import { ApiError, publishLesson, type SharedLesson } from '../api'
import { useAppState } from '../AppState'
import ConfirmDialog from '../components/ConfirmDialog'
import Link from '../components/Link'
import PinSettings from '../components/PinSettings'
import type { Lesson } from '../lesson'
import { navigate } from '../router'

export default function Teacher() {
  const { customLessons, deleteLesson, hasPin, lock } = useAppState()
  const [deleting, setDeleting] = useState<Lesson | null>(null)
  const [notice, setNotice] = useState('')
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const [shared, setShared] = useState<Record<string, SharedLesson>>({})
  const [needsSignIn, setNeedsSignIn] = useState(false)
  const listHeading = useRef<HTMLHeadingElement>(null)

  async function share(lesson: Lesson) {
    setPublishingId(lesson.id)
    setNeedsSignIn(false)
    setNotice('')
    try {
      const result = await publishLesson(lesson)
      setShared((prev) => ({ ...prev, [lesson.id]: result }))
      setNotice(
        `“${lesson.title}” is shared. Code: ${result.display}. It works for ${result.expiresInDays} days.`,
      )
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setNeedsSignIn(true)
        setNotice('Sign in to a teacher account to share lessons.')
      } else if (e instanceof ApiError) {
        setNotice(e.message)
      } else {
        setNotice('Something went wrong. Please try again.')
      }
    } finally {
      setPublishingId(null)
    }
  }

  return (
    <>
      <Link to="/settings" className="back-link">
        Back to settings
      </Link>
      <h1>For teachers</h1>

      <section className="settings-section" aria-labelledby="lessons-h">
        <h2 id="lessons-h" ref={listHeading} tabIndex={-1}>
          Lessons on this device
        </h2>
        {customLessons.length === 0 ? (
          <p>You have not added any lessons yet. The built-in lessons cannot be changed.</p>
        ) : (
          <ul className="admin-list">
            {customLessons.map((l) => (
              <li key={l.id} className="admin-row">
                <strong>{l.title}</strong>
                <span className="note">
                  {l.sections.length} {l.sections.length === 1 ? 'part' : 'parts'},{' '}
                  {l.questions.length} {l.questions.length === 1 ? 'question' : 'questions'}
                </span>
                {shared[l.id] && (
                  <span className="note">
                    Share code: <strong>{shared[l.id].display}</strong> (works for{' '}
                    {shared[l.id].expiresInDays} days)
                  </span>
                )}
                <div className="row">
                  <Link
                    to={`/lessons/${encodeURIComponent(l.id)}`}
                    className="button"
                    data-variant="quiet"
                    aria-label={`Preview ${l.title}`}
                  >
                    Preview
                  </Link>
                  <button
                    className="button"
                    data-variant="quiet"
                    aria-label={`Share ${l.title}`}
                    disabled={publishingId === l.id}
                    onClick={() => share(l)}
                  >
                    {publishingId === l.id ? 'Sharing…' : shared[l.id] ? 'Share again' : 'Share'}
                  </button>
                  <button
                    className="button"
                    data-variant="quiet"
                    aria-label={`Delete ${l.title}`}
                    onClick={() => setDeleting(l)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {/* A live region that exists before it has text, so screen readers announce it. */}
        <p className="note" role="status">
          {notice}
        </p>
        {needsSignIn && (
          <p>
            <Link to="/settings/account">Go to sign in</Link>
          </p>
        )}
        <div className="row">
          <Link to="/settings/teacher/new" className="button">
            Write a new lesson
          </Link>
        </div>
      </section>

      <PinSettings />

      {hasPin && (
        <div className="row">
          <button
            className="button"
            data-variant="quiet"
            onClick={() => {
              lock()
              navigate('/settings')
            }}
          >
            Lock teacher area
          </button>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete “${deleting?.title ?? ''}”?`}
        message="This removes the lesson from this device. If you already shared it with a code, that code keeps working until it expires."
        cancelLabel="Keep lesson"
        confirmLabel="Delete lesson"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            deleteLesson(deleting.id)
            setNotice(`Deleted “${deleting.title}”.`)
          }
          setDeleting(null)
          // The button that opened the dialog is gone, so put focus somewhere sensible.
          setTimeout(() => listHeading.current?.focus(), 0)
        }}
      />
    </>
  )
}