import { CalendarCheck, Check, CheckCircle2, LoaderCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { MenuId } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { RsvpApiError, rsvpUpdate } from '@/lib/rsvp'
import type { RsvpGuest } from '@/lib/rsvp'

const { form } = weddingConfig.rsvp

const COMPANION_OPTIONS = Array.from({ length: 11 }, (_, count) => count)

interface RsvpFormProps {
  token: string
  guest: RsvpGuest
  onSaved: (guest: RsvpGuest) => void
  onSessionExpired: () => void
}

interface RadioCardProps {
  name: string
  checked: boolean
  disabled: boolean
  required?: boolean
  onChange: () => void
  children: ReactNode
}

function RadioCard({ name, checked, disabled, required, onChange, children }: RadioCardProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-field border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60',
        checked
          ? 'border-accent bg-accent-soft shadow-soft'
          : 'border-line-strong bg-surface hover:border-accent/60',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        required={required}
        disabled={disabled}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
          checked ? 'border-accent bg-accent' : 'border-line-strong bg-surface',
        )}
      >
        {checked ? <span className="size-1.5 rounded-full bg-on-accent" /> : null}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  )
}

interface CheckCardProps {
  checked: boolean
  disabled: boolean
  label: string
  hint: string
  onChange: () => void
}

function CheckCard({ checked, disabled, label, hint, onChange }: CheckCardProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-field border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60',
        checked
          ? 'border-accent bg-accent-soft shadow-soft'
          : 'border-line-strong bg-surface hover:border-accent/60',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[0.3rem] border transition-colors',
          checked ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-surface',
        )}
      >
        {checked ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="text-xs font-normal leading-relaxed text-ink-soft">{hint}</span>
      </span>
    </label>
  )
}

export function RsvpForm({ token, guest, onSaved, onSessionExpired }: RsvpFormProps) {
  const [fullName, setFullName] = useState(guest.fullName)
  const [attending, setAttending] = useState<boolean | null>(guest.attending)
  const [companions, setCompanions] = useState(guest.companions)
  const [menuType, setMenuType] = useState<MenuId | null>(guest.menuType)
  const [allergies, setAllergies] = useState(guest.allergies ?? '')
  const [busOutbound, setBusOutbound] = useState(guest.busOutbound)
  const [busReturn, setBusReturn] = useState(guest.busReturn)
  const [email, setEmail] = useState(guest.email ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  const going = attending === true

  function markEdited() {
    if (saved) setSaved(false)
    if (error) setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    setError(null)
    setSaved(false)

    const trimmedName = fullName.trim()
    if (trimmedName.length < 2) {
      setError(form.nameRequiredError)
      nameRef.current?.focus()
      return
    }
    if (attending === null) return

    setSubmitting(true)
    try {
      const { guest: updated } = await rsvpUpdate(token, {
        fullName: trimmedName,
        email,
        attending,
        companions: attending ? companions : 0,
        menuType: attending ? menuType : null,
        allergies: attending ? allergies : '',
        busOutbound: attending && busOutbound,
        busReturn: attending && busReturn,
      })

      setFullName(updated.fullName)
      setAttending(updated.attending)
      setCompanions(updated.companions)
      setMenuType(updated.menuType)
      setAllergies(updated.allergies ?? '')
      setBusOutbound(updated.busOutbound)
      setBusReturn(updated.busReturn)
      setEmail(updated.email ?? '')
      setSaved(true)
      onSaved(updated)
    } catch (caught) {
      if (caught instanceof RsvpApiError && caught.code === 'session_expired') {
        onSessionExpired()
        return
      }
      setError(form.errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="rsvp-name" className="field-label">
          {form.nameLabel}
        </label>
        <input
          ref={nameRef}
          id="rsvp-name"
          name="fullName"
          type="text"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          placeholder={form.namePlaceholder}
          className="field-input"
          value={fullName}
          disabled={submitting}
          onChange={(event) => {
            setFullName(event.target.value)
            markEdited()
          }}
        />
      </div>

      <fieldset className="min-w-0">
        <legend className="field-label">{form.attendanceLabel}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <RadioCard
            name="attending"
            checked={attending === true}
            required
            disabled={submitting}
            onChange={() => {
              setAttending(true)
              markEdited()
            }}
          >
            <span className="text-sm font-medium text-ink">{form.attendanceYes}</span>
          </RadioCard>
          <RadioCard
            name="attending"
            checked={attending === false}
            disabled={submitting}
            onChange={() => {
              setAttending(false)
              markEdited()
            }}
          >
            <span className="text-sm font-medium text-ink">{form.attendanceNo}</span>
          </RadioCard>
        </div>
      </fieldset>

      {going ? (
        <>
          <div>
            <label htmlFor="rsvp-companions" className="field-label">
              {form.companionsLabel}
            </label>
            <select
              id="rsvp-companions"
              name="companions"
              className="field-input"
              value={companions}
              disabled={submitting}
              onChange={(event) => {
                setCompanions(Number(event.target.value))
                markEdited()
              }}
            >
              {COMPANION_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count === 0 ? form.companionsNone : count}
                </option>
              ))}
            </select>
            <p className="field-hint">{form.companionsHint}</p>
          </div>

          <fieldset className="min-w-0">
            <legend className="field-label">{form.menuLabel}</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {form.menuOptions.map((option) => (
                <RadioCard
                  key={option.id}
                  name="menuType"
                  checked={menuType === option.id}
                  required
                  disabled={submitting}
                  onChange={() => {
                    setMenuType(option.id)
                    markEdited()
                  }}
                >
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-ink">{option.label}</span>
                    <span className="text-xs font-normal leading-relaxed text-ink-soft">
                      {option.description}
                    </span>
                  </span>
                </RadioCard>
              ))}
            </div>
            <p className="field-hint">{form.menuHint}</p>
          </fieldset>

          <div>
            <label htmlFor="rsvp-allergies" className="field-label">
              {form.allergiesLabel}
            </label>
            <textarea
              id="rsvp-allergies"
              name="allergies"
              rows={3}
              maxLength={500}
              placeholder={form.allergiesPlaceholder}
              className="field-input min-h-24 resize-y"
              value={allergies}
              disabled={submitting}
              onChange={(event) => {
                setAllergies(event.target.value)
                markEdited()
              }}
            />
          </div>

          <fieldset className="min-w-0">
            <legend className="field-label">{form.busLabel}</legend>
            <p className="field-hint mt-0 mb-2.5">{form.busHint}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <CheckCard
                checked={busOutbound}
                disabled={submitting}
                label={form.busOutboundLabel}
                hint={form.busOutboundHint}
                onChange={() => {
                  setBusOutbound((value) => !value)
                  markEdited()
                }}
              />
              <CheckCard
                checked={busReturn}
                disabled={submitting}
                label={form.busReturnLabel}
                hint={form.busReturnHint}
                onChange={() => {
                  setBusReturn((value) => !value)
                  markEdited()
                }}
              />
            </div>
          </fieldset>
        </>
      ) : null}

      <div>
        <label htmlFor="rsvp-email" className="field-label">
          {form.emailLabel}{' '}
          <span className="font-normal text-ink-faint">({form.emailOptionalTag})</span>
        </label>
        <input
          id="rsvp-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          placeholder={form.emailPlaceholder}
          className="field-input"
          value={email}
          disabled={submitting}
          onChange={(event) => {
            setEmail(event.target.value)
            markEdited()
          }}
        />
        <p className="field-hint">{form.emailHint}</p>
      </div>

      {saved ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-field border border-success/25 bg-success-soft px-4 py-3 text-sm"
        >
          <p className="flex items-center gap-2 font-medium text-success">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            {form.successTitle}
          </p>
          <p className="mt-1 leading-relaxed text-ink-soft">{form.successMessage}</p>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-primary min-h-12 w-full"
        disabled={submitting}
      >
        {submitting ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <CalendarCheck className="size-4" aria-hidden />
        )}
        {submitting ? form.submittingLabel : form.submitLabel}
      </button>
    </form>
  )
}
