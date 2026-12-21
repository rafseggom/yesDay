import type { AllergenCode, AllergenOption } from '@/config/weddingConfig'
import { ALLERGEN_ICONS } from '@/lib/allergens'
import { cn } from '@/lib/cn'

interface AllergenCheckboxesProps {
  options: AllergenOption[]
  selected: AllergenCode[]
  onToggle: (code: AllergenCode) => void
  disabled?: boolean
}

/** Rejilla de checkboxes de alérgenos con su icono y nombre. */
export function AllergenCheckboxes({
  options,
  selected,
  onToggle,
  disabled = false,
}: AllergenCheckboxesProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {options.map((allergen) => {
        const Icon = ALLERGEN_ICONS[allergen.code]
        const checked = selected.includes(allergen.code)

        return (
          <label
            key={allergen.code}
            className={cn(
              'flex cursor-pointer items-center gap-2.5 rounded-field border px-3 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60',
              checked
                ? 'border-accent bg-accent-soft text-ink'
                : 'border-line bg-surface text-ink-soft hover:border-accent/60',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-accent"
              checked={checked}
              disabled={disabled}
              onChange={() => onToggle(allergen.code)}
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
  )
}
