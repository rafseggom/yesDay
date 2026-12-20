import { CalendarPlus, ChevronRight, Clock, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { weddingConfig } from '@/config/weddingConfig'
import type { LocationInfo } from '@/config/weddingConfig'
import {
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  getLocationIcsPath,
} from '@/lib/ics'

const { calendar } = weddingConfig
const copy = calendar.dialog

interface AddToCalendarDialogProps {
  location: LocationInfo
  onClose: () => void
  /** Boton que abrio el panel; recupera el foco al cerrarlo. */
  returnFocusTo?: HTMLElement | null
}

/**
 * Panel para anadir un evento al calendario sin descargar archivos a mano:
 * Google Calendar y Outlook se abren con el evento ya rellenado y Apple
 * Calendar usa el .ics publico, que iOS entrega a su hoja nativa de Calendario.
 */
export function AddToCalendarDialog({
  location,
  onClose,
  returnFocusTo = null,
}: AddToCalendarDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previousFocus = returnFocusTo ?? document.activeElement
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [returnFocusTo])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey) {
        if (document.activeElement === first || document.activeElement === panel) {
          event.preventDefault()
          last.focus()
        }
      } else if (document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const options = [
    {
      id: 'google',
      label: copy.googleLabel,
      hint: copy.googleHint,
      href: buildGoogleCalendarUrl(location),
      external: true,
    },
    {
      id: 'apple',
      label: copy.appleLabel,
      hint: copy.appleHint,
      href: getLocationIcsPath(location),
      external: false,
    },
    {
      id: 'outlook',
      label: copy.outlookLabel,
      hint: copy.outlookHint,
      href: buildOutlookCalendarUrl(location),
      external: true,
    },
  ]

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendar-dialog-title"
        aria-describedby="calendar-dialog-description"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="animate-fade-up max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[1.75rem] border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-card outline-none sm:rounded-card sm:p-6"
      >
        <div
          aria-hidden
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong sm:hidden"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <CalendarPlus className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <div>
              <h2
                id="calendar-dialog-title"
                className="font-display text-2xl font-medium leading-tight text-ink sm:text-[1.75rem]"
              >
                {copy.title}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
                <span>
                  {location.label} · {location.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-strong">
                  <Clock className="size-3" aria-hidden />
                  {location.time}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-accent hover:text-accent-strong"
            onClick={onClose}
            aria-label={copy.closeLabel}
            title={copy.closeLabel}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <p
          id="calendar-dialog-description"
          className="mt-4 text-sm leading-relaxed text-ink-soft"
        >
          {copy.description}
        </p>

        <ul className="mt-4 space-y-2.5">
          {options.map((option) => (
            <li key={option.id}>
              <a
                href={option.href}
                {...(option.external
                  ? { target: '_blank', rel: 'noopener noreferrer', onClick: onClose }
                  : { type: 'text/calendar' })}
                className="group flex items-center justify-between gap-4 rounded-[1.1rem] border border-line bg-bg/60 px-4 py-3.5 transition-colors hover:border-accent hover:bg-surface"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
                    {option.hint}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong"
                  aria-hidden
                />
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-xs leading-relaxed text-ink-faint">{copy.footnote}</p>
      </div>
    </div>,
    document.body,
  )
}
