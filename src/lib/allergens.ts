import {
  Bean,
  Egg,
  Fish,
  FlaskConical,
  Flower,
  Flower2,
  Milk,
  Nut,
  Salad,
  Shell,
  Shrimp,
  Sprout,
  Wheat,
  Wine,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import type { AllergenCode, AllergenOption } from '@/config/weddingConfig'

/** Catálogo visible de alérgenos (los textos viven en weddingConfig.menu). */
export const ALLERGENS: AllergenOption[] = weddingConfig.menu.allergens

/** Un icono de lucide por cada código de alérgeno (el Record obliga a cubrirlos todos). */
export const ALLERGEN_ICONS: Record<AllergenCode, LucideIcon> = {
  gluten: Wheat,
  crustaceans: Shrimp,
  egg: Egg,
  fish: Fish,
  peanuts: Bean,
  soy: Sprout,
  milk: Milk,
  nuts: Nut,
  celery: Salad,
  mustard: FlaskConical,
  sesame: Flower2,
  sulphites: Wine,
  lupin: Flower,
  molluscs: Shell,
}

const ALLERGEN_BY_CODE = new Map(ALLERGENS.map((allergen) => [allergen.code, allergen]))

export const ALLERGEN_CODES: AllergenCode[] = ALLERGENS.map((allergen) => allergen.code)

export function getAllergen(code: AllergenCode): AllergenOption {
  return ALLERGEN_BY_CODE.get(code) ?? { code, label: code, warning: code }
}

export function isAllergenCode(value: unknown): value is AllergenCode {
  return typeof value === 'string' && ALLERGEN_BY_CODE.has(value as AllergenCode)
}

/** Normaliza una lista de alérgenos venida de PostgreSQL: quita inválidos, nulos y duplicados. */
export function normalizeAllergens(value: unknown): AllergenCode[] {
  if (!Array.isArray(value)) return []
  const selected = new Set<AllergenCode>()
  for (const item of value) {
    if (isAllergenCode(item)) selected.add(item)
  }
  return ALLERGEN_CODES.filter((code) => selected.has(code))
}
