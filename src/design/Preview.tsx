import { useEffect, useState } from 'react'
import { SIZES, THEMES } from '../storage' // the same lists the real app uses
import Frame from '../components/Frame'

const SWATCHES = [
  '--page', '--surface', '--ink', '--ink-soft', '--primary', '--on-primary',
  '--accent', '--highlight', '--on-highlight', '--good', '--line', '--focus',
]

// [text colour, background colour, minimum contrast ratio]
// 4.5 for text, 3 for borders, outlines and large shapes (WCAG 2.2 AA).
const PAIRS: [string, string, number][] = [
  ['--ink', '--page', 4.5],
  ['--ink', '--surface', 4.5],
  ['--ink-soft', '--surface', 4.5],
  ['--on-primary', '--primary', 4.5],
  ['--on-highlight', '--highlight', 4.5],
  ['--primary', '--surface', 4.5],
  ['--good', '--surface', 4.5],
  ['--accent', '--surface', 3],
  ['--line', '--surface', 3],
  ['--focus', '--page', 3],
]

type Row = { fg: string; bg: string; need: number; ratio: number }

// WCAG relative luminance. Needs 6-digit hex values, which is what tokens.css uses.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const readToken = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function Preview() {
  const [theme, setTheme] = useState('light')
  const [sizeIndex, setSizeIndex] = useState(1)
  const [rows, setRows] = useState<Row[]>([])

  // Same two settings App.tsx applies, then re-measure the colours for this theme.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.setProperty('--font-size', `${SIZES[sizeIndex]}rem`)
    setRows(
      PAIRS.map(([fg, bg, need]) => ({
        fg, bg, need, ratio: contrast(readToken(fg), readToken(bg)),
      })),
    )
  }, [theme, sizeIndex])

  return (
    <main className="preview">
      <h1>Kidokezo design preview</h1>

      <div className="row" role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            className="button"
            data-variant="quiet"
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="row" role="group" aria-label="Text size">
        <button
          className="button"
          data-variant="quiet"
          aria-label="Make text smaller"
          aria-disabled={sizeIndex === 0}
          onClick={() => setSizeIndex(Math.max(0, sizeIndex - 1))}
        >
          A−
        </button>
        <button
          className="button"
          data-variant="quiet"
          aria-label="Make text larger"
          aria-disabled={sizeIndex === SIZES.length - 1}
          onClick={() => setSizeIndex(Math.min(SIZES.length - 1, sizeIndex + 1))}
        >
          A+
        </button>
      </div>

      <h2>Type</h2>
      <h3>What plants make</h3>
      <p>
        Plants make sugar for food. <span className="reading">They also give out oxygen.</span>{' '}
        We breathe this oxygen.
      </p>

      <h2>Buttons</h2>
      <div className="row">
        <button className="button">Start lesson</button>
        <button className="button" data-variant="quiet">Back</button>
        <button className="button" aria-disabled="true">Next</button>
      </div>

            <h2>Frames</h2>
      <p>Each lesson gets its own border from its id. The same id always gives the same border.</p>
      <div className="stack">
        {[
          ['photosynthesis', 'Photosynthesis', 'How plants make their own food.'],
          ['water-cycle', 'The water cycle', 'Where rain comes from.'],
          ['healthy-teeth', 'Healthy teeth', 'How to look after your teeth.'],
          ['custom-lk3j9a2xq81z', 'A lesson a teacher wrote', 'Teacher lessons get a border too.'],
        ].map(([id, title, summary]) => (
          <Frame key={id} seed={id}>
            <h3>{title}</h3>
            <p>{summary}</p>
          </Frame>
        ))}
      </div>

      <h2>Colours</h2>
      <div className="swatches">
        {SWATCHES.map((name) => (
          <div className="swatch" key={name}>
            <div className="swatch-colour" style={{ background: `var(${name})` }} />
            <div className="swatch-name">{name}</div>
          </div>
        ))}
      </div>

      <h2>Contrast check</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Pair</th><th>Ratio</th><th>Needs</th><th>Result</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.fg + r.bg}>
                <td>{r.fg} on {r.bg}</td>
                <td>{r.ratio.toFixed(2)}</td>
                <td>{r.need}</td>
                <td>{r.ratio >= r.need ? 'Pass' : 'Fail'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}