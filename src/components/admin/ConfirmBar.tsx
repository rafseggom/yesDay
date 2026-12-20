import { LoaderCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { weddingConfig } from '@/config/weddingConfig'

const { admin } = weddingConfig

interface ConfirmBarProps {
  message: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Barra de confirmacion inferior para acciones destructivas del panel. */
export function ConfirmBar({ message, busy = false, onConfirm, onCancel }: ConfirmBarProps) {
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    confirmRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [busy, onCancel])

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4">
      <div
        role="alertdialog"
        aria-label={message}
        className="card mx-auto flex max-w-xl flex-col gap-4 border-line-strong p-4 shadow-card sm:flex-row sm:items-center sm:p-5"
      >
        <p className="flex-1 text-sm leading-relaxed text-ink">{message}</p>
        <div className="flex shrink-0 justify-end gap-2">
          <button
            type="button"
            className="btn btn-ghost min-h-10 px-4 py-2 text-xs"
            onClick={onCancel}
            disabled={busy}
          >
            {admin.cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="btn btn-primary min-h-10 px-4 py-2 text-xs"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : null}
            {admin.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
