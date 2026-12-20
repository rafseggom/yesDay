import { Armchair, LoaderCircle, Pencil, Save } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { validateTableForm } from '@/lib/adminTables'
import type { TableFormValues, TableShapeValue } from '@/lib/adminTables'

const { admin } = weddingConfig
const copy = admin.tableManager
const form = copy.form

type SubmitResult = { ok: true } | { ok: false; message: string }

interface TableFormProps {
  mode: 'create' | 'edit'
  initialValues: TableFormValues
  onSubmit: (values: TableFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function TableForm({ mode, initialValues, onSubmit, onCancel }: TableFormProps) {
  const [values, setValues] = useState<TableFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const capacityRef = useRef<HTMLInputElement>(null)

  function update(patch: Partial<TableFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const validation = validateTableForm(values)
    if (validation === 'name') {
      setError(form.errors.nameRequired)
      nameRef.current?.focus()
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
            <Armchair className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          ) : (
            <Pencil className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          )}
        </span>
        <h3 className="font-display text-2xl font-medium leading-tight text-ink">
          {mode === 'create' ? copy.newTableTitle : copy.editTableTitle}
        </h3>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="admin-table-name" className="field-label">
            {form.nameLabel}
          </label>
          <input
            ref={nameRef}
            id="admin-table-name"
            name="name"
            type="text"
            maxLength={60}
            placeholder={form.namePlaceholder}
            className="field-input"
            value={values.name}
            disabled={submitting}
            onChange={(event) => update({ name: event.target.value })}
          />
        </div>

        <div>
          <label htmlFor="admin-table-shape" className="field-label">
            {copy.shapeLabel}
          </label>
          <select
            id="admin-table-shape"
            name="shape"
            className="field-input"
            value={values.shape}
            disabled={submitting}
            onChange={(event) => update({ shape: event.target.value as TableShapeValue })}
          >
            <option value="round">{copy.shapeRound}</option>
            <option value="rectangular">{copy.shapeRectangular}</option>
          </select>
        </div>

        <div>
          <label htmlFor="admin-table-capacity" className="field-label">
            {form.capacityLabel}
          </label>
          <input
            ref={capacityRef}
            id="admin-table-capacity"
            name="capacity"
            type="number"
            inputMode="numeric"
            min={1}
            max={40}
            step={1}
            className="field-input"
            value={values.capacity}
            disabled={submitting}
            onChange={(event) => update({ capacity: Number(event.target.value) })}
          />
          <p className="field-hint">{form.capacityHint}</p>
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
          {admin.cancelLabel}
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
