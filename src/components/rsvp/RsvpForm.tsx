import { CalendarCheck, CheckCircle2, LoaderCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { AllergenCode } from '@/config/weddingConfig'
import { ALLERGENS, normalizeAllergens } from '@/lib/allergens'
import type { PublicBus } from '@/lib/buses'
import { seatsNeeded, stopNames } from '@/lib/buses'
import { cn } from '@/lib/cn'
import { formatTemplate } from '@/lib/format'
import { getAllergensInMenu, sortMenus } from '@/lib/menus'
import type { MenuWithDishes } from '@/lib/menus'
import { RsvpApiError, rsvpUpdate } from '@/lib/rsvp'
import type { RsvpGuest } from '@/lib/rsvp'
import { AllergenCheckboxes } from '@/components/menu/AllergenCheckboxes'

const { form } = weddingConfig.rsvp

const COMPANION_OPTIONS = Array.from({ length: 11 }, (_, count) => count)

export type MenusStatus = 'loading' | 'ready' | 'error'
export type BusesStatus = 'loading' | 'ready' | 'error'

interface RsvpFormProps {
  token: string
  guest: RsvpGuest
  menus: MenuWithDishes[]
  menusStatus: MenusStatus
  buses: PublicBus[]
  busesStatus: BusesStatus
  onRetryMenus: () => void
  onRetryBuses: () => void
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

interface BusOptionGroupProps {
  name: string
  legend: string
  buses: PublicBus[]
  value: string | null
  persistedId: string | null
  persistedSeats: number
  neededSeats: number
  disabled: boolean
  onChange: (busId: string | null) => void
}

function BusOptionGroup({
  name,
  legend,
  buses,
  value,
  persistedId,
  persistedSeats,
  neededSeats,
  disabled,
  onChange,
}: BusOptionGroupProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="field-label text-xs">{legend}</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <RadioCard
          name={name}
          checked={value === null}
          disabled={disabled}
          onChange={() => onChange(null)}
        >
          <span className="text-sm font-medium text-ink">{form.busNoneLabel}</span>
        </RadioCard>

        {buses.map((bus) => {
          const availableForGuest =
            bus.seatsLeft + (persistedId === bus.id ? persistedSeats : 0)
          const enough = availableForGuest >= neededSeats
          const isOwn = persistedId === bus.id

          let seatsLabel: string
          if (!enough) {
            seatsLabel = availableForGuest <= 0 ? form.busFullLabel : form.busNotEnoughLabel
          } else if (isOwn) {
            seatsLabel = form.busSeatsOwnLabel
          } else if (bus.seatsLeft === 1) {
            seatsLabel = form.busSeatsLeftSingular
          } else {
            seatsLabel = formatTemplate(form.busSeatsLeftPlural, { count: bus.seatsLeft })
          }

          return (
            <RadioCard
              key={bus.id}
              name={name}
              checked={value === bus.id}
              disabled={disabled || !enough}
              onChange={() => onChange(bus.id)}
            >
              <span className="flex flex-col gap-1">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink">{bus.name}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[0.65rem] font-medium',
                      !enough
                        ? 'bg-danger-soft text-danger'
                        : isOwn
                          ? 'bg-accent-soft text-accent-strong'
                          : 'bg-success-soft text-success',
                    )}
                  >
                    {seatsLabel}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                  <span className="font-medium text-accent-strong">{bus.departureTime}</span>
                  <span>
                    {bus.origin} → {bus.destination}
                  </span>
                </span>
                {bus.stops.length > 0 ? (
                  <span className="text-xs leading-relaxed text-ink-faint">
                    {form.busStopsLabel}: {stopNames(bus.stops)}
                  </span>
                ) : null}
              </span>
            </RadioCard>
          )
        })}
      </div>
    </fieldset>
  )
}

export function RsvpForm({
  token,
  guest,
  menus,
  menusStatus,
  buses,
  busesStatus,
  onRetryMenus,
  onRetryBuses,
  onSaved,
  onSessionExpired,
}: RsvpFormProps) {
  const [fullName, setFullName] = useState(guest.fullName)
  const [attending, setAttending] = useState<boolean | null>(guest.attending)
  const [companions, setCompanions] = useState(guest.companions)
  const [menuId, setMenuId] = useState<string | null>(guest.menuId)
  const [allergenCodes, setAllergenCodes] = useState<AllergenCode[]>(() =>
    normalizeAllergens(guest.allergenCodes),
  )
  const [allergies, setAllergies] = useState(guest.allergies ?? '')
  const [busOutboundId, setBusOutboundId] = useState<string | null>(guest.busOutboundId)
  const [busReturnId, setBusReturnId] = useState<string | null>(guest.busReturnId)
  const [email, setEmail] = useState(guest.email ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  const going = attending === true
  const sortedMenus = sortMenus(menus)
  const menusReady = menusStatus === 'ready' && sortedMenus.length > 0
  const selectedMenu = sortedMenus.find((menu) => menu.id === menuId) ?? null
  const menuAllergenCodes = getAllergensInMenu(selectedMenu)
  const menuAllergenSet = new Set(menuAllergenCodes)
  const menuAllergenOptions = ALLERGENS.filter((allergen) =>
    menuAllergenSet.has(allergen.code),
  )
  const otherAllergenOptions = ALLERGENS.filter(
    (allergen) => !menuAllergenSet.has(allergen.code),
  )
  const hasMenuAllergens = menuAllergenOptions.length > 0
  const outboundBuses = buses.filter((bus) => bus.direction === 'outbound')
  const returnBuses = buses.filter((bus) => bus.direction === 'return')
  const showBusSection =
    busesStatus !== 'ready' || outboundBuses.length > 0 || returnBuses.length > 0
  const neededSeats = seatsNeeded(companions)
  const persistedSeats = seatsNeeded(guest.companions)

  function toggleAllergen(code: AllergenCode) {
    setAllergenCodes((previous) =>
      previous.includes(code)
        ? normalizeAllergens(previous.filter((item) => item !== code))
        : normalizeAllergens([...previous, code]),
    )
    markEdited()
  }

  function handleCompanionsChange(next: number) {
    setCompanions(next)
    const seats = seatsNeeded(next)

    if (busOutboundId) {
      const bus = outboundBuses.find((item) => item.id === busOutboundId)
      const available =
        bus ? bus.seatsLeft + (guest.busOutboundId === bus.id ? persistedSeats : 0) : 0
      if (!bus || available < seats) setBusOutboundId(null)
    }
    if (busReturnId) {
      const bus = returnBuses.find((item) => item.id === busReturnId)
      const available =
        bus ? bus.seatsLeft + (guest.busReturnId === bus.id ? persistedSeats : 0) : 0
      if (!bus || available < seats) setBusReturnId(null)
    }

    markEdited()
  }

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
    if (attending && !menuId) {
      setError(form.menuRequiredError)
      return
    }

    setSubmitting(true)
    try {
      const { guest: updated } = await rsvpUpdate(token, {
        fullName: trimmedName,
        email,
        attending,
        companions: attending ? companions : 0,
        menuId: attending ? menuId : null,
        allergenCodes: attending ? allergenCodes : [],
        allergies: attending ? allergies : '',
        busOutboundId: attending ? busOutboundId : null,
        busReturnId: attending ? busReturnId : null,
      })

      setFullName(updated.fullName)
      setAttending(updated.attending)
      setCompanions(updated.companions)
      setMenuId(updated.menuId)
      setAllergenCodes(normalizeAllergens(updated.allergenCodes))
      setAllergies(updated.allergies ?? '')
      setBusOutboundId(updated.busOutboundId)
      setBusReturnId(updated.busReturnId)
      setEmail(updated.email ?? '')
      setSaved(true)
      onSaved(updated)
    } catch (caught) {
      if (caught instanceof RsvpApiError && caught.code === 'session_expired') {
        onSessionExpired()
        return
      }
      if (caught instanceof RsvpApiError && caught.code === 'invalid_menu') {
        setError(form.menuUnavailableError)
        onRetryMenus()
        return
      }
      if (caught instanceof RsvpApiError && caught.code === 'bus_full') {
        setError(form.busFullError)
        setBusOutboundId(null)
        setBusReturnId(null)
        onRetryBuses()
        return
      }
      if (caught instanceof RsvpApiError && caught.code === 'invalid_bus') {
        setError(form.busInvalidError)
        setBusOutboundId(null)
        setBusReturnId(null)
        onRetryBuses()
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
              onChange={(event) => handleCompanionsChange(Number(event.target.value))}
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
            {menusStatus === 'loading' ? (
              <p
                role="status"
                className="flex items-center gap-2 rounded-field border border-line bg-bg/60 px-4 py-3 text-sm text-ink-soft"
              >
                <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                {form.menuLoadingLabel}
              </p>
            ) : menusStatus === 'error' ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="leading-relaxed">{form.menuErrorLabel}</p>
                <button
                  type="button"
                  className="btn btn-secondary min-h-10 shrink-0 px-4 py-2 text-xs"
                  onClick={onRetryMenus}
                  disabled={submitting}
                >
                  {form.menuRetryLabel}
                </button>
              </div>
            ) : sortedMenus.length === 0 ? (
              <p className="rounded-field border border-dashed border-line-strong bg-bg/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
                {form.menuEmptyLabel}
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {sortedMenus.map((option) => (
                  <RadioCard
                    key={option.id}
                    name="menuId"
                    checked={menuId === option.id}
                    required
                    disabled={submitting}
                    onChange={() => {
                      setMenuId(option.id)
                      markEdited()
                    }}
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-ink">{option.name}</span>
                      {option.description ? (
                        <span className="text-xs font-normal leading-relaxed text-ink-soft">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                  </RadioCard>
                ))}
              </div>
            )}
            <p className="field-hint">{form.menuHint}</p>
          </fieldset>

          {hasMenuAllergens ? (
            <fieldset className="min-w-0">
              <legend className="field-label">{form.menuAllergensLabel}</legend>
              <p className="field-hint mt-0 mb-2.5">{form.menuAllergensHint}</p>
              <AllergenCheckboxes
                options={menuAllergenOptions}
                selected={allergenCodes}
                onToggle={toggleAllergen}
                disabled={submitting}
              />
            </fieldset>
          ) : null}

          {otherAllergenOptions.length > 0 ? (
            <fieldset className="min-w-0">
              <legend className="field-label">
                {hasMenuAllergens ? form.otherAllergensLabel : form.allAllergensLabel}
              </legend>
              <p className="field-hint mt-0 mb-2.5">
                {hasMenuAllergens ? form.otherAllergensHint : form.allAllergensHint}
              </p>
              <AllergenCheckboxes
                options={otherAllergenOptions}
                selected={allergenCodes}
                onToggle={toggleAllergen}
                disabled={submitting}
              />
            </fieldset>
          ) : null}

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

          {showBusSection ? (
            <fieldset className="min-w-0">
              <legend className="field-label">{form.busLabel}</legend>
              <p className="field-hint mt-0 mb-2.5">{form.busHint}</p>
              {busesStatus === 'loading' ? (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-field border border-line bg-bg/60 px-4 py-3 text-sm text-ink-soft"
                >
                  <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                  {form.busLoadingLabel}
                </p>
              ) : busesStatus === 'error' ? (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="leading-relaxed">{form.busErrorLabel}</p>
                  <button
                    type="button"
                    className="btn btn-secondary min-h-10 shrink-0 px-4 py-2 text-xs"
                    onClick={onRetryBuses}
                    disabled={submitting}
                  >
                    {form.busRetryLabel}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {outboundBuses.length > 0 ? (
                    <BusOptionGroup
                      name="busOutboundId"
                      legend={form.busOutboundLegend}
                      buses={outboundBuses}
                      value={busOutboundId}
                      persistedId={guest.busOutboundId}
                      persistedSeats={persistedSeats}
                      neededSeats={neededSeats}
                      disabled={submitting}
                      onChange={(id) => {
                        setBusOutboundId(id)
                        markEdited()
                      }}
                    />
                  ) : null}
                  {returnBuses.length > 0 ? (
                    <BusOptionGroup
                      name="busReturnId"
                      legend={form.busReturnLegend}
                      buses={returnBuses}
                      value={busReturnId}
                      persistedId={guest.busReturnId}
                      persistedSeats={persistedSeats}
                      neededSeats={neededSeats}
                      disabled={submitting}
                      onChange={(id) => {
                        setBusReturnId(id)
                        markEdited()
                      }}
                    />
                  ) : null}
                </div>
              )}
            </fieldset>
          ) : null}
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
        disabled={submitting || (going && !menusReady)}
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
