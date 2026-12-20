import type { MenuId } from '@/config/weddingConfig'
import type { MenuTypeDb } from '@/lib/database.types'
import { getFunctionUrl, isSupabaseConfigured, supabaseAnonKey } from '@/lib/env'

export type RsvpErrorCode =
  | 'invalid_credentials'
  | 'invalid_format'
  | 'locked'
  | 'session_expired'
  | 'invalid_payload'
  | 'server_error'
  | 'network'
  | 'not_configured'

export class RsvpApiError extends Error {
  readonly code: RsvpErrorCode
  readonly status: number

  constructor(code: RsvpErrorCode, status = 0) {
    super(code)
    this.name = 'RsvpApiError'
    this.code = code
    this.status = status
  }
}

export interface RsvpGuest {
  id: string
  fullName: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menuType: MenuId | null
  allergies: string | null
  busOutbound: boolean
  busReturn: boolean
  updatedAt: string
}

export interface RsvpSession {
  token: string
  expiresAt: string
}

export interface RsvpLoginResult extends RsvpSession {
  guest: RsvpGuest
}

export interface RsvpUpdateInput {
  fullName: string
  email: string
  attending: boolean
  companions: number
  menuType: MenuId | null
  allergies: string
  busOutbound: boolean
  busReturn: boolean
}

const MENU_TO_DB: Record<MenuId, MenuTypeDb> = {
  adult: 'adult',
  child: 'child',
  vegan: 'vegan',
  glutenFree: 'gluten_free',
}

const MENU_FROM_DB: Record<MenuTypeDb, MenuId> = {
  adult: 'adult',
  child: 'child',
  vegan: 'vegan',
  gluten_free: 'glutenFree',
}

/** Traduce el menu de la web (camelCase) al valor almacenado en PostgreSQL. */
export function menuTypeToDb(menu: MenuId): MenuTypeDb {
  return MENU_TO_DB[menu]
}

/** Traduce el valor de guests.menu_type a MenuId; null si no es valido. */
export function menuIdFromDb(value: string | null | undefined): MenuId | null {
  if (!value || !(value in MENU_FROM_DB)) return null
  return MENU_FROM_DB[value as MenuTypeDb]
}

const KNOWN_ERROR_CODES: RsvpErrorCode[] = [
  'invalid_credentials',
  'invalid_format',
  'locked',
  'session_expired',
  'invalid_payload',
  'server_error',
]

interface ServerGuest {
  id: string
  fullName: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menuType: string | null
  allergies: string | null
  busOutbound: boolean
  busReturn: boolean
  updatedAt: string
}

function parseGuest(raw: ServerGuest): RsvpGuest {
  const menuType = menuIdFromDb(raw.menuType)

  return {
    id: raw.id,
    fullName: raw.fullName,
    phone: raw.phone,
    email: raw.email,
    attending: raw.attending,
    companions: raw.companions,
    menuType,
    allergies: raw.allergies,
    busOutbound: Boolean(raw.busOutbound),
    busReturn: Boolean(raw.busReturn),
    updatedAt: raw.updatedAt,
  }
}

async function callRsvp(
  body: Record<string, unknown>,
  token?: string,
): Promise<Record<string, unknown>> {
  const url = getFunctionUrl('rsvp-auth')
  if (!url || !isSupabaseConfigured) throw new RsvpApiError('not_configured')

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      // La clave publica viaja solo en `apikey`: las claves nuevas
      // (sb_publishable_...) no son JWT y Supabase rechaza Authorization.
      headers: {
        apikey: supabaseAnonKey,
        'Content-Type': 'application/json',
        ...(token ? { 'x-rsvp-token': token } : {}),
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new RsvpApiError('network')
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    // Respuesta sin JSON (por ejemplo un 502 de la pasarela).
  }

  if (!response.ok) {
    const rawCode = typeof payload.error === 'string' ? payload.error : ''
    const code = (KNOWN_ERROR_CODES as string[]).includes(rawCode)
      ? (rawCode as RsvpErrorCode)
      : response.status >= 500
        ? 'server_error'
        : 'invalid_payload'
    throw new RsvpApiError(code, response.status)
  }

  return payload
}

export async function rsvpLogin(phone: string, pin: string): Promise<RsvpLoginResult> {
  const payload = await callRsvp({ action: 'login', phone, pin })
  const guest = payload.guest as ServerGuest | undefined

  if (
    typeof payload.token !== 'string' ||
    typeof payload.expiresAt !== 'string' ||
    !guest ||
    typeof guest.id !== 'string'
  ) {
    throw new RsvpApiError('server_error')
  }

  return { token: payload.token, expiresAt: payload.expiresAt, guest: parseGuest(guest) }
}

export async function rsvpGet(token: string): Promise<{ guest: RsvpGuest }> {
  const payload = await callRsvp({ action: 'get' }, token)
  const guest = payload.guest as ServerGuest | undefined
  if (!guest || typeof guest.id !== 'string') throw new RsvpApiError('server_error')
  return { guest: parseGuest(guest) }
}

export async function rsvpUpdate(token: string, input: RsvpUpdateInput): Promise<{ guest: RsvpGuest }> {
  const payload = await callRsvp(
    {
      action: 'update',
      rsvp: {
        fullName: input.fullName,
        email: input.email.trim() || null,
        attending: input.attending,
        companions: input.companions,
        menuType: input.menuType ? menuTypeToDb(input.menuType) : null,
        allergies: input.allergies.trim() || null,
        busOutbound: input.busOutbound,
        busReturn: input.busReturn,
      },
    },
    token,
  )

  const guest = payload.guest as ServerGuest | undefined
  if (!guest || typeof guest.id !== 'string') throw new RsvpApiError('server_error')
  return { guest: parseGuest(guest) }
}

const SESSION_KEY = 'brindis:rsvp-session:v1'

export function loadRsvpSession(): RsvpSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<RsvpSession>
    if (typeof parsed.token !== 'string' || typeof parsed.expiresAt !== 'string') {
      window.localStorage.removeItem(SESSION_KEY)
      return null
    }
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(SESSION_KEY)
      return null
    }
    return { token: parsed.token, expiresAt: parsed.expiresAt }
  } catch {
    return null
  }
}

export function saveRsvpSession(session: RsvpSession): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Sin almacenamiento disponible: la sesion dura lo que esta pestana.
  }
}

export function clearRsvpSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // Nada que limpiar.
  }
}

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function isValidPhoneInput(value: string): boolean {
  const digits = normalizePhoneDigits(value)
  return digits.length >= 9 && digits.length <= 15
}

export function isValidPinInput(value: string): boolean {
  return /^\d{4}$/.test(value)
}
