import { LoaderCircle, Pencil, Plus, Save } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { validateMenuForm } from '@/lib/adminMenus'
import type { MenuFormValues } from '@/lib/adminMenus'

const copy = weddingConfig.admin.menus
const form = copy.menuForm

type SubmitResult = { ok: true } | { ok: false; message: string }

interface MenuFormProps {
  mode: 'create' | 'edit'
  initialValues: MenuFormValues
  onSubmit: (values: MenuFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function MenuForm({ mode, initialValues, onSubmit, onCancel }: MenuFormProps) {
  const [values, setValues] = useState<MenuFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)

  function update(patch: Partial<MenuFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const validation = validateMenuForm(values)
    if (validation === 'name') {
      setError(copy.errors.menuNameRequired)
      nameRef.current?.focus()
      return
    }
    if (validation === 'description') {
      setError(copy.errors.menuDescriptionTooLong)
      descriptionRef.current?.focus()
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
            <Plus className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          ) : (
            <Pencil className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          )}
        </span>
        <h3 className="font-display text-2xl font-medium leading-tight text-ink">
          {mode === 'create' ? form.newTitle : form.editTitle}
        </h3>
      </div>

      <div className="mt-5 grid gap-4">
        <div>
          <label htmlFor="admin-menu-name" className="field-label">
            {form.nameLabel}
          </label>
          <input
            ref={nameRef}
            id="admin-menu-name"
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

        <div>
          <label htmlFor="admin-menu-description" className="field-label">
            {form.descriptionLabel}
          </label>
          <textarea
            ref={descriptionRef}
            id="admin-menu-description"
            name="description"
            rows={2}
            maxLength={400}
            placeholder={form.descriptionPlaceholder}
            className="field-input min-h-20 resize-y"
            value={values.description}
            disabled={submitting}
            onChange={(event) => update({ description: event.target.value })}
          />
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
