import { LoaderCircle, Pencil, Save, UtensilsCrossed } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { AllergenCode } from '@/config/weddingConfig'
import { validateDishForm } from '@/lib/adminMenus'
import type { DishFormValues } from '@/lib/adminMenus'
import { ALLERGENS, ALLERGEN_ICONS, normalizeAllergens } from '@/lib/allergens'
import { cn } from '@/lib/cn'
import type { MenuRowDb } from '@/lib/database.types'
import { sortMenus } from '@/lib/menus'

const copy = weddingConfig.admin.menus
const form = copy.dishForm

type SubmitResult = { ok: true } | { ok: false; message: string }

interface DishFormProps {
  mode: 'create' | 'edit'
  menus: MenuRowDb[]
  initialValues: DishFormValues
  onSubmit: (values: DishFormValues) => Promise<SubmitResult>
  onCancel: () => void
}

export function DishForm({ mode, menus, initialValues, onSubmit, onCancel }: DishFormProps) {
  const [values, setValues] = useState<DishFormValues>(initialValues)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLSelectElement>(null)
  const categoryRef = useRef<HTMLInputElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const categoryListId = useId()

  const sortedMenus = sortMenus(menus)

  function update(patch: Partial<DishFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }))
    if (error) setError(null)
  }

  function toggleAllergen(code: AllergenCode) {
    const selected = values.allergens.includes(code)
    const next = selected
      ? values.allergens.filter((item) => item !== code)
      : normalizeAllergens([...values.allergens, code])
    update({ allergens: next })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)

    const validation = validateDishForm(values)
    if (validation === 'menu') {
      setError(copy.errors.dishMenuRequired)
      menuRef.current?.focus()
      return
    }
    if (validation === 'name') {
      setError(copy.errors.dishNameRequired)
      nameRef.current?.focus()
      return
    }
    if (validation === 'category') {
      setError(copy.errors.dishCategoryTooLong)
      categoryRef.current?.focus()
      return
    }
    if (validation === 'description') {
      setError(copy.errors.dishDescriptionTooLong)
      descriptionRef.current?.focus()
      return
    }
    if (validation === 'allergen') {
      setError(copy.errors.dishAllergenInvalid)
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
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-accent/30 bg-surface-muted/40 p-4 sm:p-5"
      noValidate
    >
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          {mode === 'create' ? (
            <UtensilsCrossed className="size-4" strokeWidth={1.6} aria-hidden />
          ) : (
            <Pencil className="size-4" strokeWidth={1.6} aria-hidden />
          )}
        </span>
        <h4 className="font-display text-xl font-medium leading-tight text-ink sm:text-2xl">
          {mode === 'create' ? form.newTitle : form.editTitle}
        </h4>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-dish-menu" className="field-label">
            {form.menuLabel}
          </label>
          <select
            ref={menuRef}
            id="admin-dish-menu"
            name="menuId"
            className="field-input"
            value={values.menuId}
            disabled={submitting}
            onChange={(event) => update({ menuId: event.target.value })}
          >
            <option value="">{form.menuPlaceholder}</option>
            {sortedMenus.map((menu) => (
              <option key={menu.id} value={menu.id}>
                {menu.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="admin-dish-name" className="field-label">
            {form.nameLabel}
          </label>
          <input
            ref={nameRef}
            id="admin-dish-name"
            name="name"
            type="text"
            maxLength={120}
            placeholder={form.namePlaceholder}
            className="field-input"
            value={values.name}
            disabled={submitting}
            onChange={(event) => update({ name: event.target.value })}
          />
        </div>

        <div>
          <label htmlFor="admin-dish-category" className="field-label">
            {form.categoryLabel}
          </label>
          <input
            ref={categoryRef}
            id="admin-dish-category"
            name="category"
            type="text"
            maxLength={60}
            list={categoryListId}
            placeholder={form.categoryPlaceholder}
            className="field-input"
            value={values.category}
            disabled={submitting}
            onChange={(event) => update({ category: event.target.value })}
          />
          <datalist id={categoryListId}>
            {copy.categorySuggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
          <p className="field-hint">{form.categoryHint}</p>
        </div>

        <div>
          <label htmlFor="admin-dish-description" className="field-label">
            {form.descriptionLabel}
          </label>
          <textarea
            ref={descriptionRef}
            id="admin-dish-description"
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

        <fieldset className="min-w-0 sm:col-span-2">
          <legend className="field-label">{form.allergensLabel}</legend>
          <p className="field-hint mt-0 mb-2.5">{form.allergensHint}</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ALLERGENS.map((allergen) => {
              const Icon = ALLERGEN_ICONS[allergen.code]
              const checked = values.allergens.includes(allergen.code)

              return (
                <label
                  key={allergen.code}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-field border px-3 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60',
                    checked
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-surface text-ink-soft hover:border-accent/60',
                    submitting && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-accent"
                    checked={checked}
                    disabled={submitting}
                    onChange={() => toggleAllergen(allergen.code)}
                  />
                  <Icon
                    className={cn(
                      'size-4 shrink-0',
                      checked ? 'text-accent-strong' : 'text-ink-faint',
                    )}
                    strokeWidth={1.7}
                    aria-hidden
                  />
                  <span className="min-w-0">{allergen.label}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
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
