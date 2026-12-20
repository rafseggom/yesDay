import type { MenuId } from '@/config/weddingConfig'
import type { GuestRowDb, MenuTypeDb } from '@/lib/database.types'
import {
  isValidPhoneInput,
  menuIdFromDb,
  menuTypeToDb,
  normalizePhoneDigits,
} from '@/lib/rsvp'

export type GuestStatusFilter = 'all' | 'attending' | 'pending' | 'declined'
export type GuestMenuFilter = 'all' | 'none' | MenuId
export type GuestBusFilter = 'all' | 'outbound' | 'return'

export interface GuestFilters {
  search: string
  status: GuestStatusFilter
  menu: GuestMenuFilter
  bus: GuestBusFilter
}

export const DEFAULT_GUEST_FILTERS: GuestFilters = {
  search: '',
  status: 'all',
  menu: 'all',
  bus: 'all',
}

export function hasActiveGuestFilters(filters: GuestFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.menu !== 'all' ||
    filters.bus !== 'all'
  )
}

/** Aplica buscador (nombre, correo o telefono) y filtros de estado/menu/bus. */
export function filterGuests(guests: GuestRowDb[], filters: GuestFilters): GuestRowDb[] {
  const term = filters.search.trim().toLowerCase()
  const digits = normalizePhoneDigits(filters.search)

  return guests.filter((guest) => {
    if (filters.status === 'attending' && guest.attending !== true) return false
    if (filters.status === 'pending' && guest.attending !== null) return false
    if (filters.status === 'declined' && guest.attending !== false) return false

    if (filters.menu !== 'all') {
      if (guest.attending !== true) return false
      const menuId = menuIdFromDb(guest.menu_type)
      if (filters.menu === 'none' ? menuId !== null : menuId !== filters.menu) return false
    }

    if (filters.bus === 'outbound' && !(guest.attending === true && guest.bus_outbound)) {
      return false
    }
    if (filters.bus === 'return' && !(guest.attending === true && guest.bus_return)) {
      return false
    }

    if (term) {
      const haystack = `${guest.full_name} ${guest.email ?? ''}`.toLowerCase()
      const textMatch = haystack.includes(term)
      const phoneMatch = digits.length >= 2 && guest.phone.includes(digits)
      if (!textMatch && !phoneMatch) return false
    }

    return true
  })
}

export type GuestAttendanceInput = 'pending' | 'attending' | 'declined'

export interface GuestFormValues {
  fullName: string
  phone: string
  email: string
  attendance: GuestAttendanceInput
  companions: number
  menuType: MenuId | null
  allergies: string
  busOutbound: boolean
  busReturn: boolean
}

export const EMPTY_GUEST_FORM: GuestFormValues = {
  fullName: '',
  phone: '',
  email: '',
  attendance: 'pending',
  companions: 0,
  menuType: null,
  allergies: '',
  busOutbound: false,
  busReturn: false,
}

export function guestToFormValues(guest: GuestRowDb): GuestFormValues {
  return {
    fullName: guest.full_name,
    phone: guest.phone,
    email: guest.email ?? '',
    attendance:
      guest.attending === true ? 'attending' : guest.attending === false ? 'declined' : 'pending',
    companions: guest.companions,
    menuType: menuIdFromDb(guest.menu_type),
    allergies: guest.allergies ?? '',
    busOutbound: guest.bus_outbound,
    busReturn: guest.bus_return,
  }
}

export type GuestFormError = 'name' | 'phone' | 'email'

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function validateGuestForm(values: GuestFormValues): GuestFormError | null {
  if (values.fullName.trim().length < 2) return 'name'
  if (!isValidPhoneInput(values.phone)) return 'phone'
  const email = values.email.trim()
  if (email && (email.length > 254 || !EMAIL_PATTERN.test(email))) return 'email'
  return null
}

export interface GuestDbPayload {
  full_name: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menu_type: MenuTypeDb | null
  allergies: string | null
  bus_outbound: boolean
  bus_return: boolean
}

/** Convierte el formulario del panel en la fila que se guarda en guests. */
export function toGuestDbPayload(values: GuestFormValues): GuestDbPayload {
  const attending =
    values.attendance === 'pending' ? null : values.attendance === 'attending'
  const going = attending === true
  const email = values.email.trim().toLowerCase()
  const allergies = values.allergies.trim()

  return {
    full_name: values.fullName.trim(),
    phone: normalizePhoneDigits(values.phone),
    email: email.length > 0 ? email : null,
    attending,
    companions: going ? Math.min(10, Math.max(0, Math.trunc(values.companions))) : 0,
    menu_type: going && values.menuType ? menuTypeToDb(values.menuType) : null,
    allergies: going && allergies.length > 0 ? allergies : null,
    bus_outbound: going && values.busOutbound,
    bus_return: going && values.busReturn,
  }
}

export function guestStatusKey(guest: GuestRowDb): 'attending' | 'pending' | 'declined' {
  if (guest.attending === true) return 'attending'
  if (guest.attending === false) return 'declined'
  return 'pending'
}
