import { useId } from 'react'
import type { ReactNode } from 'react'

// Each motif is drawn on a 24 x 24 grid. The pattern scales it to the tile size.
const MOTIFS: ((color: string) => ReactNode)[] = [
  // diamond
  (c) => <polygon points="12,3 21,12 12,21 3,12" fill={c} />,
  // dot
  (c) => <circle cx="12" cy="12" r="5" fill={c} />,
  // triangle
  (c) => <polygon points="0,24 12,4 24,24" fill={c} />,
  // diagonal stripes (three lines, so the stripes join up between tiles)
  (c) => (
    <path d="M0 24 L24 0 M-12 12 L12 -12 M12 36 L36 12" stroke={c} strokeWidth="4" fill="none" />
  ),
  // plus
  (c) => (
    <>
      <rect x="10" y="3" width="4" height="18" fill={c} />
      <rect x="3" y="10" width="18" height="4" fill={c} />
    </>
  ),
  // chevron
  (c) => <polyline points="0,8 12,18 24,8" stroke={c} strokeWidth="4" fill="none" />,
]

const BASES = ['primary', 'accent', 'good'] as const
const TILES = [16, 20, 24] // band width in px

// FNV-1a: turns any text into the same 32-bit number every time.
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// 3 x 6 x 3 = 54 possible borders.
function pick(seed: string) {
  const h = hash(seed)
  return {
    base: BASES[h % 3],
    motif: (h >>> 3) % MOTIFS.length,
    tile: TILES[(h >>> 7) % 3],
  }
}

type Props = { seed: string; children: ReactNode; flush?: boolean }

export default function Frame({ seed, children, flush }: Props) {  // useId gives ids like ":r1:". Colons are awkward inside url(#...), so remove them.
  const patternId = useId().replace(/:/g, '')
  const { base, motif, tile } = pick(seed)

  return (
    <div className="frame" style={{ padding: tile }}>
      <svg className="frame-art" aria-hidden="true" focusable="false">
        <defs>
          <pattern
            id={patternId}
            width={tile}
            height={tile}
            viewBox="0 0 24 24"
            patternUnits="userSpaceOnUse"
          >
            <rect width="24" height="24" fill={`var(--${base})`} />
            {MOTIFS[motif]('var(--surface)')}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <div className="frame-body" data-flush={flush ? '' : undefined}>
        {children}
      </div>
    </div>
  )
}