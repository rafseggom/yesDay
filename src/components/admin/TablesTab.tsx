import {
  DndContext,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { Armchair, CheckCircle2, Plus, TriangleAlert, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import {
  EMPTY_TABLE_FORM,
  tableToFormValues,
  toTableDbPayload,
} from '@/lib/adminTables'
import type { TableFormValues } from '@/lib/adminTables'
import { cn } from '@/lib/cn'
import type { GuestRowDb, TableRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { ConfirmBar } from '@/components/admin/ConfirmBar'
import { TableCard } from '@/components/admin/TableCard'
import { TableForm } from '@/components/admin/TableForm'
import { UnassignedTray } from '@/components/admin/UnassignedTray'

const { admin } = weddingConfig
const copy = admin.tableManager

type Banner = { kind: 'success' | 'error'; text: string }
type FormState = { mode: 'create' } | { mode: 'edit'; tableId: string } | null
type SaveResult = { ok: true } | { ok: false; message: string }

interface TablesTabProps {
  guests: GuestRowDb[]
  tables: TableRowDb[]
  onRefresh: () => Promise<void>
}

function sortGuestsByName(list: GuestRowDb[]): GuestRowDb[] {
  return [...list].sort((a, b) => a.full_name.localeCompare(b.full_name, 'es'))
}

export function TablesTab({ guests, tables, onRefresh }: TablesTabProps) {
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null)
  const [formState, setFormState] = useState<FormState>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [confirmTable, setConfirmTable] = useState<TableRowDb | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const formContainerRef = useRef<HTMLDivElement>(null)
  const draggedRef = useRef(false)

  // Arrastrar con raton exige 6 px de movimiento; en tactil se inicia con una
  // pulsacion larga (220 ms) para no impedir el scroll de la pagina.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  )

  const confirmedGuests = useMemo(
    () => sortGuestsByName(guests.filter((guest) => guest.attending === true)),
    [guests],
  )

  const sortedTables = useMemo(
    () =>
      [...tables].sort(
        (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
      ),
    [tables],
  )

  const tableGuests = useMemo(() => {
    const map = new Map<string, GuestRowDb[]>()
    for (const table of sortedTables) map.set(table.id, [])
    for (const guest of confirmedGuests) {
      if (!guest.table_id) continue
      const list = map.get(guest.table_id)
      if (list) list.push(guest)
    }
    return map
  }, [confirmedGuests, sortedTables])

  const unassignedGuests = useMemo(
    () => confirmedGuests.filter((guest) => !guest.table_id),
    [confirmedGuests],
  )

  const selectedGuest =
    confirmedGuests.find((guest) => guest.id === selectedGuestId) ?? null

  const editingTable =
    formState?.mode === 'edit'
      ? (tables.find((table) => table.id === formState.tableId) ?? null)
      : null
  const formMode: 'create' | 'edit' | null = formState
    ? formState.mode === 'create'
      ? 'create'
      : editingTable
        ? 'edit'
        : null
    : null
  const editingId = formMode === 'edit' && editingTable ? editingTable.id : null
  const formValues = useMemo(
    () => (formMode === 'edit' && editingTable ? tableToFormValues(editingTable) : EMPTY_TABLE_FORM),
    [formMode, editingTable],
  )
  const formKey = formMode ? (editingId ?? 'new') : null

  useEffect(() => {
    if (!formKey) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formContainerRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [formKey])

  function toggleSelect(guestId: string) {
    if (draggedRef.current) return
    setSelectedGuestId((previous) => (previous === guestId ? null : guestId))
  }

  async function moveGuest(guest: GuestRowDb, tableId: string | null, tableName: string | null) {
    if (busy) return
    if ((guest.table_id ?? null) === tableId) {
      setSelectedGuestId(null)
      return
    }
    if (!supabase) {
      setBanner({ kind: 'error', text: copy.actionError })
      return
    }

    setBusy(true)
    setBanner(null)
    try {
      const { error } = await supabase.from('guests').update({ table_id: tableId }).eq('id', guest.id)
      if (error) throw error
      await onRefresh()
      setBanner({
        kind: 'success',
        text: tableName
          ? formatTemplate(copy.assignedMessage, { nombre: guest.full_name, mesa: tableName })
          : formatTemplate(copy.unassignedMessage, { nombre: guest.full_name }),
      })
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setBusy(false)
      setSelectedGuestId(null)
    }
  }

  function handleAssignSelected(table: TableRowDb) {
    if (!selectedGuest || busy) return
    void moveGuest(selectedGuest, table.id, table.name)
  }

  function handleUnassign(guest: GuestRowDb) {
    if (busy) return
    void moveGuest(guest, null, null)
  }

  function handleDragEnd(event: DragEndEvent) {
    draggedRef.current = true
    window.setTimeout(() => {
      draggedRef.current = false
    }, 250)

    const activeId = String(event.active.id)
    const overId = event.over ? String(event.over.id) : null
    if (!activeId.startsWith('guest:') || !overId) return

    const guest = confirmedGuests.find((item) => item.id === activeId.slice('guest:'.length))
    if (!guest) return

    if (overId === 'tray') {
      void moveGuest(guest, null, null)
      return
    }

    if (overId.startsWith('table:')) {
      const table = sortedTables.find((item) => item.id === overId.slice('table:'.length))
      if (table) void moveGuest(guest, table.id, table.name)
    }
  }

  function openCreate() {
    setBanner(null)
    setFormState({ mode: 'create' })
  }

  function openEdit(table: TableRowDb) {
    setBanner(null)
    setFormState({ mode: 'edit', tableId: table.id })
  }

  async function saveTable(values: TableFormValues): Promise<SaveResult> {
    if (!supabase) return { ok: false, message: copy.form.errors.generic }

    const payload = toTableDbPayload(values)
    const result = editingTable
      ? await supabase.from('tables').update(payload).eq('id', editingTable.id)
      : await supabase.from('tables').insert({
          ...payload,
          position: tables.reduce((max, table) => Math.max(max, table.position), -1) + 1,
        })

    if (result.error) {
      return {
        ok: false,
        message:
          result.error.code === '23505'
            ? copy.form.errors.duplicateName
            : copy.form.errors.generic,
      }
    }

    await onRefresh()
    setBanner({
      kind: 'success',
      text: editingTable ? copy.updatedMessage : copy.createdMessage,
    })
    setFormState(null)
    return { ok: true }
  }

  async function handleDeleteTable() {
    if (!confirmTable || !supabase || actionBusy) return
    setActionBusy(true)
    const table = confirmTable
    try {
      const { error } = await supabase.from('tables').delete().eq('id', table.id)
      if (error) throw error
      if (formState?.mode === 'edit' && formState.tableId === table.id) setFormState(null)
      await onRefresh()
      setBanner({ kind: 'success', text: copy.deletedMessage })
    } catch {
      setBanner({ kind: 'error', text: admin.states.saveError })
    } finally {
      setActionBusy(false)
      setConfirmTable(null)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        draggedRef.current = true
        window.setTimeout(() => {
          draggedRef.current = false
        }, 250)
      }}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {copy.title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {copy.description}
            </p>
          </div>
          <button type="button" className="btn btn-primary min-h-11" onClick={openCreate}>
            <Plus className="size-4" aria-hidden />
            {copy.addTableLabel}
          </button>
        </div>

        {banner ? (
          <div
            role={banner.kind === 'error' ? 'alert' : 'status'}
            className={cn(
              'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
              banner.kind === 'success'
                ? 'border-success/25 bg-success-soft text-ink'
                : 'border-danger/25 bg-danger-soft text-danger',
            )}
          >
            {banner.kind === 'success' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            ) : (
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            <p>{banner.text}</p>
          </div>
        ) : null}

        {formMode ? (
          <div ref={formContainerRef} className="scroll-mt-28">
            <TableForm
              key={formKey ?? 'new'}
              mode={formMode}
              initialValues={formValues}
              onSubmit={saveTable}
              onCancel={() => setFormState(null)}
            />
          </div>
        ) : null}

        {selectedGuest ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-field border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink"
          >
            <p className="flex items-center gap-2 font-medium">
              <Armchair className="size-4 shrink-0 text-accent-strong" aria-hidden />
              {formatTemplate(copy.selectedBanner, { nombre: selectedGuest.full_name })}
            </p>
            <button
              type="button"
              className="btn btn-ghost min-h-9 gap-1.5 px-3 py-1.5 text-xs"
              onClick={() => setSelectedGuestId(null)}
            >
              <X className="size-3.5" aria-hidden />
              {copy.cancelSelectionLabel}
            </button>
          </div>
        ) : null}

        <UnassignedTray
          guests={unassignedGuests}
          hasConfirmedGuests={confirmedGuests.length > 0}
          selectedGuestId={selectedGuest?.id ?? null}
          busy={busy}
          onSelectGuest={toggleSelect}
          onUnassign={handleUnassign}
        />

        {sortedTables.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <Armchair className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <h3 className="font-display text-2xl font-medium text-ink">
              {copy.tablesEmptyTitle}
            </h3>
            <p className="max-w-md text-sm leading-relaxed text-ink-soft">
              {copy.tablesEmptyMessage}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {sortedTables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                guests={tableGuests.get(table.id) ?? []}
                selectedGuest={selectedGuest}
                busy={busy}
                onAssignSelected={handleAssignSelected}
                onSelectGuest={toggleSelect}
                onUnassign={handleUnassign}
                onEdit={openEdit}
                onDelete={setConfirmTable}
              />
            ))}
          </div>
        )}

        <p className="text-xs leading-relaxed text-ink-faint">
          {copy.confirmedOnlyNote} {copy.dragHint}
        </p>

        {confirmTable ? (
          <ConfirmBar
            message={formatTemplate(copy.deleteConfirm, { mesa: confirmTable.name })}
            busy={actionBusy}
            onConfirm={() => void handleDeleteTable()}
            onCancel={() => setConfirmTable(null)}
          />
        ) : null}
      </div>
    </DndContext>
  )
}
