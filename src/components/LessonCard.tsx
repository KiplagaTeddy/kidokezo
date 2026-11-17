import type { Lesson } from '../lesson'
import Frame from './Frame'
import Link from './Link'

type Props = { lesson: Lesson; to: string; status: string }

export default function LessonCard({ lesson, to, status }: Props) {
  return (
    <Frame seed={lesson.id} flush>
      <Link to={to} className="card-link">
        <span className="card-title">{lesson.title}</span>
        <span className="card-summary">{lesson.summary}</span>
        <span className="card-status">{status}</span>
      </Link>
    </Frame>
  )
}