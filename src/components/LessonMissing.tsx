import Link from './Link'

export default function LessonMissing() {
  return (
    <>
      <h1>We can’t find that lesson</h1>
      <p>It may have been removed from this device.</p>
      <p>
        <Link to="/lessons">Back to lessons</Link>
      </p>
    </>
  )
}
