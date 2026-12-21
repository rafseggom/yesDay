import {
  CheckCircle2,
  Eye,
  ImageUp,
  LoaderCircle,
  Palette,
  RotateCcw,
  Save,
  Trash2,
  TriangleAlert,
  Type,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type {
  DisplayFontId,
  PaletteColorKey,
  SansFontId,
} from '@/config/weddingConfig'
import {
  MAX_HERO_ZOOM,
  MIN_HERO_ZOOM,
  PALETTE_CSS_VARS,
  PALETTE_KEYS,
  appearanceCssVars,
  appearanceToJson,
  fontFamilyForDisplay,
  fontFamilyForSans,
  heroImageCss,
  heroImageUrlFor,
  isScriptDisplayFont,
  normalizeAppearance,
} from '@/lib/appearance'
import type { AppearanceSettings } from '@/lib/appearance'
import { cn } from '@/lib/cn'
import type { WeddingConfigRowDb } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

const copy = weddingConfig.admin.appearance
const appearanceConfig = weddingConfig.appearance

interface AppearanceTabProps {
  config: WeddingConfigRowDb
  onUpdated: (config: WeddingConfigRowDb) => void
}

interface Banner {
  kind: 'success' | 'error'
  text: string
}

const PRESET_SWATCHES: PaletteColorKey[] = ['bg', 'accent', 'gold', 'ink']

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10))
}

function previewStyleFor(appearance: AppearanceSettings): CSSProperties {
  return appearanceCssVars(appearance) as CSSProperties
}

function AppearancePreview({ draft }: { draft: AppearanceSettings }) {
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="admin-appearance-preview-title">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <Eye className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <h3
            id="admin-appearance-preview-title"
            className="font-display text-2xl font-medium leading-tight text-ink"
          >
            {copy.previewTitle}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{copy.previewDescription}</p>
        </div>
      </div>

      <div
        style={previewStyleFor(draft)}
        data-display-font={isScriptDisplayFont(draft.fonts.display) ? 'script' : undefined}
        className="mt-5 overflow-hidden rounded-card border border-line bg-bg p-4 text-ink sm:p-6"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_10rem] lg:items-center">
          <div>
            <p className="eyebrow">{copy.previewEyebrow}</p>
            <p className="mt-2.5 font-display text-3xl font-medium leading-[1.05] tracking-[-0.01em] text-ink sm:text-4xl">
              {copy.previewHeadline}
            </p>
            <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-ink-soft">
              {copy.previewLead}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="btn btn-primary min-h-9 px-4 py-2 text-xs">
                {copy.previewCta}
              </span>
              <span className="btn btn-secondary min-h-9 px-4 py-2 text-xs">
                {copy.previewSecondaryCta}
              </span>
            </div>
          </div>

          <div className="mx-auto w-32 shrink-0 lg:w-full">
            <div className="rounded-t-full rounded-b-card border border-line bg-surface-muted p-1.5 shadow-card">
              <div className="overflow-hidden rounded-t-full rounded-b-[1rem]">
                <img
                  src={heroImageUrlFor(draft)}
                  alt=""
                  draggable={false}
                  style={heroImageCss(draft)}
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-field border border-line bg-surface p-4">
            <p className="font-display text-xl font-medium leading-tight text-ink">
              {copy.previewCardTitle}
            </p>
            <p className="mt-1.5 font-sans text-xs leading-relaxed text-ink-soft">
              {copy.previewCardBody}
            </p>
            <span className="mt-3 inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 font-sans text-[0.68rem] font-medium text-accent-strong">
              {copy.previewPaletteLabel}
            </span>
          </div>

          <div className="rounded-field border border-line bg-gold-soft/60 p-4">
            <p className="font-sans text-[0.68rem] font-medium uppercase tracking-[0.16em] text-gold">
              {copy.previewPaletteLabel}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PALETTE_KEYS.map((key) => (
                <span
                  key={key}
                  title={copy.colorLabels[key]}
                  className="size-6 rounded-full border border-line shadow-soft"
                  style={{ backgroundColor: `var(${PALETTE_CSS_VARS[key]})` }}
                />
              ))}
            </div>
            <p className="mt-3 font-display text-2xl leading-none text-ink">
              Aa <span className="font-normal italic text-gold">Bb</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function AppearanceTab({ config, onUpdated }: AppearanceTabProps) {
  const [draft, setDraft] = useState<AppearanceSettings>(() =>
    normalizeAppearance(config.appearance),
  )
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    posX: number
    posY: number
    width: number
    height: number
  } | null>(null)

  const busy = saving || uploading
  const previewImage = useMemo(() => heroImageUrlFor(draft), [draft])

  function clearStatus() {
    if (banner) setBanner(null)
  }

  function setColor(key: PaletteColorKey, value: string) {
    setDraft((previous) => ({
      ...previous,
      palette: { ...previous.palette, [key]: value },
    }))
    clearStatus()
  }

  function applyPreset(palette: AppearanceSettings['palette']) {
    setDraft((previous) => ({ ...previous, palette: { ...palette } }))
    clearStatus()
  }

  function resetAll() {
    setDraft(normalizeAppearance(null))
    setUploadError(null)
    clearStatus()
  }

  function resetHeroAdjust() {
    setDraft((previous) => ({
      ...previous,
      heroImagePosition: { x: 50, y: 50 },
      heroImageZoom: 1,
    }))
    clearStatus()
  }

  function moveHeroPosition(x: number, y: number) {
    setDraft((previous) => ({
      ...previous,
      heroImagePosition: { x: clampPercent(x), y: clampPercent(y) },
    }))
    clearStatus()
  }

  function handlePhotoPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (busy) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      posX: draft.heroImagePosition.x,
      posY: draft.heroImagePosition.y,
      width: rect.width,
      height: rect.height,
    }
  }

  function handlePhotoPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const deltaX = ((event.clientX - drag.startX) / drag.width) * 100
    const deltaY = ((event.clientY - drag.startY) / drag.height) * 100
    moveHeroPosition(drag.posX - deltaX, drag.posY - deltaY)
  }

  function handlePhotoPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handlePhotoKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (busy) return
    const step = event.shiftKey ? 1 : 4
    const { x, y } = draft.heroImagePosition
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveHeroPosition(x - step, y)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveHeroPosition(x + step, y)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveHeroPosition(x, y - step)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveHeroPosition(x, y + step)
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadError(null)
    clearStatus()

    if (!file.type.startsWith('image/')) {
      setUploadError(copy.heroUploadInvalidType)
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setUploadError(copy.heroUploadTooBig)
      return
    }
    if (!supabase) {
      setUploadError(copy.heroUploadError)
      return
    }

    setUploading(true)
    try {
      const { default: imageCompression } = await import('browser-image-compression')
      const fileType =
        file.type === 'image/png'
          ? 'image/png'
          : file.type === 'image/webp'
            ? 'image/webp'
            : 'image/jpeg'
      const compressed = await imageCompression(file, {
        maxSizeMB: 1.5,
        maxWidthOrHeight: 2000,
        useWebWorker: true,
        fileType,
        initialQuality: 0.86,
      })
      const extension = fileType === 'image/png' ? 'png' : fileType === 'image/webp' ? 'webp' : 'jpg'
      const path = `hero/${crypto.randomUUID()}.${extension}`
      const { error } = await supabase.storage
        .from('site-assets')
        .upload(path, compressed, { contentType: fileType, upsert: false })
      if (error) throw error

      const { data } = supabase.storage.from('site-assets').getPublicUrl(path)
      if (!data.publicUrl) throw new Error('missing_public_url')

      setDraft((previous) => ({
        ...previous,
        heroImageUrl: data.publicUrl,
        heroImagePosition: { x: 50, y: 50 },
        heroImageZoom: 1,
      }))
    } catch {
      setUploadError(copy.heroUploadError)
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    if (!supabase || busy) return
    setSaving(true)
    setBanner(null)

    try {
      const { data, error } = await supabase
        .from('wedding_config')
        .update({ appearance: appearanceToJson(draft) })
        .eq('id', 1)
        .select('*')
        .single()

      if (error || !data) throw error ?? new Error('missing_config')
      const updated = data as WeddingConfigRowDb
      onUpdated(updated)
      setDraft(normalizeAppearance(updated.appearance))
      setBanner({ kind: 'success', text: copy.savedMessage })
    } catch {
      setBanner({ kind: 'error', text: copy.errorMessage })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {copy.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost min-h-11"
            onClick={resetAll}
            disabled={busy}
          >
            <RotateCcw className="size-4" aria-hidden />
            {copy.resetLabel}
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-11"
            onClick={() => void handleSave()}
            disabled={busy}
          >
            {saving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            {saving ? copy.savingLabel : copy.saveLabel}
          </button>
        </div>
      </div>

      {banner ? (
        <div
          role={banner.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
            banner.kind === 'success'
              ? 'border-success/25 bg-success-soft text-ink'
              : 'border-danger/25 bg-danger-soft text-danger',
          )}
        >
          {banner.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>{banner.text}</p>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-ink-faint">{copy.resetHint}</p>

      <AppearancePreview draft={draft} />

      <section className="card p-5 sm:p-6" aria-labelledby="admin-appearance-palette-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Palette className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3
              id="admin-appearance-palette-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.paletteTitle}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {copy.paletteDescription}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="field-label text-xs">{copy.presetsLabel}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {appearanceConfig.palettePresets.map((preset) => {
              const active = PALETTE_KEYS.every(
                (key) => draft.palette[key] === preset.palette[key],
              )
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset.palette)}
                  disabled={busy}
                  className={cn(
                    'flex items-center gap-3 rounded-field border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                    active
                      ? 'border-accent bg-accent-soft shadow-soft'
                      : 'border-line bg-bg/60 hover:border-accent/60',
                  )}
                >
                  <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                    {PRESET_SWATCHES.map((key) => (
                      <span
                        key={key}
                        className="size-5 rounded-full border border-surface"
                        style={{ backgroundColor: preset.palette[key] }}
                      />
                    ))}
                  </span>
                  <span className="text-sm font-medium text-ink">{preset.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <h4 className="font-display text-xl font-medium leading-tight text-ink">
            {copy.colorsTitle}
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            {copy.colorsDescription}
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {PALETTE_KEYS.map((key) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 rounded-field border border-line bg-bg/60 px-3 py-2.5"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">
                    {copy.colorLabels[key]}
                  </span>
                  <span className="block font-mono text-[0.68rem] uppercase text-ink-soft">
                    {draft.palette[key]}
                  </span>
                </span>
                <input
                  type="color"
                  value={draft.palette[key]}
                  disabled={busy}
                  aria-label={copy.colorLabels[key]}
                  onChange={(event) => setColor(key, event.target.value)}
                  className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent p-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="admin-appearance-fonts-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Type className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3
              id="admin-appearance-fonts-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.fontsTitle}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {copy.fontsDescription}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-appearance-display-font" className="field-label">
              {copy.displayFontLabel}
            </label>
            <select
              id="admin-appearance-display-font"
              className="field-input"
              value={draft.fonts.display}
              disabled={busy}
              onChange={(event) => {
                setDraft((previous) => ({
                  ...previous,
                  fonts: { ...previous.fonts, display: event.target.value as DisplayFontId },
                }))
                clearStatus()
              }}
            >
              {appearanceConfig.displayFonts.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-appearance-sans-font" className="field-label">
              {copy.sansFontLabel}
            </label>
            <select
              id="admin-appearance-sans-font"
              className="field-input"
              value={draft.fonts.sans}
              disabled={busy}
              onChange={(event) => {
                setDraft((previous) => ({
                  ...previous,
                  fonts: { ...previous.fonts, sans: event.target.value as SansFontId },
                }))
                clearStatus()
              }}
            >
              {appearanceConfig.sansFonts.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 rounded-field border border-line bg-bg/60 px-4 py-4">
          <p
            className="text-2xl font-medium leading-tight text-ink"
            style={{ fontFamily: fontFamilyForDisplay(draft.fonts.display) }}
          >
            {copy.fontSampleLabel}
          </p>
          <p
            className="mt-1.5 text-sm leading-relaxed text-ink-soft"
            style={{ fontFamily: fontFamilyForSans(draft.fonts.sans) }}
          >
            {copy.fontSampleLabel}
          </p>
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="admin-appearance-hero-title">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <ImageUp className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3
              id="admin-appearance-hero-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.heroTitle}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {copy.heroDescription}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start">
          <div>
            <p className="text-xs leading-relaxed text-ink-soft">{copy.heroHint}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => void handleFileChange(event)}
            />
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                className="btn btn-primary min-h-11"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
              >
                {uploading ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <ImageUp className="size-4" aria-hidden />
                )}
                {uploading ? copy.heroUploadingLabel : copy.heroUploadLabel}
              </button>
              {draft.heroImageUrl ? (
                <button
                  type="button"
                  className="btn btn-ghost min-h-11"
                  onClick={() => {
                    setDraft((previous) => ({
                      ...previous,
                      heroImageUrl: null,
                      heroImagePosition: { x: 50, y: 50 },
                      heroImageZoom: 1,
                    }))
                    clearStatus()
                  }}
                  disabled={busy}
                >
                  <Trash2 className="size-4" aria-hidden />
                  {copy.heroRemoveLabel}
                </button>
              ) : null}
            </div>
            {uploadError ? (
              <p
                role="alert"
                className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
              >
                {uploadError}
              </p>
            ) : null}

            <div className="mt-6 border-t border-line pt-5">
              <h4 className="font-display text-xl font-medium leading-tight text-ink">
                {copy.heroAdjustTitle}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                {copy.heroAdjustHint}
              </p>

              <div className="mt-4">
                <label
                  htmlFor="admin-appearance-hero-zoom"
                  className="field-label text-xs"
                >
                  {copy.heroZoomLabel}: {draft.heroImageZoom.toFixed(2)}x
                </label>
                <input
                  id="admin-appearance-hero-zoom"
                  type="range"
                  min={MIN_HERO_ZOOM}
                  max={MAX_HERO_ZOOM}
                  step={0.05}
                  value={draft.heroImageZoom}
                  disabled={busy}
                  onChange={(event) => {
                    setDraft((previous) => ({
                      ...previous,
                      heroImageZoom: Number(event.target.value),
                    }))
                    clearStatus()
                  }}
                  className="w-full accent-accent disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <button
                type="button"
                className="btn btn-ghost mt-2 min-h-10 px-3 py-2 text-xs"
                onClick={resetHeroAdjust}
                disabled={busy}
              >
                <RotateCcw className="size-3.5" aria-hidden />
                {copy.heroResetAdjustLabel}
              </button>
            </div>
          </div>

          <div className="mx-auto w-44 shrink-0 sm:w-52 lg:w-full">
            <div className="rounded-t-full rounded-b-card border border-line bg-surface-muted p-1.5 shadow-soft">
              <div
                role="group"
                tabIndex={0}
                aria-label={copy.heroAdjustHint}
                onPointerDown={handlePhotoPointerDown}
                onPointerMove={handlePhotoPointerMove}
                onPointerUp={handlePhotoPointerEnd}
                onPointerCancel={handlePhotoPointerEnd}
                onKeyDown={handlePhotoKeyDown}
                className="touch-none cursor-grab select-none overflow-hidden rounded-t-full rounded-b-[1.3rem] active:cursor-grabbing"
              >
                <img
                  src={previewImage}
                  alt={weddingConfig.hero.imageAlt}
                  draggable={false}
                  style={heroImageCss(draft)}
                  className="pointer-events-none aspect-[4/5] w-full object-cover"
                />
              </div>
            </div>
            <p className="mt-2 text-center text-[0.68rem] font-medium uppercase tracking-[0.14em] text-ink-soft">
              {draft.heroImageUrl ? copy.heroCurrentLabel : copy.heroDefaultLabel}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
