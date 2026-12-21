import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { weddingConfig } from '@/config/weddingConfig'
import type { AllergenCode } from '@/config/weddingConfig'
import { ALLERGEN_ICONS, getAllergen } from '@/lib/allergens'
import { cn } from '@/lib/cn'

const { menu: copy } = weddingConfig

/** Mitad aproximada del ancho maximo de la burbuja para no salirse del viewport. */
const TOOLTIP_HALF_WIDTH = 96
const VIEWPORT_MARGIN = 8

interface TooltipCoords {
  top: number
  left: number
  placement: 'top' | 'bottom'
}

interface AllergenBadgeProps {
  code: AllergenCode
}

/**
 * Icono de un alergeno. Al pasar el raton, enfocar con teclado o tocar en
 * movil muestra una burbuja con el aviso ("Contiene huevo"). La burbuja se
 * monta en un portal para que ningun contenedor con overflow la recorte.
 */
export function AllergenBadge({ code }: AllergenBadgeProps) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<TooltipCoords | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const tooltipId = useId()
  const allergen = getAllergen(code)
  const Icon = ALLERGEN_ICONS[code]

  const hide = useCallback(() => setOpen(false), [])

  const show = useCallback(() => {
    const button = buttonRef.current
    if (!button) return

    const rect = button.getBoundingClientRect()
    const half = Math.min(TOOLTIP_HALF_WIDTH, Math.max(0, window.innerWidth / 2 - VIEWPORT_MARGIN))
    const left = Math.min(
      Math.max(rect.left + rect.width / 2, half + VIEWPORT_MARGIN),
      window.innerWidth - half - VIEWPORT_MARGIN,
    )
    const placement = rect.top > 72 ? 'top' : 'bottom'

    setCoords({
      top: placement === 'top' ? rect.top - VIEWPORT_MARGIN : rect.bottom + VIEWPORT_MARGIN,
      left,
      placement,
    })
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!open) return
    const handleChange = () => hide()
    const handlePointerDown = (event: PointerEvent) => {
      const button = buttonRef.current
      if (!button || !(event.target instanceof Node) || !button.contains(event.target)) hide()
    }

    window.addEventListener('scroll', handleChange, true)
    window.addEventListener('resize', handleChange)
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => {
      window.removeEventListener('scroll', handleChange, true)
      window.removeEventListener('resize', handleChange)
      document.removeEventListener('pointerdown', handlePointerDown, true)
    }
  }, [open, hide])

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') hide()
  }

  return (
    <span className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        aria-label={allergen.warning}
        aria-describedby={open ? tooltipId : undefined}
        className={cn(
          'inline-flex size-8 cursor-help items-center justify-center rounded-full border transition-colors',
          open
            ? 'border-accent bg-accent-soft text-accent-strong'
            : 'border-line bg-bg/70 text-ink-soft hover:border-accent hover:text-accent-strong',
        )}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') show()
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') hide()
        }}
        onFocus={show}
        onBlur={hide}
        onClick={show}
        onKeyDown={handleKeyDown}
      >
        <Icon className="size-4" strokeWidth={1.7} aria-hidden />
      </button>

      {open && coords
        ? createPortal(
            <span
              id={tooltipId}
              role="tooltip"
              style={{
                top: coords.top,
                left: coords.left,
                transform:
                  coords.placement === 'top'
                    ? 'translate(-50%, -100%)'
                    : 'translate(-50%, 0)',
              }}
              className="pointer-events-none fixed z-[70] w-max max-w-[11.5rem] rounded-field bg-ink px-3 py-1.5 text-center text-[0.68rem] font-medium leading-snug text-on-accent shadow-card"
            >
              {allergen.warning}
            </span>,
            document.body,
          )
        : null}
    </span>
  )
}

interface AllergenListProps {
  codes: AllergenCode[]
  className?: string
  showLabel?: boolean
}

/** Fila de iconos de alérgenos con su etiqueta opcional. */
export function AllergenList({ codes, className, showLabel = true }: AllergenListProps) {
  if (codes.length === 0) return null

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {showLabel ? (
        <span className="text-[0.68rem] font-medium uppercase tracking-[0.14em] text-ink-faint">
          {copy.allergensLabel}
        </span>
      ) : null}
      <ul className="flex flex-wrap items-center gap-1.5">
        {codes.map((code) => (
          <li key={code}>
            <AllergenBadge code={code} />
          </li>
        ))}
      </ul>
    </div>
  )
}
