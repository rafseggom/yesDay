import { weddingConfig } from '@/config/weddingConfig'
import type { TableRowDb } from '@/lib/database.types'

const { admin } = weddingConfig

export type TableShapeValue = 'round' | 'rectangular'

export interface TableFormValues {
  name: string
  shape: TableShapeValue
  capacity: number
}

export const EMPTY_TABLE_FORM: TableFormValues = {
  name: '',
  shape: 'round',
  capacity: 8,
}

export function tableToFormValues(table: TableRowDb): TableFormValues {
  return { name: table.name, shape: table.shape, capacity: table.capacity }
}

export type TableFormError = 'name' | 'capacity'

export function validateTableForm(values: TableFormValues): TableFormError | null {
  const name = values.name.trim()
  if (name.length < 1 || name.length > 60) return 'name'
  if (!Number.isInteger(values.capacity) || values.capacity < 1 || values.capacity > 40) {
    return 'capacity'
  }
  return null
}

export function toTableDbPayload(values: TableFormValues): {
  name: string
  shape: TableShapeValue
  capacity: number
} {
  return {
    name: values.name.trim(),
    shape: values.shape,
    capacity: Math.trunc(values.capacity),
  }
}

export function tableShapeLabel(shape: string): string {
  return shape === 'rectangular'
    ? admin.tableManager.shapeRectangular
    : admin.tableManager.shapeRound
}

/** Plazas ocupadas por una lista de invitados (invitado + acompanantes). */
export function seatsUsedByGuests(
  guests: Array<{ companions: number }>,
): number {
  return guests.reduce((total, guest) => total + 1 + guest.companions, 0)
}
