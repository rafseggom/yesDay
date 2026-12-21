import { Bus, LoaderCircle, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { validateBusForm } from '@/lib/adminBuses'
import type { BusFormValues } from '@/lib/adminBuses'
import { cn } from '@/lib/cn'
import { formatTemplate } from '@/lib/format'
import { emptyLocation } from '@/lib/places'
import type { BusLocation } from '@/lib/places'
import { LocationPicker } from '@/components/admin/LocationPicker'

const copy = weddingConfig.admin.buses
const form = copy.form
const locationCopy = copy.location

type SubmitResult = { ok: true } | { ok: false; message: string }

interface BusFormProps {
  mode: 'create' | 'edit'
  initialValues: BusFormValues
  onSubmit: (values: BusFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function BusForm({ mode, initialValues, onSubmit, onCancel }: BusFormProps) {
  const [values, setValues] = useState<BusFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const originRef = useRef<HTMLDivElement>(null)
  const destinationRef = useRef<HTMLDivElement>(null)
  const stopsRef = useRef<HTMLDivElement>(null)
  const timeRef = useRef<HTMLInputElement>(null)
  const capacityRef = useRef<HTMLInputElement>(null)

  function update(patch: Partial<BusFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
  }

  function updateStop(index: number, next: BusLocation) {
    update({
      stops: values.stops.map((stop, stopIndex) => (stopIndex === index ? next : stop)),
    })
  }

  function addStop() {
    update({ stops: [...values.stops, emptyLocation()] })
  }

  function removeStop(index: number) {
    update({ stops: values.stops.filter((_, stopIndex) => stopIndex !== index) })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const validation = validateBusForm(values)
    if (validation === 'name') {
      setError(form.errors.nameRequired)
      nameRef.current?.focus()
      return
    }
    if (validation === 'origin') {
      setError(form.errors.originRequired)
      originRef.current?.querySelector<HTMLInputElement>('input')?.focus()
      return
    }
    if (validation === 'destination') {
      setError(form.errors.destinationRequired)
      destinationRef.current?.querySelector<HTMLInputElement>('input')?.focus()
      return
    }
    if (validation === 'stops') {
      setError(form.errors.stopsTooLong)
      stopsRef.current?.querySelector<HTMLInputElement>('input')?.focus()
      return
    }
    if (validation === 'departureTime') {
      setError(form.errors.departureTimeInvalid)
      timeRef.current?.focus()
      return
    }
    if (validation === 'capacity') {
      setError(form.errors.capacityInvalid)
      capacityRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      const result = await onSubmit(values)
      if (!result.ok) setError(result.message)
    } catch {
      setError(form.errors.generic)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card border-accent/30 p-5 sm:p-6" noValidate>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          {mode === 'create' ? (
            <Bus className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          ) : (
            <Pencil className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          )}
        </span>
        <h3 className="font-display text-2xl font-medium leading-tight text-ink">
          {mode === 'create' ? form.newTitle : form.editTitle}
        </h3>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-bus-direction" className="field-label">
            {form.directionLabel}
          </label>
          <select
            id="admin-bus-direction"
            name="direction"
            className="field-input"
            value={values.direction}
            disabled={submitting}
            onChange={(event) =>
              update({ direction: event.target.value as BusFormValues['direction'] })
            }
          >
            <option value="outbound">{form.directionOutbound}</option>
            <option value="return">{form.directionReturn}</option>
          </select>
        </div>

        <div>
          <label htmlFor="admin-bus-name" className="field-label">
            {form.nameLabel}
          </label>
          <input
            ref={nameRef}
            id="admin-bus-name"
            name="name"
            type="text"
            maxLength={80}
            placeholder={form.namePlaceholder}
            className="field-input"
            value={values.name}
            disabled={submitting}
            onChange={(event) => update({ name: event.target.value })}
          />
        </div>

        <div ref={originRef}>
          <LocationPicker
            id="admin-bus-origin"
            label={form.originLabel}
            value={values.origin}
            onChange={(origin) => update({ origin })}
            placeholder={form.originPlaceholder}
            disabled={submitting}
          />
        </div>

        <div ref={destinationRef}>
          <LocationPicker
            id="admin-bus-destination"
            label={form.destinationLabel}
            value={values.destination}
            onChange={(destination) => update({ destination })}
            placeholder={form.destinationPlaceholder}
            disabled={submitting}
          />
        </div>

        <div>
          <label htmlFor="admin-bus-time" className="field-label">
            {form.departureTimeLabel}
          </label>
          <input
            ref={timeRef}
            id="admin-bus-time"
            name="departureTime"
            type="time"
            className="field-input"
            value={values.departureTime}
            disabled={submitting}
            onChange={(event) => update({ departureTime: event.target.value })}
          />
        </div>

        <div>
          <label htmlFor="admin-bus-capacity" className="field-label">
            {form.capacityLabel}
          </label>
          <input
            ref={capacityRef}
            id="admin-bus-capacity"
            name="capacity"
            type="number"
            inputMode="numeric"
            min={1}
            max={300}
            step={1}
            className="field-input"
            value={values.capacity}
            disabled={submitting}
            onChange={(event) => update({ capacity: event.target.value })}
          />
          <p className="field-hint">{form.capacityHint}</p>
        </div>

        <div ref={stopsRef} className="sm:col-span-2">
          <p className="field-label">{form.stopsLabel}</p>
          <p className="field-hint mt-0 mb-3">{form.stopsHint}</p>

          {values.stops.length > 0 ? (
            <ul className="space-y-3">
              {values.stops.map((stop, index) => (
                <li key={index} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <LocationPicker
                      id={`admin-bus-stop-${index}`}
                      label={formatTemplate(locationCopy.stopLabel, { numero: index + 1 })}
                      value={stop}
                      onChange={(next) => updateStop(index, next)}
                      placeholder={form.stopsPlaceholder}
                      disabled={submitting}
                    />
                  </div>
                  <button
                    type="button"
                    className="mt-7 flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-danger hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                    onClick={() => removeStop(index)}
                    disabled={submitting}
                    aria-label={locationCopy.removeStopLabel}
                    title={locationCopy.removeStopLabel}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            className={cn(
              'btn btn-secondary min-h-10 px-4 py-2 text-xs',
              values.stops.length > 0 ? 'mt-3' : '',
            )}
            onClick={addStop}
            disabled={submitting || values.stops.length >= 30}
          >
            <Plus className="size-3.5" aria-hidden />
            {locationCopy.addStopLabel}
          </button>
        </div>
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
          {weddingConfig.admin.cancelLabel}
        </button>
        <button type="submit" className="btn btn-primary min-h-11" disabled={submitting}>
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {submitting ? form.savingLabel : form.saveLabel}
        </button>
      </div>
    </form>
  )
}
