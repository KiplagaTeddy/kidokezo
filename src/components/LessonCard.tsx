import type { Lesson } from '../lesson'
import Frame from './Frame'
import Link from './Link'

type Props = { lesson: Lesson; to: string; status: string; done?: boolean }

export default function LessonCard({ lesson, to, status, done }: Props) {
  return (
    <Frame seed={lesson.id} flush>
      <Link to={to} className="card-link">
        <span className="card-title">{lesson.title}</span>
        <span className="card-summary">{lesson.summary}</span>
        <span className="card-status" data-done={done ? '' : undefined}>
          {status}
        </span>
      </Link>
    </Frame>
  )
}