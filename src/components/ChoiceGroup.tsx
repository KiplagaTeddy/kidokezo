import { useId } from 'react'

type Option = { id: string; label: string }
type Props = {
  label: string
  options: Option[]
  value: string
  onChange: (id: string) => void
}

// A labelled row of buttons where exactly one is selected.
// Used for size, colours and speed, so all three behave identically.
export default function ChoiceGroup({ label, options, value, onChange }: Props) {
  const labelId = useId()
  return (
    <div className="choice-group">
      <h3 id={labelId}>{label}</h3>
      <div className="row" role="group" aria-labelledby={labelId}>
        {options.map((o) => (
          <button
            key={o.id}
            className="button"
            data-variant="quiet"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}