import { useEffect, useId, useRef } from 'react'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // React says whether it should be open; the browser's dialog is told to match.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Escape was pressed. Don't let the browser close it behind our back:
        // tell the parent, which closes it through `open`.
        e.preventDefault()
        onCancel()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{message}</p>
      {/* The safe choice comes first. The dialog puts focus on its first button. */}
      <div className="row">
        <button className="button" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button className="button" data-variant="quiet" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}