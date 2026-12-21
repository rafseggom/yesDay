import type { AllergenCode } from '@/config/weddingConfig'
import { ALLERGEN_CODES, normalizeAllergens } from '@/lib/allergens'
import type { DishRowDb, MenuRowDb } from '@/lib/database.types'

export interface MenuDish {
  id: string
  menuId: string
  name: string
  description: string | null
  category: string | null
  position: number
  allergens: AllergenCode[]
}

export interface MenuWithDishes {
  id: string
  name: string
  description: string | null
  position: number
  dishes: MenuDish[]
}

interface Positioned {
  position: number
}

interface Named extends Positioned {
  name: string
}

/** Ordena por posición y, a igualdad, por nombre (locale español). */
export function sortMenus<T extends Named>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
  )
}

/** Ordena los platos de un menú por posición y nombre. */
export function sortDishes<T extends Named>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
  )
}

export function toMenuDish(row: DishRowDb): MenuDish {
  return {
    id: row.id,
    menuId: row.menu_id,
    name: row.name,
    description: row.description,
    category: row.category,
    position: row.position,
    allergens: normalizeAllergens(row.allergens),
  }
}

/** Agrupa los platos dentro de cada menú para la web pública. */
export function buildMenuCards(menus: MenuRowDb[], dishes: DishRowDb[]): MenuWithDishes[] {
  const dishesByMenu = new Map<string, MenuDish[]>()

  for (const row of sortDishes(dishes)) {
    const dish = toMenuDish(row)
    const list = dishesByMenu.get(dish.menuId)
    if (list) list.push(dish)
    else dishesByMenu.set(dish.menuId, [dish])
  }

  return sortMenus(menus).map((menu) => ({
    id: menu.id,
    name: menu.name,
    description: menu.description,
    position: menu.position,
    dishes: dishesByMenu.get(menu.id) ?? [],
  }))
}

/** Alérgenos distintos presentes en los platos de un menú, en orden de catálogo. */
export function getAllergensInMenu(
  menu: Pick<MenuWithDishes, 'dishes'> | null | undefined,
): AllergenCode[] {
  const present = new Set<AllergenCode>()
  for (const dish of menu?.dishes ?? []) {
    for (const code of dish.allergens) present.add(code)
  }
  return ALLERGEN_CODES.filter((code) => present.has(code))
}

/**
 * Carga los menús públicos con sus platos (para el RSVP: permite mostrar los
 * alérgenos presentes en el menú elegido).
 */
export async function fetchMenus(): Promise<MenuWithDishes[]> {
  return fetchPublicMenus()
}

/** Carga menús y platos públicos agrupados para la sección Menú de la web. */
export async function fetchPublicMenus(): Promise<MenuWithDishes[]> {
  const { supabase } = await import('@/lib/supabase')
  if (!supabase) throw new Error('not_configured')

  const [menusResult, dishesResult] = await Promise.all([
    supabase
      .from('menus')
      .select('*')
      .order('position', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('dishes')
      .select('*')
      .order('position', { ascending: true })
      .order('name', { ascending: true }),
  ])

  if (menusResult.error) throw menusResult.error
  if (dishesResult.error) throw dishesResult.error

  return buildMenuCards(
    (menusResult.data ?? []) as MenuRowDb[],
    (dishesResult.data ?? []) as DishRowDb[],
  )
}

/** Siguiente posición libre para añadir un menú o plato al final. */
export function nextPosition(items: Positioned[]): number {
  if (items.length === 0) return 0
  return Math.max(...items.map((item) => item.position)) + 1
}

export interface ReorderResult<T> {
  ordered: T[]
  changes: Array<{ id: string; position: number }>
}

/**
 * Mueve un elemento una posición arriba (-1) o abajo (+1) y recalcula
 * posiciones consecutivas 0..n-1. Devuelve solo los cambios a persistir.
 */
export function reorderItem<T extends Named & { id: string }>(
  items: T[],
  id: string,
  direction: -1 | 1,
): ReorderResult<T> {
  const sorted = sortMenus(items)
  const index = sorted.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= sorted.length) {
    return { ordered: sorted, changes: [] }
  }

  const ordered = [...sorted]
  const [moved] = ordered.splice(index, 1)
  ordered.splice(target, 0, moved)

  const changes: Array<{ id: string; position: number }> = []
  ordered.forEach((item, position) => {
    if (item.position !== position) changes.push({ id: item.id, position })
  })

  return { ordered, changes }
}
