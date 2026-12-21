import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { BusDirectionKey } from '@/config/weddingConfig'
import {
  busToFormValues,
  emptyBusForm,
  seatUsageByBus,
  toBusDbPayload,
} from '@/lib/adminBuses'
import type { BusFormValues } from '@/lib/adminBuses'
import { cn } from '@/lib/cn'
import type { BusRowDb, GuestRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { nextPosition, reorderItem } from '@/lib/menus'
import { normalizeLocation } from '@/lib/places'
import { supabase } from '@/lib/supabase'
import { ConfirmBar } from '@/components/admin/ConfirmBar'
import { BusForm } from '@/components/admin/BusForm'

const { admin } = weddingConfig
const copy = admin.buses

type Banner = { kind: 'success' | 'error'; text: string }
type SaveResult = { ok: true } | { ok: false; message: string }
type BusFormState =
  | { mode: 'create'; direction: BusDirectionKey }
  | { mode: 'edit'; id: string }
  | null

interface IconActionProps {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
  tone?: 'default' | 'danger'
}

function IconAction({ icon: Icon, label, onClick, disabled, tone = 'default' }: IconActionProps) {
  return (
    <button
      type="button"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'danger'
          ? 'hover:border-danger hover:text-danger'
          : 'hover:border-accent hover:text-accent-strong',
      )}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  )
}

function sortBusesByDirection(buses: BusRowDb[], direction: BusDirectionKey): BusRowDb[] {
  return [...buses]
    .filter((bus) => bus.direction === direction)
    .sort(
      (a, b) =>
        a.position - b.position ||
        a.departure_time.localeCompare(b.departure_time) ||
        a.name.localeCompare(b.name, 'es'),
    )
}

interface BusesTabProps {
  buses: BusRowDb[]
  guests: GuestRowDb[]
  onRefresh: () => Promise<void>
}

export function BusesTab({ buses, guests, onRefresh }: BusesTabProps) {
  const [busForm, setBusForm] = useState<BusFormState>(null)
  const [confirmBus, setConfirmBus] = useState<BusRowDb | null>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const formRef = useRef<HTMLDivElement>(null)

  const outboundBuses = useMemo(() => sortBusesByDirection(buses, 'outbound'), [buses])
  const returnBuses = useMemo(() => sortBusesByDirection(buses, 'return'), [buses])
  const usageByBus = useMemo(() => seatUsageByBus(guests), [guests])

  const editingBus =
    busForm?.mode === 'edit' ? (buses.find((bus) => bus.id === busForm.id) ?? null) : null
  const formMode: 'create' | 'edit' | null = busForm
    ? busForm.mode === 'create'
      ? 'create'
      : editingBus
        ? 'edit'
        : null
    : null

  const formValues = useMemo(
    () =>
      formMode === 'edit' && editingBus
        ? busToFormValues(editingBus)
        : emptyBusForm(busForm?.mode === 'create' ? busForm.direction : 'outbound'),
    [formMode, editingBus, busForm],
  )
  const formKey =
    formMode === 'edit' && editingBus
      ? editingBus.id
      : formMode === 'create'
        ? `new-${busForm?.mode === 'create' ? busForm.direction : 'outbound'}`
        : null

  useEffect(() => {
    if (!formKey) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [formKey])

  function openCreate(direction: BusDirectionKey = 'outbound') {
    setBanner(null)
    setBusForm({ mode: 'create', direction })
  }

  function openEdit(bus: BusRowDb) {
    setBanner(null)
    setBusForm({ mode: 'edit', id: bus.id })
  }

  async function saveBus(values: BusFormValues): Promise<SaveResult> {
    if (!supabase) return { ok: false, message: copy.form.errors.generic }
    const payload = toBusDbPayload(values)
    const current = formMode === 'edit' ? editingBus : null

    if (current) {
      const usedSeats = usageByBus.get(current.id) ?? 0
      if (current.direction !== payload.direction && usedSeats > 0) {
        return { ok: false, message: copy.form.errors.directionInUse }
      }
      if (payload.capacity < usedSeats) {
        return { ok: false, message: copy.form.errors.capacityBelowUsed }
      }
    }

    const directionChanged = current !== null && current.direction !== payload.direction
    const result =
      current && !directionChanged
        ? await supabase.from('buses').update(payload).eq('id', current.id)
        : current && directionChanged
          ? await supabase
              .from('buses')
              .update({
                ...payload,
                position: nextPosition(buses.filter((bus) => bus.direction === payload.direction)),
              })
              .eq('id', current.id)
          : await supabase.from('buses').insert({
              ...payload,
              position: nextPosition(buses.filter((bus) => bus.direction === payload.direction)),
            })

    if (result.error) {
      const message = result.error.message ?? ''
      return {
        ok: false,
        message:
          result.error.code === '23505'
            ? copy.form.errors.nameDuplicate
            : message.includes('bus_in_use')
              ? copy.form.errors.directionInUse
              : message.includes('capacity_below_used')
                ? copy.form.errors.capacityBelowUsed
                : copy.form.errors.generic,
      }
    }

    await onRefresh()
    setBanner({
      kind: 'success',
      text: current ? copy.updatedMessage : copy.createdMessage,
    })
    setBusForm(null)
    return { ok: true }
  }

  async function moveBus(bus: BusRowDb, direction: -1 | 1) {
    if (!supabase || ordering) return
    const group = bus.direction === 'outbound' ? outboundBuses : returnBuses
    const { changes } = reorderItem(group, bus.id, direction)
    if (changes.length === 0) return

    setOrdering(true)
    setBanner(null)
    try {
      for (const change of changes) {
        const { error } = await supabase
          .from('buses')
          .update({ position: change.position })
          .eq('id', change.id)
        if (error) throw error
      }
      await onRefresh()
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setOrdering(false)
    }
  }

  async function handleDelete() {
    if (!confirmBus || !supabase || actionBusy) return
    setActionBusy(true)
    setBanner(null)
    try {
      const { error } = await supabase.from('buses').delete().eq('id', confirmBus.id)
      if (error) throw error
      if (busForm?.mode === 'edit' && busForm.id === confirmBus.id) setBusForm(null)
      await onRefresh()
      setBanner({ kind: 'success', text: copy.deletedMessage })
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setActionBusy(false)
      setConfirmBus(null)
    }
  }

  function renderBusCard(bus: BusRowDb, index: number, group: BusRowDb[]) {
    const used = usageByBus.get(bus.id) ?? 0
    const seatsLeft = Math.max(0, bus.capacity - used)
    const percent = Math.min(100, Math.round((used / bus.capacity) * 100))
    const full = seatsLeft === 0
    const stopLabels = Array.isArray(bus.stops)
      ? bus.stops.map((stop) => normalizeLocation(stop).name).filter((name) => name.length > 0)
      : []

    return (
      <li key={bus.id} className="rounded-field border border-line bg-bg/50 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-2xl font-medium leading-none text-accent-strong">
                <Clock className="size-4" strokeWidth={1.7} aria-hidden />
                {bus.departure_time}
              </span>
              <span className="text-sm font-medium text-ink">{bus.name}</span>
            </div>
            <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              <span>{bus.origin}</span>
            </p>
            <p className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
              <span>{bus.destination}</span>
            </p>
            {stopLabels.length > 0 ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                <span>
                  <span className="font-medium text-ink">{copy.stopsLabel}: </span>
                  {stopLabels.join(' · ')}
                </span>
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <IconAction
              icon={ArrowUp}
              label={copy.moveUpLabel}
              onClick={() => void moveBus(bus, -1)}
              disabled={index === 0 || ordering}
            />
            <IconAction
              icon={ArrowDown}
              label={copy.moveDownLabel}
              onClick={() => void moveBus(bus, 1)}
              disabled={index === group.length - 1 || ordering}
            />
            <IconAction icon={Pencil} label={copy.editLabel} onClick={() => openEdit(bus)} />
            <IconAction
              icon={Trash2}
              label={copy.deleteLabel}
              onClick={() => {
                setBanner(null)
                setConfirmBus(bus)
              }}
              tone="danger"
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink-soft">
              {formatTemplate(copy.occupancyLabel, { used, capacity: bus.capacity })}
            </span>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-1 text-[0.68rem] font-medium',
                full ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
              )}
            >
              {full
                ? copy.seatsFullLabel
                : seatsLeft === 1
                  ? copy.seatsLeftSingular
                  : formatTemplate(copy.seatsLeftPlural, { count: seatsLeft })}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={formatTemplate(copy.occupancyLabel, { used, capacity: bus.capacity })}
            aria-valuemin={0}
            aria-valuemax={bus.capacity}
            aria-valuenow={Math.min(used, bus.capacity)}
            className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className={cn(
                'h-full rounded-full transition-[width] duration-300',
                full ? 'bg-danger' : 'bg-accent',
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </li>
    )
  }

  function renderDirection(
    direction: BusDirectionKey,
    title: string,
    emptyMessage: string,
    group: BusRowDb[],
  ) {
    return (
      <section className="card p-4 sm:p-5" aria-labelledby={`admin-buses-${direction}`}>
        <div className="flex items-center justify-between gap-3">
          <h3
            id={`admin-buses-${direction}`}
            className="font-display text-2xl font-medium leading-tight text-ink"
          >
            {title}
          </h3>
          <button
            type="button"
            className="btn btn-secondary min-h-10 px-3.5 py-2 text-xs"
            onClick={() => openCreate(direction)}
          >
            <Plus className="size-3.5" aria-hidden />
            {copy.addLabel}
          </button>
        </div>

        {group.length === 0 ? (
          <p className="mt-4 rounded-field border border-dashed border-line-strong bg-bg/60 px-4 py-4 text-xs leading-relaxed text-ink-soft">
            {emptyMessage}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {group.map((bus, index) => renderBusCard(bus, index, group))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
        </div>
        <button type="button" className="btn btn-primary min-h-11" onClick={() => openCreate()}>
          <Plus className="size-4" aria-hidden />
          {copy.addLabel}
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
        <div ref={formRef} className="scroll-mt-28">
          <BusForm
            key={formKey ?? 'new'}
            mode={formMode}
            initialValues={formValues}
            onSubmit={saveBus}
            onCancel={() => setBusForm(null)}
          />
        </div>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
        {renderDirection('outbound', copy.outboundTitle, copy.outboundEmpty, outboundBuses)}
        {renderDirection('return', copy.returnTitle, copy.returnEmpty, returnBuses)}
      </div>

      {confirmBus ? (
        <ConfirmBar
          message={formatTemplate(copy.deleteConfirm, { nombre: confirmBus.name })}
          busy={actionBusy}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmBus(null)}
        />
      ) : null}
    </div>
  )
}
