import { MAX_STARS } from '../stars'

// One label for the whole row ("2 of 3 stars"), so a screen reader doesn't read
// three separate shapes.
export default function Stars({ earned, max = MAX_STARS }: { earned: number; max?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${earned} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true" data-filled={i < earned ? '' : undefined}>
          <polygon points="12,3 14.8,9 21,9.6 16.4,13.8 17.8,20 12,16.8 6.2,20 7.6,13.8 3,9.6 9.2,9" />
        </svg>
      ))}
    </span>
  )
}