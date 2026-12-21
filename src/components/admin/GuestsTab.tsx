import {
  CheckCircle2,
  Clock,
  Search,
  SearchX,
  TriangleAlert,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import {
  DEFAULT_GUEST_FILTERS,
  EMPTY_GUEST_FORM,
  filterGuests,
  guestAllergenSummary,
  guestToFormValues,
  hasActiveGuestFilters,
  toGuestDbPayload,
} from '@/lib/adminGuests'
import type {
  GuestBusFilter,
  GuestFilters,
  GuestFormValues,
  GuestMenuFilter,
  GuestStatusFilter,
} from '@/lib/adminGuests'
import { getMenuLabel } from '@/lib/adminStats'
import { cn } from '@/lib/cn'
import type { BusRowDb, GuestRowDb, MenuRowDb } from '@/lib/database.types'
import { sortMenus } from '@/lib/menus'
import { formatTemplate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { ConfirmBar } from '@/components/admin/ConfirmBar'
import { GuestActions } from '@/components/admin/GuestActions'
import { GuestForm } from '@/components/admin/GuestForm'

const { admin } = weddingConfig
const copy = admin.guests

type Banner = { kind: 'success' | 'error'; text: string }
type ConfirmAction = { type: 'delete' | 'resetPin'; guest: GuestRowDb }
type FormState = { mode: 'create' } | { mode: 'edit'; guestId: string } | null
type SaveResult = { ok: true } | { ok: false; message: string }

interface GuestsTabProps {
  guests: GuestRowDb[]
  menus: MenuRowDb[]
  buses: BusRowDb[]
  onRefresh: () => Promise<void>
}

function GuestStatusBadge({ attending }: { attending: boolean | null }) {
  const key = attending === true ? 'attending' : attending === false ? 'notAttending' : 'pending'
  const Icon = attending === true ? UserCheck : attending === false ? UserX : Clock
  const classes =
    attending === true
      ? 'bg-success-soft text-success'
      : attending === false
        ? 'bg-danger-soft text-danger'
        : 'bg-gold-soft text-ink'

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-medium',
        classes,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {admin.status[key]}
    </span>
  )
}

function BusFlags({ guest, buses }: { guest: GuestRowDb; buses: BusRowDb[] }) {
  if (guest.attending !== true || (!guest.bus_outbound_id && !guest.bus_return_id)) {
    return <span className="text-ink-faint">{admin.pdf.none}</span>
  }

  const outbound = guest.bus_outbound_id
    ? buses.find((bus) => bus.id === guest.bus_outbound_id)
    : null
  const busReturn = guest.bus_return_id
    ? buses.find((bus) => bus.id === guest.bus_return_id)
    : null

  return (
    <span className="flex flex-wrap gap-1">
      {guest.bus_outbound_id ? (
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.65rem] font-medium text-accent-strong">
          {copy.busOutboundShort}
          {outbound ? `: ${outbound.name}` : ''}
        </span>
      ) : null}
      {guest.bus_return_id ? (
        <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[0.65rem] font-medium text-ink">
          {copy.busReturnShort}
          {busReturn ? `: ${busReturn.name}` : ''}
        </span>
      ) : null}
    </span>
  )
}

export function GuestsTab({ guests, menus, buses, onRefresh }: GuestsTabProps) {
  const [filters, setFilters] = useState<GuestFilters>(DEFAULT_GUEST_FILTERS)
  const [formState, setFormState] = useState<FormState>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const formContainerRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => filterGuests(guests, filters), [guests, filters])
  const filtersActive = hasActiveGuestFilters(filters)

  const editingGuest =
    formState?.mode === 'edit'
      ? (guests.find((guest) => guest.id === formState.guestId) ?? null)
      : null
  const formMode: 'create' | 'edit' | null = formState
    ? formState.mode === 'create'
      ? 'create'
      : editingGuest
        ? 'edit'
        : null
    : null
  const editingId = formMode === 'edit' && editingGuest ? editingGuest.id : null
  const formValues = useMemo(
    () => (formMode === 'edit' && editingGuest ? guestToFormValues(editingGuest) : EMPTY_GUEST_FORM),
    [formMode, editingGuest],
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

  function patchFilters(patch: Partial<GuestFilters>) {
    setFilters((previous) => ({ ...previous, ...patch }))
  }

  function clearFilters() {
    setFilters(DEFAULT_GUEST_FILTERS)
  }

  function openCreate() {
    setBanner(null)
    setFormState({ mode: 'create' })
  }

  function openEdit(guest: GuestRowDb) {
    setBanner(null)
    setFormState({ mode: 'edit', guestId: guest.id })
  }

  function closeForm() {
    setFormState(null)
  }

  function openConfirm(type: ConfirmAction['type'], guest: GuestRowDb) {
    setConfirmAction({ type, guest })
  }

  async function saveGuest(values: GuestFormValues): Promise<SaveResult> {
    if (!supabase) return { ok: false, message: copy.form.errors.generic }

    const payload = toGuestDbPayload(values)
    const result = editingId
      ? await supabase.from('guests').update(payload).eq('id', editingId)
      : await supabase.from('guests').insert(payload)

    if (result.error) {
      const message = result.error.message ?? ''
      return {
        ok: false,
        message:
          result.error.code === '23505'
            ? copy.form.errors.duplicatePhone
            : message.includes('bus_full')
              ? copy.form.errors.busFull
              : message.includes('invalid_bus')
                ? copy.form.errors.invalidBus
                : copy.form.errors.generic,
      }
    }

    await onRefresh()
    setBanner({
      kind: 'success',
      text: editingId ? copy.updatedMessage : copy.createdMessage,
    })
    setFormState(null)
    return { ok: true }
  }

  async function handleConfirmAction() {
    if (!confirmAction || !supabase || actionBusy) return

    setActionBusy(true)
    const { type, guest } = confirmAction
    try {
      if (type === 'delete') {
        const { error } = await supabase.from('guests').delete().eq('id', guest.id)
        if (error) throw error
        if (formState?.mode === 'edit' && formState.guestId === guest.id) setFormState(null)
        await onRefresh()
        setBanner({ kind: 'success', text: copy.deletedMessage })
      } else {
        const { error } = await supabase
          .from('guests')
          .update({
            pin_hash: null,
            pin_set_at: null,
            pin_failed_attempts: 0,
            pin_locked_until: null,
          })
          .eq('id', guest.id)
        if (error) throw error
        await onRefresh()
        setBanner({
          kind: 'success',
          text: formatTemplate(copy.pinResetMessage, { nombre: guest.full_name }),
        })
      }
    } catch {
      setBanner({ kind: 'error', text: copy.actionError })
    } finally {
      setActionBusy(false)
      setConfirmAction(null)
    }
  }

  const confirmMessage = confirmAction
    ? formatTemplate(
        confirmAction.type === 'delete' ? copy.deleteConfirm : copy.resetPinConfirm,
        { nombre: confirmAction.guest.full_name },
      )
    : ''

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
        </div>
        <button type="button" className="btn btn-primary min-h-11" onClick={openCreate}>
          <UserPlus className="size-4" aria-hidden />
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
        <div ref={formContainerRef} className="scroll-mt-28">
          <GuestForm
            key={formKey ?? 'new'}
            mode={formMode}
            menus={menus}
            buses={buses}
            initialValues={formValues}
            onSubmit={saveGuest}
            onCancel={closeForm}
          />
        </div>
      ) : null}

      {guests.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <UserPlus className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyListTitle}</h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">{copy.emptyListMessage}</p>
        </div>
      ) : (
        <>
          <div className="card p-4 sm:p-5">
            <div>
              <label htmlFor="admin-guest-search" className="field-label">
                {copy.searchLabel}
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
                  aria-hidden
                />
                <input
                  id="admin-guest-search"
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  placeholder={copy.searchPlaceholder}
                  className="field-input pl-10"
                  value={filters.search}
                  onChange={(event) => patchFilters({ search: event.target.value })}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="admin-filter-status" className="field-label text-xs">
                  {copy.filterStatusLabel}
                </label>
                <select
                  id="admin-filter-status"
                  className="field-input py-2.5 text-sm"
                  value={filters.status}
                  onChange={(event) =>
                    patchFilters({ status: event.target.value as GuestStatusFilter })
                  }
                >
                  <option value="all">{copy.filterStatusAll}</option>
                  <option value="attending">{admin.status.attending}</option>
                  <option value="pending">{admin.status.pending}</option>
                  <option value="declined">{admin.status.notAttending}</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-filter-menu" className="field-label text-xs">
                  {copy.filterMenuLabel}
                </label>
                <select
                  id="admin-filter-menu"
                  className="field-input py-2.5 text-sm"
                  value={filters.menu}
                  onChange={(event) =>
                    patchFilters({ menu: event.target.value as GuestMenuFilter })
                  }
                >
                  <option value="all">{copy.filterMenuAll}</option>
                  {sortMenus(menus).map((menu) => (
                    <option key={menu.id} value={menu.id}>
                      {menu.name}
                    </option>
                  ))}
                  <option value="none">{copy.filterMenuNone}</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-filter-bus" className="field-label text-xs">
                  {copy.filterBusLabel}
                </label>
                <select
                  id="admin-filter-bus"
                  className="field-input py-2.5 text-sm"
                  value={filters.bus}
                  onChange={(event) =>
                    patchFilters({ bus: event.target.value as GuestBusFilter })
                  }
                >
                  <option value="all">{copy.filterBusAll}</option>
                  <option value="outbound">{copy.filterBusOutbound}</option>
                  <option value="return">{copy.filterBusReturn}</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
              <p aria-live="polite">
                {formatTemplate(copy.countLabel, {
                  shown: filtered.length,
                  total: guests.length,
                })}
              </p>
              {filtersActive ? (
                <button
                  type="button"
                  className="font-medium text-accent-strong underline decoration-accent/30 underline-offset-4 hover:decoration-accent"
                  onClick={clearFilters}
                >
                  {copy.clearFiltersLabel}
                </button>
              ) : null}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-9 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-ink-soft">
                <SearchX className="size-5" strokeWidth={1.6} aria-hidden />
              </span>
              <h3 className="font-display text-2xl font-medium text-ink">
                {copy.emptyFilterTitle}
              </h3>
              <p className="max-w-md text-sm leading-relaxed text-ink-soft">
                {copy.emptyFilterMessage}
              </p>
              <button type="button" className="btn btn-secondary min-h-10 text-xs" onClick={clearFilters}>
                {copy.clearFiltersLabel}
              </button>
            </div>
          ) : (
            <>
              <div className="card hidden overflow-hidden lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <caption className="sr-only">{copy.title}</caption>
                    <thead>
                      <tr className="border-b border-line bg-surface-muted/60 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                        <th scope="col" className="px-4 py-3 font-medium">
                          {admin.pdf.tableGuestColumn}
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          {admin.pdf.tablePhoneColumn}
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          {admin.pdf.tableStatusColumn}
                        </th>
                        <th scope="col" className="px-4 py-3 text-center font-medium">
                          {admin.pdf.tableCompanionsColumn}
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          {admin.pdf.tableMenuColumn}
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          {admin.dashboard.busLabel}
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          {copy.actionsColumn}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filtered.map((guest) => {
                        const allergySummary = guestAllergenSummary(guest)
                        return (
                        <tr key={guest.id} className="align-top">
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-ink">{guest.full_name}</p>
                            {guest.email ? (
                              <p className="mt-0.5 break-all text-xs text-ink-soft">
                                {guest.email}
                              </p>
                            ) : null}
                            {allergySummary ? (
                              <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-danger">
                                <TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden />
                                <span>{allergySummary}</span>
                              </p>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-ink-soft">
                            {guest.phone}
                          </td>
                          <td className="px-4 py-3.5">
                            <GuestStatusBadge attending={guest.attending} />
                            <p className="mt-1.5 text-[0.68rem] text-ink-faint">
                              {guest.pin_hash ? copy.pinSetLabel : copy.pinMissingLabel}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-center tabular-nums text-ink-soft">
                            {guest.attending === true ? guest.companions : admin.pdf.none}
                          </td>
                          <td className="px-4 py-3.5 text-ink-soft">
                            {guest.attending === true
                              ? getMenuLabel(guest.menu_id, menus)
                              : admin.pdf.none}
                          </td>
                          <td className="px-4 py-3.5">
                            <BusFlags guest={guest} buses={buses} />
                          </td>
                          <td className="px-4 py-3.5">
                            <GuestActions
                              guest={guest}
                              variant="icons"
                              onEdit={() => openEdit(guest)}
                              onResetPin={() => openConfirm('resetPin', guest)}
                              onDelete={() => openConfirm('delete', guest)}
                            />
                          </td>
                        </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <ul className="space-y-3 lg:hidden">
                {filtered.map((guest) => {
                  const going = guest.attending === true
                  const allergySummary = guestAllergenSummary(guest)

                  return (
                    <li key={guest.id} className="card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{guest.full_name}</p>
                          <p className="mt-0.5 break-words text-xs text-ink-soft">
                            {guest.phone}
                            {guest.email ? ` · ${guest.email}` : ''}
                          </p>
                        </div>
                        <GuestStatusBadge attending={guest.attending} />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
                        <span className="rounded-full bg-surface-muted px-2.5 py-1">
                          {copy.form.companionsLabel}:{' '}
                          {going ? guest.companions : admin.pdf.none}
                        </span>
                        <span className="rounded-full bg-surface-muted px-2.5 py-1">
                          {going ? getMenuLabel(guest.menu_id, menus) : admin.pdf.noMenu}
                        </span>
                        <BusFlags guest={guest} buses={buses} />
                        <span className="text-[0.68rem] text-ink-faint">
                          {guest.pin_hash ? copy.pinSetLabel : copy.pinMissingLabel}
                        </span>
                      </div>

                      {allergySummary ? (
                        <p className="mt-2.5 flex items-start gap-1.5 rounded-field bg-danger-soft/70 px-3 py-2 text-xs leading-relaxed text-danger">
                          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          <span>{allergySummary}</span>
                        </p>
                      ) : null}

                      <div className="mt-3 border-t border-line pt-3">
                        <GuestActions
                          guest={guest}
                          variant="labels"
                          onEdit={() => openEdit(guest)}
                          onResetPin={() => openConfirm('resetPin', guest)}
                          onDelete={() => openConfirm('delete', guest)}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </>
      )}

      {confirmAction ? (
        <ConfirmBar
          message={confirmMessage}
          busy={actionBusy}
          onConfirm={() => void handleConfirmAction()}
          onCancel={() => setConfirmAction(null)}
        />
      ) : null}
    </div>
  )
}
