import { useDraggable } from '@dnd-kit/core'
import { X } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import type { GuestRowDb } from '@/lib/database.types'

const { admin } = weddingConfig
const copy = admin.tableManager

interface GuestChipProps {
  guest: GuestRowDb
  selected: boolean
  showUnassign: boolean
  disabled?: boolean
  onSelect: (guestId: string) => void
  onUnassign: (guest: GuestRowDb) => void
}

/**
 * Ficha de invitado arrastrable (@dnd-kit). Un toque corto (sin arrastrar)
 * alterna su seleccion para el flujo alternativo "tocar invitado -> tocar mesa".
 */
export function GuestChip({
  guest,
  selected,
  showUnassign,
  disabled = false,
  onSelect,
  onUnassign,
}: GuestChipProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `guest:${guest.id}`,
    data: { guestId: guest.id },
    disabled,
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative z-0 flex max-w-full items-center rounded-full border shadow-soft transition-colors',
        selected ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink',
        isDragging && 'z-40 shadow-card',
      )}
    >
      <button
        type="button"
        {...listeners}
        {...attributes}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(guest.id)
        }}
        aria-pressed={selected}
        className="flex min-h-10 max-w-full cursor-grab touch-manipulation items-center gap-1.5 rounded-full px-3.5 py-2 text-left text-xs font-medium active:cursor-grabbing"
      >
        <span className="max-w-[10.5rem] truncate sm:max-w-[12rem]">{guest.full_name}</span>
        {guest.companions > 0 ? (
          <span
            className={cn(
              'shrink-0 rounded-full px-1.5 py-0.5 text-[0.62rem] font-semibold leading-none',
              selected ? 'bg-on-accent/20 text-on-accent' : 'bg-accent-soft text-accent-strong',
            )}
          >
            +{guest.companions}
          </span>
        ) : null}
      </button>

      {showUnassign ? (
        <button
          type="button"
          className={cn(
            'mr-1 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors',
            selected
              ? 'text-on-accent/80 hover:bg-on-accent/15 hover:text-on-accent'
              : 'text-ink-soft hover:bg-surface-muted hover:text-danger',
          )}
          onClick={(event) => {
            event.stopPropagation()
            onUnassign(guest)
          }}
          aria-label={`${copy.unassignLabel}: ${guest.full_name}`}
          title={copy.unassignLabel}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  )
}
