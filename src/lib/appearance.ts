import { weddingConfig } from '@/config/weddingConfig'
import type {
  DisplayFontId,
  PaletteColorKey,
  SansFontId,
  ThemePalette,
} from '@/config/weddingConfig'
import type { Json } from '@/lib/database.types'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/env'

export type HeroImagePosition = {
  x: number
  y: number
}

export interface AppearanceSettings {
  palette: ThemePalette
  fonts: {
    display: DisplayFontId
    sans: SansFontId
  }
  heroImageUrl: string | null
  heroImagePosition: HeroImagePosition
  heroImageZoom: number
}

export const PALETTE_KEYS: PaletteColorKey[] = [
  'bg',
  'surface',
  'surfaceMuted',
  'accent',
  'accentStrong',
  'accentSoft',
  'gold',
  'goldSoft',
  'ink',
  'inkSoft',
  'inkFaint',
  'line',
  'lineStrong',
]

const { appearance: appearanceConfig } = weddingConfig
const DEFAULT_PALETTE: ThemePalette = appearanceConfig.defaultPalette
const DISPLAY_FONT_IDS = new Set<string>(
  appearanceConfig.displayFonts.map((font) => font.id),
)
const SANS_FONT_IDS = new Set<string>(appearanceConfig.sansFonts.map((font) => font.id))

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  palette: { ...DEFAULT_PALETTE },
  fonts: { display: 'cormorant', sans: 'jost' },
  heroImageUrl: null,
  heroImagePosition: { x: 50, y: 50 },
  heroImageZoom: 1,
}

export const MIN_HERO_ZOOM = 1
export const MAX_HERO_ZOOM = 3

export const PALETTE_CSS_VARS: Record<PaletteColorKey, string> = {
  bg: '--color-bg',
  surface: '--color-surface',
  surfaceMuted: '--color-surface-muted',
  accent: '--color-accent',
  accentStrong: '--color-accent-strong',
  accentSoft: '--color-accent-soft',
  gold: '--color-gold',
  goldSoft: '--color-gold-soft',
  ink: '--color-ink',
  inkSoft: '--color-ink-soft',
  inkFaint: '--color-ink-faint',
  line: '--color-line',
  lineStrong: '--color-line-strong',
}

const APPEARANCE_CSS_KEYS = [
  ...Object.values(PALETTE_CSS_VARS),
  '--color-on-accent',
  '--font-display',
  '--font-sans',
]

const HEX_PATTERN = /^#[0-9a-f]{6}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function parseUnknown(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

function normalizeHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_PATTERN.test(value) ? value.toLowerCase() : fallback
}

export function normalizePalette(raw: unknown): ThemePalette {
  const source = isRecord(raw) ? raw : {}
  const palette = { ...DEFAULT_PALETTE }
  for (const key of PALETTE_KEYS) {
    palette[key] = normalizeHex(source[key], DEFAULT_PALETTE[key])
  }
  return palette
}

function normalizeDisplayFont(value: unknown): DisplayFontId {
  return typeof value === 'string' && DISPLAY_FONT_IDS.has(value)
    ? (value as DisplayFontId)
    : DEFAULT_APPEARANCE.fonts.display
}

function normalizeSansFont(value: unknown): SansFontId {
  return typeof value === 'string' && SANS_FONT_IDS.has(value)
    ? (value as SansFontId)
    : DEFAULT_APPEARANCE.fonts.sans
}

function normalizeHeroImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > 2048) return null
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) return null
  return trimmed
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeHeroImagePosition(raw: unknown): HeroImagePosition {
  const source = isRecord(raw) ? raw : {}
  const x = typeof source.x === 'number' && Number.isFinite(source.x) ? source.x : 50
  const y = typeof source.y === 'number' && Number.isFinite(source.y) ? source.y : 50
  return {
    x: Math.round(clamp(x, 0, 100) * 10) / 10,
    y: Math.round(clamp(y, 0, 100) * 10) / 10,
  }
}

function normalizeHeroImageZoom(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1
  return Math.round(clamp(raw, MIN_HERO_ZOOM, MAX_HERO_ZOOM) * 100) / 100
}

/** Normaliza el JSON guardado en wedding_config.appearance con valores seguros. */
export function normalizeAppearance(raw: unknown): AppearanceSettings {
  const parsed = parseUnknown(raw)
  const source = isRecord(parsed) ? parsed : {}
  const fonts = isRecord(source.fonts) ? source.fonts : {}

  return {
    palette: normalizePalette(source.palette),
    fonts: {
      display: normalizeDisplayFont(fonts.display),
      sans: normalizeSansFont(fonts.sans),
    },
    heroImageUrl: normalizeHeroImageUrl(source.heroImageUrl),
    heroImagePosition: normalizeHeroImagePosition(source.heroImagePosition),
    heroImageZoom: normalizeHeroImageZoom(source.heroImageZoom),
  }
}

export function appearanceToJson(appearance: AppearanceSettings): Json {
  const normalized = normalizeAppearance(appearance)
  return {
    palette: normalized.palette,
    fonts: normalized.fonts,
    heroImageUrl: normalized.heroImageUrl,
    heroImagePosition: normalized.heroImagePosition,
    heroImageZoom: normalized.heroImageZoom,
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

/** Texto legible sobre el color principal: claro u oscuro según el contraste. */
export function onAccentColor(accent: string): string {
  return relativeLuminance(accent) > 0.42 ? '#2b2a27' : '#fbfaf7'
}

export function fontFamilyForDisplay(id: DisplayFontId): string {
  return (
    appearanceConfig.displayFonts.find((font) => font.id === id)?.fontFamily ??
    appearanceConfig.displayFonts[0].fontFamily
  )
}

export function isScriptDisplayFont(id: DisplayFontId): boolean {
  return appearanceConfig.displayFonts.find((font) => font.id === id)?.script === true
}

export function fontFamilyForSans(id: SansFontId): string {
  return (
    appearanceConfig.sansFonts.find((font) => font.id === id)?.fontFamily ??
    appearanceConfig.sansFonts[0].fontFamily
  )
}

/** Variables CSS que sobrescriben los tokens de @theme en tiempo de ejecución. */
export function appearanceCssVars(appearance: AppearanceSettings): Record<string, string> {
  const vars: Record<string, string> = {
    '--color-on-accent': onAccentColor(appearance.palette.accent),
    '--font-display': fontFamilyForDisplay(appearance.fonts.display),
    '--font-sans': fontFamilyForSans(appearance.fonts.sans),
  }
  for (const key of PALETTE_KEYS) {
    vars[PALETTE_CSS_VARS[key]] = appearance.palette[key]
  }
  return vars
}

export function applyAppearanceToRoot(appearance: AppearanceSettings): void {
  const vars = appearanceCssVars(appearance)
  const root = document.documentElement
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value)
  }
  if (isScriptDisplayFont(appearance.fonts.display)) {
    root.dataset.displayFont = 'script'
  } else {
    delete root.dataset.displayFont
  }
}

export function clearAppearanceFromRoot(): void {
  const root = document.documentElement
  for (const key of APPEARANCE_CSS_KEYS) {
    root.style.removeProperty(key)
  }
  delete root.dataset.displayFont
}

export function heroImageUrlFor(appearance: AppearanceSettings): string {
  return appearance.heroImageUrl ?? weddingConfig.hero.image
}

export interface HeroImageCss {
  objectPosition: string
  transform: string
  transformOrigin: string
}

/** Estilo de encuadre (posición + zoom) para la foto de portada. */
export function heroImageCss(appearance: AppearanceSettings): HeroImageCss {
  const { x, y } = appearance.heroImagePosition
  return {
    objectPosition: `${x}% ${y}%`,
    transform: `scale(${appearance.heroImageZoom})`,
    transformOrigin: `${x}% ${y}%`,
  }
}

/**
 * Lee la apariencia pública con fetch directo (sin cargar supabase-js) para
 * que la portada no dependa del bundle del panel.
 */
export async function fetchPublicAppearance(): Promise<AppearanceSettings> {
  if (!isSupabaseConfigured) return normalizeAppearance(null)

  const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/wedding_config?select=appearance&id=eq.1`
  const response = await fetch(url, {
    headers: { apikey: supabaseAnonKey, Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('appearance_fetch_failed')

  const payload: unknown = await response.json()
  const row = Array.isArray(payload) ? (payload[0] as { appearance?: unknown } | undefined) : null
  return normalizeAppearance(row?.appearance)
}
