import { weddingConfig } from '@/config/weddingConfig'
import { hasGuestAllergies } from '@/lib/adminGuests'
import type { GuestRowDb, MenuRowDb } from '@/lib/database.types'

const { admin } = weddingConfig

export interface GuestStats {
  total: number
  confirmed: number
  pending: number
  declined: number
  /** Personas confirmadas contando invitado + acompanantes. */
  confirmedPeople: number
  /** Reservas confirmadas por id de menú. */
  menuCounts: Record<string, number>
  menuUnset: number
  allergiesCount: number
  /** Plazas de autobus: invitado + acompanantes de cada reserva con bus. */
  busOutboundSeats: number
  busReturnSeats: number
}

export function computeGuestStats(guests: GuestRowDb[], menus: MenuRowDb[]): GuestStats {
  const menuCounts: Record<string, number> = {}
  for (const menu of menus) menuCounts[menu.id] = 0

  const stats: GuestStats = {
    total: guests.length,
    confirmed: 0,
    pending: 0,
    declined: 0,
    confirmedPeople: 0,
    menuCounts,
    menuUnset: 0,
    allergiesCount: 0,
    busOutboundSeats: 0,
    busReturnSeats: 0,
  }

  for (const guest of guests) {
    if (guest.attending === null) {
      stats.pending += 1
      continue
    }
    if (!guest.attending) {
      stats.declined += 1
      continue
    }

    stats.confirmed += 1
    const people = 1 + guest.companions
    stats.confirmedPeople += people

    if (guest.menu_id && guest.menu_id in menuCounts) stats.menuCounts[guest.menu_id] += 1
    else stats.menuUnset += 1

    if (hasGuestAllergies(guest)) stats.allergiesCount += 1
    if (guest.bus_outbound_id) stats.busOutboundSeats += people
    if (guest.bus_return_id) stats.busReturnSeats += people
  }

  return stats
}

/** Etiqueta legible de un menú a partir de su id (o "Sin menú" si no hay). */
export function getMenuLabel(menuId: string | null, menus: MenuRowDb[]): string {
  if (!menuId) return admin.pdf.noMenu
  return menus.find((menu) => menu.id === menuId)?.name ?? admin.pdf.noMenu
}
