import { CalendarDays, Images, MapPin, PartyPopper } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { DayBOverride, WeddingConfigRowDb } from '@/lib/database.types'
import { formatDateTime } from '@/lib/dates'
import { formatTemplate } from '@/lib/format'
import { supabase } from '@/lib/supabase'

const { admin } = weddingConfig
const copy = admin.settings
const DAY_MS = 24 * 60 * 60 * 1000

interface SettingsTabProps {
  config: WeddingConfigRowDb
  onUpdated: (config: WeddingConfigRowDb) => void
}

interface ToggleCardProps {
  icon: LucideIcon
  title: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (next: boolean) => void
}

function ToggleCard({ icon: Icon, title, description, checked, disabled, onChange }: ToggleCardProps) {
  const titleId = useId()

  return (
    <section className="card flex h-full items-start justify-between gap-4 p-5 sm:p-6">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Icon className="size-4" strokeWidth={1.7} aria-hidden />
          </span>
          <h3 id={titleId} className="font-display text-2xl font-medium leading-tight text-ink">
            {title}
          </h3>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</p>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-1.5">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={titleId}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={
            'relative inline-flex h-7 w-12 items-center rounded-full border transition-colors disabled:cursor-wait disabled:opacity-60 ' +
            (checked ? 'border-accent bg-accent' : 'border-line-strong bg-surface-muted')
          }
        >
          <span
            aria-hidden
            className={
              'inline-block size-5 rounded-full bg-surface shadow-soft transition-transform ' +
              (checked ? 'translate-x-[1.45rem]' : 'translate-x-0.5')
            }
          />
        </button>
        <span className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-soft">
          {checked ? copy.enabledLabel : copy.disabledLabel}
        </span>
      </div>
    </section>
  )
}

export function SettingsTab({ config, onUpdated }: SettingsTabProps) {
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [now] = useState(() => Date.now())

  const weddingMs = new Date(config.wedding_date).getTime()
  const autoStart = weddingMs - config.day_b_days_before * DAY_MS
  const dayBActive =
    config.day_b_override === 'on'
      ? true
      : config.day_b_override === 'off'
        ? false
        : now >= autoStart

  const dayBOptions: Array<{ value: DayBOverride; label: string; hint: string }> = [
    {
      value: 'auto',
      label: copy.dayBAuto,
      hint: formatTemplate(copy.dayBAutoHint, { dias: config.day_b_days_before }),
    },
    { value: 'on', label: copy.dayBOn, hint: copy.dayBEnabledHint },
    { value: 'off', label: copy.dayBOff, hint: copy.dayBDisabledHint },
  ]

  async function updateSettings(patch: Partial<WeddingConfigRowDb>, key: string) {
    if (!supabase || savingKey) return
    setSavingKey(key)
    setBanner(null)
    try {
      const { data, error } = await supabase
        .from('wedding_config')
        .update(patch)
        .eq('id', 1)
        .select('*')
        .single()

      if (error || !data) throw error ?? new Error('missing_config')
      onUpdated(data as WeddingConfigRowDb)
      setBanner({ kind: 'success', text: copy.savedMessage })
    } catch {
      setBanner({ kind: 'error', text: copy.errorMessage })
    } finally {
      setSavingKey(null)
    }
  }

  const busy = savingKey !== null

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
      </div>

      {banner ? (
        <p
          role={banner.kind === 'error' ? 'alert' : 'status'}
          className={
            'rounded-field border px-4 py-3 text-sm leading-relaxed ' +
            (banner.kind === 'success'
              ? 'border-success/25 bg-success-soft text-ink'
              : 'border-danger/25 bg-danger-soft text-danger')
          }
        >
          {banner.text}
        </p>
      ) : null}

      <section className="card p-5 sm:p-6" aria-labelledby="admin-dayb-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <PartyPopper className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3
              id="admin-dayb-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.dayBTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.dayBDescription}</p>
          </div>
        </div>

        <fieldset className="mt-5 min-w-0" disabled={busy}>
          <legend className="sr-only">{copy.dayBTitle}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {dayBOptions.map((option) => {
              const checked = config.day_b_override === option.value

              return (
                <label
                  key={option.value}
                  className={
                    'flex cursor-pointer items-start gap-3 rounded-field border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/60 ' +
                    (checked
                      ? 'border-accent bg-accent-soft shadow-soft'
                      : 'border-line-strong bg-surface hover:border-accent/60')
                  }
                >
                  <input
                    type="radio"
                    name="day_b_override"
                    checked={checked}
                    onChange={() => void updateSettings({ day_b_override: option.value }, 'dayB')}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={
                      'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ' +
                      (checked ? 'border-accent bg-accent' : 'border-line-strong bg-surface')
                    }
                  >
                    {checked ? <span className="size-1.5 rounded-full bg-on-accent" /> : null}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-ink">{option.label}</span>
                    <span className="text-xs leading-relaxed text-ink-soft">{option.hint}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface-muted px-3 py-1.5 text-xs text-ink-soft">
          <span
            aria-hidden
            className={
              'size-2 rounded-full ' + (dayBActive ? 'bg-success' : 'bg-ink-faint')
            }
          />
          {dayBActive ? copy.dayBStatusActive : copy.dayBStatusInactive}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ToggleCard
          icon={MapPin}
          title={copy.tableFinderTitle}
          description={copy.tableFinderDescription}
          checked={config.table_finder_enabled}
          disabled={busy}
          onChange={(next) =>
            void updateSettings({ table_finder_enabled: next }, 'tableFinder')
          }
        />
        <ToggleCard
          icon={Images}
          title={copy.galleryTitle}
          description={copy.galleryDescription}
          checked={config.gallery_enabled}
          disabled={busy}
          onChange={(next) => void updateSettings({ gallery_enabled: next }, 'gallery')}
        />
      </div>

      <section className="card p-5 sm:p-6">
        <p className="flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-ink-soft">
          <CalendarDays className="size-4 text-gold" aria-hidden />
          {copy.weddingDateLabel}
        </p>
        <p className="mt-2 font-display text-2xl font-medium leading-tight text-ink">
          {formatDateTime(config.wedding_date)}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">{copy.weddingDateHint}</p>
      </section>
    </div>
  )
}
