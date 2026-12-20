import { useDroppable } from '@dnd-kit/core'
import { Armchair, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { seatsUsedByGuests, tableShapeLabel } from '@/lib/adminTables'
import { cn } from '@/lib/cn'
import type { GuestRowDb, TableRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { GuestChip } from '@/components/admin/GuestChip'

const { admin } = weddingConfig
const copy = admin.tableManager

interface TableCardProps {
  table: TableRowDb
  guests: GuestRowDb[]
  selectedGuest: GuestRowDb | null
  busy: boolean
  onAssignSelected: (table: TableRowDb) => void
  onSelectGuest: (guestId: string) => void
  onUnassign: (guest: GuestRowDb) => void
  onEdit: (table: TableRowDb) => void
  onDelete: (table: TableRowDb) => void
}

const iconButtonClass =
  'flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-accent hover:text-accent-strong'

/** Tarjeta de mesa: zona de soltado (@dnd-kit) y destino del flujo por toques. */
export function TableCard({
  table,
  guests,
  selectedGuest,
  busy,
  onAssignSelected,
  onSelectGuest,
  onUnassign,
  onEdit,
  onDelete,
}: TableCardProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `table:${table.id}`,
    data: { tableId: table.id },
  })

  const seats = seatsUsedByGuests(guests)
  const overCapacity = seats > table.capacity
  const percent = Math.min(100, Math.round((seats / table.capacity) * 100))
  const selecting = selectedGuest !== null

  return (
    <section
      ref={setNodeRef}
      aria-label={`${copy.title}: ${table.name}`}
      onClick={() => {
        if (selectedGuest) onAssignSelected(table)
      }}
      className={cn(
        'card flex h-full flex-col p-4 transition-[border-color,box-shadow,background-color] sm:p-5',
        selecting && 'cursor-pointer border-accent/50 hover:border-accent hover:shadow-card',
        isOver && 'border-accent bg-accent-soft/40 ring-2 ring-accent/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-display text-2xl font-medium leading-tight text-ink">
            {table.name}
          </h3>
          <p className="mt-1 text-xs text-ink-soft">{tableShapeLabel(table.shape)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className={iconButtonClass}
            onClick={(event) => {
              event.stopPropagation()
              onEdit(table)
            }}
            aria-label={`${copy.editActionLabel}: ${table.name}`}
            title={copy.editActionLabel}
          >
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={cn(iconButtonClass, 'hover:border-danger hover:text-danger')}
            onClick={(event) => {
              event.stopPropagation()
              onDelete(table)
            }}
            aria-label={`${copy.deleteActionLabel}: ${table.name}`}
            title={copy.deleteActionLabel}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className={cn('font-medium', overCapacity ? 'text-danger' : 'text-ink-soft')}>
            {formatTemplate(copy.seatsLabel, { used: seats, capacity: table.capacity })}
          </span>
          <span className="text-ink-faint" aria-hidden>
            {percent}%
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300',
              overCapacity ? 'bg-danger' : 'bg-accent',
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
        {overCapacity ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
            <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
            {copy.overCapacityLabel}
          </p>
        ) : null}
      </div>

      <div
        className={cn(
          'mt-4 flex min-h-20 flex-1 flex-wrap content-start gap-2 rounded-field border border-dashed p-3 transition-colors',
          isOver ? 'border-accent bg-surface/70' : 'border-line-strong/80 bg-bg/50',
        )}
      >
        {guests.length === 0 ? (
          <p className="m-auto text-center text-xs leading-relaxed text-ink-faint">
            {copy.tableEmpty}
          </p>
        ) : (
          guests.map((guest) => (
            <GuestChip
              key={guest.id}
              guest={guest}
              selected={selectedGuest?.id === guest.id}
              showUnassign
              disabled={busy}
              onSelect={onSelectGuest}
              onUnassign={onUnassign}
            />
          ))
        )}
      </div>

      {selectedGuest ? (
        <button
          type="button"
          className="btn btn-primary mt-3 min-h-10 w-full text-xs"
          onClick={(event) => {
            event.stopPropagation()
            onAssignSelected(table)
          }}
          disabled={busy}
        >
          <Armchair className="size-3.5" aria-hidden />
          {copy.assignHereLabel}
        </button>
      ) : null}
    </section>
  )
}
