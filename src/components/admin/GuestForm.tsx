import { LoaderCircle, Pencil, Save, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { MenuId } from '@/config/weddingConfig'
import { validateGuestForm } from '@/lib/adminGuests'
import type { GuestAttendanceInput, GuestFormValues } from '@/lib/adminGuests'

const { admin, rsvp } = weddingConfig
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
  initialValues: GuestFormValues
  onSubmit: (values: GuestFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function GuestForm({ mode, initialValues, onSubmit, onCancel }: GuestFormProps) {
  const [values, setValues] = useState<GuestFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const going = values.attendance === 'attending'

  function update(patch: Partial<GuestFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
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
                name="menuType"
                className="field-input"
                value={values.menuType ?? ''}
                disabled={submitting}
                onChange={(event) =>
                  update({ menuType: event.target.value ? (event.target.value as MenuId) : null })
                }
              >
                <option value="">{copy.menuNone}</option>
                {rsvp.form.menuOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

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

            <fieldset className="min-w-0 sm:col-span-2">
              <legend className="field-label">{copy.busLabel}</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    className="size-4 accent-accent"
                    checked={values.busOutbound}
                    disabled={submitting}
                    onChange={(event) => update({ busOutbound: event.target.checked })}
                  />
                  {copy.busOutboundLabel}
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    className="size-4 accent-accent"
                    checked={values.busReturn}
                    disabled={submitting}
                    onChange={(event) => update({ busReturn: event.target.checked })}
                  />
                  {copy.busReturnLabel}
                </label>
              </div>
            </fieldset>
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
