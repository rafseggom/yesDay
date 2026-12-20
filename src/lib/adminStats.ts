import { weddingConfig } from '@/config/weddingConfig'
import type { MenuId } from '@/config/weddingConfig'
import type { GuestRowDb } from '@/lib/database.types'
import { menuIdFromDb } from '@/lib/rsvp'

const { admin, rsvp } = weddingConfig

export interface GuestStats {
  total: number
  confirmed: number
  pending: number
  declined: number
  /** Personas confirmadas contando invitado + acompanantes. */
  confirmedPeople: number
  /** Reservas confirmadas por tipo de menu. */
  menuCounts: Record<MenuId, number>
  menuUnset: number
  allergiesCount: number
  /** Plazas de autobus: invitado + acompanantes de cada reserva con bus. */
  busOutboundSeats: number
  busReturnSeats: number
}

export function computeGuestStats(guests: GuestRowDb[]): GuestStats {
  const stats: GuestStats = {
    total: guests.length,
    confirmed: 0,
    pending: 0,
    declined: 0,
    confirmedPeople: 0,
    menuCounts: { adult: 0, child: 0, vegan: 0, glutenFree: 0 },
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

    const menu = menuIdFromDb(guest.menu_type)
    if (menu) stats.menuCounts[menu] += 1
    else stats.menuUnset += 1

    if (guest.allergies && guest.allergies.trim().length > 0) stats.allergiesCount += 1
    if (guest.bus_outbound) stats.busOutboundSeats += people
    if (guest.bus_return) stats.busReturnSeats += people
  }

  return stats
}

/** Etiqueta legible de un menu almacenado en PostgreSQL. */
export function getMenuLabel(menuType: string | null): string {
  const menuId = menuIdFromDb(menuType)
  if (!menuId) return admin.pdf.noMenu
  return rsvp.form.menuOptions.find((option) => option.id === menuId)?.label ?? admin.pdf.noMenu
}

export function getMenuLabelById(menuId: MenuId): string {
  return rsvp.form.menuOptions.find((option) => option.id === menuId)?.label ?? admin.pdf.noMenu
}
