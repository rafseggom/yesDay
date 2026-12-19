import { LoaderCircle, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import {
  RsvpApiError,
  isValidPhoneInput,
  isValidPinInput,
  rsvpLogin,
  type RsvpLoginResult,
} from '@/lib/rsvp'

const { auth } = weddingConfig.rsvp

interface RsvpAuthCardProps {
  notice?: string | null
  onAuthenticated: (session: RsvpLoginResult) => void
}

export function RsvpAuthCard({ notice, onAuthenticated }: RsvpAuthCardProps) {
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    if (!isValidPhoneInput(phone) || !isValidPinInput(pin)) {
      setError(auth.errors.invalidFormat)
      return
    }

    setSubmitting(true)
    try {
      const session = await rsvpLogin(phone, pin)
      onAuthenticated(session)
    } catch (caught) {
      if (caught instanceof RsvpApiError) {
        if (caught.code === 'invalid_credentials') setError(auth.errors.invalidCredentials)
        else if (caught.code === 'invalid_format') setError(auth.errors.invalidFormat)
        else if (caught.code === 'locked') setError(auth.errors.locked)
        else setError(auth.errors.generic)
      } else {
        setError(auth.errors.generic)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <LockKeyhole className="size-5" strokeWidth={1.6} aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-[1.75rem] font-medium leading-tight text-ink sm:text-3xl">
          {auth.title}
        </h3>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-soft">
          {auth.description}
        </p>
      </div>

      {notice ? (
        <p
          role="status"
          className="mt-5 rounded-field border border-gold/30 bg-gold-soft/60 px-4 py-3 text-sm leading-relaxed text-ink"
        >
          {notice}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6" noValidate>
        <div>
          <label htmlFor="rsvp-phone" className="field-label">
            {auth.phoneLabel}
          </label>
          <input
            id="rsvp-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={auth.phonePlaceholder}
            className="field-input"
            value={phone}
            disabled={submitting}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              setPhone(event.target.value)
              setError(null)
            }}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="rsvp-pin" className="field-label">
            {auth.pinLabel}
          </label>
          <input
            id="rsvp-pin"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder={auth.pinPlaceholder}
            className="field-input tracking-[0.35em]"
            value={pin}
            disabled={submitting}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              setPin(event.target.value.replace(/\D/g, '').slice(0, 4))
              setError(null)
            }}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn-primary mt-6 min-h-12 w-full"
          disabled={submitting}
        >
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <LockKeyhole className="size-4" aria-hidden />
          )}
          {submitting ? auth.submittingLabel : auth.submitLabel}
        </button>
      </form>
    </div>
  )
}
