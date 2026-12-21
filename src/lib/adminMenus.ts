import type { AllergenCode } from '@/config/weddingConfig'
import { isAllergenCode, normalizeAllergens } from '@/lib/allergens'
import type { DishRowDb, MenuRowDb } from '@/lib/database.types'

export interface MenuFormValues {
  name: string
  description: string
}

export interface DishFormValues {
  menuId: string
  name: string
  category: string
  description: string
  allergens: AllergenCode[]
}

export const EMPTY_MENU_FORM: MenuFormValues = {
  name: '',
  description: '',
}

export function emptyDishForm(menuId = ''): DishFormValues {
  return {
    menuId,
    name: '',
    category: '',
    description: '',
    allergens: [],
  }
}

export function menuToFormValues(menu: MenuRowDb): MenuFormValues {
  return {
    name: menu.name,
    description: menu.description ?? '',
  }
}

export function dishToFormValues(dish: DishRowDb): DishFormValues {
  return {
    menuId: dish.menu_id,
    name: dish.name,
    category: dish.category ?? '',
    description: dish.description ?? '',
    allergens: normalizeAllergens(dish.allergens),
  }
}

export type MenuFormError = 'name' | 'description'

export function validateMenuForm(values: MenuFormValues): MenuFormError | null {
  const name = values.name.trim()
  if (name.length < 1) return 'name'
  if (name.length > 80) return 'name'
  if (values.description.trim().length > 400) return 'description'
  return null
}

export type DishFormError = 'menu' | 'name' | 'category' | 'description' | 'allergen'

export function validateDishForm(values: DishFormValues): DishFormError | null {
  if (values.menuId.trim().length === 0) return 'menu'
  const name = values.name.trim()
  if (name.length < 1 || name.length > 120) return 'name'
  if (values.category.trim().length > 60) return 'category'
  if (values.description.trim().length > 400) return 'description'
  if (!values.allergens.every((code) => isAllergenCode(code))) return 'allergen'
  return null
}

export interface MenuDbPayload {
  name: string
  description: string | null
}

export function toMenuDbPayload(values: MenuFormValues): MenuDbPayload {
  const description = values.description.trim()
  return {
    name: values.name.trim(),
    description: description.length > 0 ? description : null,
  }
}

export interface DishDbPayload {
  menu_id: string
  name: string
  category: string | null
  description: string | null
  allergens: AllergenCode[]
}

export function toDishDbPayload(values: DishFormValues): DishDbPayload {
  const category = values.category.trim()
  const description = values.description.trim()
  return {
    menu_id: values.menuId.trim(),
    name: values.name.trim(),
    category: category.length > 0 ? category : null,
    description: description.length > 0 ? description : null,
    allergens: normalizeAllergens(values.allergens),
  }
}
