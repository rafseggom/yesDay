import { LoaderCircle, Pencil, Save, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { AllergenCode } from '@/config/weddingConfig'
import { validateGuestForm } from '@/lib/adminGuests'
import type { GuestAttendanceInput, GuestFormValues } from '@/lib/adminGuests'
import { sortBusesForDirection } from '@/lib/adminBuses'
import { ALLERGENS, normalizeAllergens } from '@/lib/allergens'
import type { BusRowDb, MenuRowDb } from '@/lib/database.types'
import { sortMenus } from '@/lib/menus'
import { AllergenCheckboxes } from '@/components/menu/AllergenCheckboxes'

const { admin } = weddingConfig
const copy = admin.guests.form

const ATTENDANCE_OPTIONS: Array<{ value: GuestAttendanceInput; label: string }> = [
  { value: 'pending', label: copy.statusPending },
  { value: 'attending', label: copy.statusAttending },
  { value: 'declined', label: copy.statusNotAttending },
]

const COMPANION_OPTIONS = Array.from({ length: 11 }, (_, count) => count)

type SubmitResult = { ok: true } | { ok: false; message: string }

interface GuestFormProps {
  mode: 'create' | 'edit'
  menus: MenuRowDb[]
  buses: BusRowDb[]
  initialValues: GuestFormValues
  onSubmit: (values: GuestFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function GuestForm({
  mode,
  menus,
  buses,
  initialValues,
  onSubmit,
  onCancel,
}: GuestFormProps) {
  const [values, setValues] = useState<GuestFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const going = values.attendance === 'attending'
  const outboundBuses = sortBusesForDirection(buses, 'outbound')
  const returnBuses = sortBusesForDirection(buses, 'return')

  function update(patch: Partial<GuestFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
  }

  function toggleAllergen(code: AllergenCode) {
    update({
      allergenCodes: values.allergenCodes.includes(code)
        ? normalizeAllergens(values.allergenCodes.filter((item) => item !== code))
        : normalizeAllergens([...values.allergenCodes, code]),
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const validation = validateGuestForm(values)
    if (validation === 'name') {
      setError(copy.errors.nameRequired)
      nameRef.current?.focus()
      return
    }
    if (validation === 'phone') {
      setError(copy.errors.phoneInvalid)
      phoneRef.current?.focus()
      return
    }
    if (validation === 'email') {
      setError(copy.errors.emailInvalid)
      emailRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      const result = await onSubmit(values)
      if (!result.ok) setError(result.message)
    } catch {
      setError(copy.errors.generic)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card border-accent/30 p-5 sm:p-6" noValidate>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          {mode === 'create' ? (
            <UserPlus className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          ) : (
            <Pencil className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          )}
        </span>
        <h3 className="font-display text-2xl font-medium leading-tight text-ink">
          {mode === 'create' ? admin.guests.newTitle : admin.guests.editTitle}
        </h3>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-guest-name" className="field-label">
            {copy.nameLabel}
          </label>
          <input
            ref={nameRef}
            id="admin-guest-name"
            name="fullName"
            type="text"
            maxLength={120}
            placeholder={copy.namePlaceholder}
            className="field-input"
            value={values.fullName}
            disabled={submitting}
            onChange={(event) => update({ fullName: event.target.value })}
          />
        </div>

        <div>
          <label htmlFor="admin-guest-phone" className="field-label">
            {copy.phoneLabel}
          </label>
          <input
            ref={phoneRef}
            id="admin-guest-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            maxLength={24}
            placeholder={copy.phonePlaceholder}
            className="field-input"
            value={values.phone}
            disabled={submitting}
            onChange={(event) => update({ phone: event.target.value })}
          />
          <p className="field-hint">{copy.phoneHint}</p>
        </div>

        <div>
          <label htmlFor="admin-guest-email" className="field-label">
            {copy.emailLabel}
          </label>
          <input
            ref={emailRef}
            id="admin-guest-email"
            name="email"
            type="email"
            inputMode="email"
            maxLength={254}
            placeholder={copy.emailPlaceholder}
            className="field-input"
            value={values.email}
            disabled={submitting}
            onChange={(event) => update({ email: event.target.value })}
          />
        </div>

        <div>
          <label htmlFor="admin-guest-status" className="field-label">
            {copy.statusLabel}
          </label>
          <select
            id="admin-guest-status"
            name="attendance"
            className="field-input"
            value={values.attendance}
            disabled={submitting}
            onChange={(event) =>
              update({ attendance: event.target.value as GuestAttendanceInput })
            }
          >
            {ATTENDANCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {going ? (
          <>
            <div>
              <label htmlFor="admin-guest-companions" className="field-label">
                {copy.companionsLabel}
              </label>
              <select
                id="admin-guest-companions"
                name="companions"
                className="field-input"
                value={values.companions}
                disabled={submitting}
                onChange={(event) => update({ companions: Number(event.target.value) })}
              >
                {COMPANION_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count === 0 ? copy.companionsNone : count}
                  </option>
                ))}
              </select>
              <p className="field-hint">{copy.companionsHint}</p>
            </div>

            <div>
              <label htmlFor="admin-guest-menu" className="field-label">
                {copy.menuLabel}
              </label>
              <select
                id="admin-guest-menu"
                name="menuId"
                className="field-input"
                value={values.menuId ?? ''}
                disabled={submitting}
                onChange={(event) =>
                  update({ menuId: event.target.value ? event.target.value : null })
                }
              >
                <option value="">{copy.menuNone}</option>
                {sortMenus(menus).map((menu) => (
                  <option key={menu.id} value={menu.id}>
                    {menu.name}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="min-w-0 sm:col-span-2">
              <legend className="field-label">{copy.allergensChecklistLabel}</legend>
              <AllergenCheckboxes
                options={ALLERGENS}
                selected={values.allergenCodes}
                onToggle={toggleAllergen}
                disabled={submitting}
              />
            </fieldset>

            <div className="sm:col-span-2">
              <label htmlFor="admin-guest-allergies" className="field-label">
                {copy.allergiesLabel}
              </label>
              <textarea
                id="admin-guest-allergies"
                name="allergies"
                rows={2}
                maxLength={500}
                placeholder={copy.allergiesPlaceholder}
                className="field-input min-h-20 resize-y"
                value={values.allergies}
                disabled={submitting}
                onChange={(event) => update({ allergies: event.target.value })}
              />
            </div>

            {outboundBuses.length > 0 || returnBuses.length > 0 ? (
              <fieldset className="min-w-0 sm:col-span-2">
                <legend className="field-label">{copy.busLabel}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="admin-guest-bus-outbound" className="field-label text-xs">
                      {copy.busOutboundLabel}
                    </label>
                    <select
                      id="admin-guest-bus-outbound"
                      name="busOutboundId"
                      className="field-input"
                      value={values.busOutboundId ?? ''}
                      disabled={submitting || outboundBuses.length === 0}
                      onChange={(event) =>
                        update({ busOutboundId: event.target.value || null })
                      }
                    >
                      <option value="">{copy.busNoneLabel}</option>
                      {outboundBuses.map((bus) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.name} · {bus.departure_time}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="admin-guest-bus-return" className="field-label text-xs">
                      {copy.busReturnLabel}
                    </label>
                    <select
                      id="admin-guest-bus-return"
                      name="busReturnId"
                      className="field-input"
                      value={values.busReturnId ?? ''}
                      disabled={submitting || returnBuses.length === 0}
                      onChange={(event) =>
                        update({ busReturnId: event.target.value || null })
                      }
                    >
                      <option value="">{copy.busNoneLabel}</option>
                      {returnBuses.map((bus) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.name} · {bus.departure_time}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>
            ) : null}
          </>
        ) : null}
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          className="btn btn-ghost min-h-11"
          onClick={onCancel}
          disabled={submitting}
        >
          {admin.cancelLabel}
        </button>
        <button type="submit" className="btn btn-primary min-h-11" disabled={submitting}>
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {submitting ? copy.savingLabel : copy.saveLabel}
        </button>
      </div>
    </form>
  )
}
