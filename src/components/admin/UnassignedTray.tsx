import { useDroppable } from '@dnd-kit/core'
import { Users } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import type { GuestRowDb } from '@/lib/database.types'
import { GuestChip } from '@/components/admin/GuestChip'

const { admin } = weddingConfig
const copy = admin.tableManager

interface UnassignedTrayProps {
  guests: GuestRowDb[]
  hasConfirmedGuests: boolean
  selectedGuestId: string | null
  busy: boolean
  onSelectGuest: (guestId: string) => void
  onUnassign: (guest: GuestRowDb) => void
}

/** Bandeja de invitados confirmados sin mesa; tambien acepta soltarlos aqui. */
export function UnassignedTray({
  guests,
  hasConfirmedGuests,
  selectedGuestId,
  busy,
  onSelectGuest,
  onUnassign,
}: UnassignedTrayProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'tray' })

  return (
    <section
      ref={setNodeRef}
      aria-labelledby="tables-tray-title"
      className={cn(
        'card p-4 transition-[border-color,box-shadow] sm:p-5',
        isOver && 'border-accent ring-2 ring-accent/40',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Users className="size-4" strokeWidth={1.7} aria-hidden />
          </span>
          <div>
            <h3
              id="tables-tray-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.unassignedTitle}
            </h3>
            <p className="text-xs leading-relaxed text-ink-soft">{copy.unassignedHint}</p>
          </div>
        </div>
        <span className="inline-flex items-center rounded-full bg-surface-muted px-3 py-1 font-display text-lg font-medium leading-none tabular-nums text-ink">
          {guests.length}
        </span>
      </div>

      <div className="mt-4 flex min-h-16 flex-wrap content-start gap-2 rounded-field border border-dashed border-line-strong/80 bg-bg/50 p-3">
        {!hasConfirmedGuests ? (
          <p className="m-auto text-center text-sm leading-relaxed text-ink-faint">
            {copy.noConfirmedGuests}
          </p>
        ) : guests.length === 0 ? (
          <p className="m-auto text-center text-sm leading-relaxed text-ink-faint">
            {copy.unassignedEmpty}
          </p>
        ) : (
          guests.map((guest) => (
            <GuestChip
              key={guest.id}
              guest={guest}
              selected={selectedGuestId === guest.id}
              showUnassign={false}
              disabled={busy}
              onSelect={onSelectGuest}
              onUnassign={onUnassign}
            />
          ))
        )}
      </div>
    </section>
  )
}
