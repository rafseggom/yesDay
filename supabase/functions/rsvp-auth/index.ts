/**
 * Edge Function rsvp-auth
 *
 * Autenticacion ligera de invitados con telefono + PIN de 4 digitos y
 * lectura/edicion de SU propio registro de RSVP.
 *
 * Desplegar sin verificacion JWT de Supabase:
 *   supabase functions deploy rsvp-auth --no-verify-jwt
 *
 * Secretos necesarios (supabase secrets set ...):
 *   RSVP_SESSION_SECRET   cadena aleatoria de al menos 32 caracteres
 *   RSVP_SESSION_TTL_SECONDS  opcional, por defecto 86400 (24 h)
 *
 * Acciones (POST JSON):
 *   { "action": "login", "phone": "...", "pin": "1234" }
 *     -> 200 { token, expiresAt, guest }
 *     -> 400 invalid_format | 401 invalid_credentials | 429 locked | 500 server_error
 *     La primera vez que un invitado accede, el PIN elegido queda registrado.
 *   Cabecera x-rsvp-token: <token> para las acciones autenticadas.
 *   { "action": "get" } -> 200 { guest }
 *   { "action": "update", "rsvp": { fullName, attending, companions, menuId,
 *     allergenCodes, allergies, busOutboundId, busReturnId, email } } -> 200 { guest }
 *     -> 400 invalid_payload | invalid_menu | invalid_bus
 *     -> 409 bus_full (el autobús ya no tiene plazas para invitado + acompañantes)
 *
 * La funcion usa la clave service_role: los invitados nunca acceden
 * directamente a la tabla guests (RLS solo permite a administradores).
 */
// deno-lint-ignore no-import-prefix -- specifier npm: recomendado en Supabase Edge Functions
import { createClient } from 'npm:@supabase/supabase-js@2'
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts'
import {
  createSessionToken,
  hashPin,
  isValidPhoneDigits,
  isValidPin,
  normalizePhone,
  phoneLookupCandidates,
  PIN_LOCK_MINUTES,
  PIN_MAX_ATTEMPTS,
  resolveSessionTtl,
  verifyPin,
  verifySessionToken,
} from '../_shared/rsvp.ts'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ALLERGEN_CODES = new Set([
  'gluten',
  'crustaceans',
  'egg',
  'fish',
  'peanuts',
  'soy',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
])

interface GuestRow {
  id: string
  full_name: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menu_id: string | null
  allergen_codes: string[] | null
  allergies: string | null
  bus_outbound_id: string | null
  bus_return_id: string | null
  pin_hash: string | null
  pin_failed_attempts: number
  pin_locked_until: string | null
  updated_at: string
}

interface PublicGuest {
  id: string
  fullName: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menuId: string | null
  allergenCodes: string[]
  allergies: string | null
  busOutboundId: string | null
  busReturnId: string | null
  updatedAt: string
}

interface UpdateInput {
  fullName: string
  email: string | null
  attending: boolean
  companions: number
  menuId: string | null
  allergenCodes: string[]
  allergies: string | null
  busOutboundId: string | null
  busReturnId: string | null
}

function toPublicGuest(guest: GuestRow): PublicGuest {
  return {
    id: guest.id,
    fullName: guest.full_name,
    phone: guest.phone,
    email: guest.email,
    attending: guest.attending,
    companions: guest.companions,
    menuId: guest.menu_id,
    allergenCodes: Array.isArray(guest.allergen_codes) ? guest.allergen_codes : [],
    allergies: guest.allergies,
    busOutboundId: guest.bus_outbound_id,
    busReturnId: guest.bus_return_id,
    updatedAt: guest.updated_at,
  }
}

/** Array de codigos EU-14; undefined/null = []; cualquier otro valor = invalido. */
function parseAllergenCodes(value: unknown): string[] | null {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) return null
  const codes: string[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !ALLERGEN_CODES.has(item)) return null
    if (!codes.includes(item)) codes.push(item)
  }
  return codes
}

/** null/undefined = sin autobús; UUID valido = cadena; cualquier otra cosa = invalido. */
function parseOptionalUuid(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) return undefined
  return value
}

function parseUpdateInput(raw: unknown): UpdateInput | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>

  const fullName = typeof value.fullName === 'string' ? value.fullName.trim() : ''
  if (fullName.length < 2 || fullName.length > 120) return null

  if (typeof value.attending !== 'boolean') return null
  const attending = value.attending

  let email: string | null = null
  if (value.email !== undefined && value.email !== null && value.email !== '') {
    if (typeof value.email !== 'string') return null
    const trimmed = value.email.trim().toLowerCase()
    if (trimmed.length > 254 || !EMAIL_PATTERN.test(trimmed)) return null
    email = trimmed
  }

  if (!attending) {
    return {
      fullName,
      email,
      attending: false,
      companions: 0,
      menuId: null,
      allergenCodes: [],
      allergies: null,
      busOutboundId: null,
      busReturnId: null,
    }
  }

  const companions = value.companions
  if (
    typeof companions !== 'number' ||
    !Number.isInteger(companions) ||
    companions < 0 ||
    companions > 10
  ) {
    return null
  }

  if (typeof value.menuId !== 'string' || !UUID_PATTERN.test(value.menuId)) return null
  const menuId = value.menuId

  const allergenCodes = parseAllergenCodes(value.allergenCodes)
  if (!allergenCodes) return null

  let allergies: string | null = null
  if (value.allergies !== undefined && value.allergies !== null) {
    if (typeof value.allergies !== 'string') return null
    const trimmed = value.allergies.trim()
    if (trimmed.length > 500) return null
    allergies = trimmed.length > 0 ? trimmed : null
  }

  const busOutboundId = parseOptionalUuid(value.busOutboundId)
  if (busOutboundId === undefined) return null
  const busReturnId = parseOptionalUuid(value.busReturnId)
  if (busReturnId === undefined) return null

  return {
    fullName,
    email,
    attending: true,
    companions,
    menuId,
    allergenCodes,
    allergies,
    busOutboundId,
    busReturnId,
  }
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SESSION_SECRET = Deno.env.get('RSVP_SESSION_SECRET') ?? ''
const SESSION_TTL = resolveSessionTtl(Deno.env.get('RSVP_SESSION_TTL_SECONDS'))

const admin =
  SUPABASE_URL && SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null

async function handleLogin(body: Record<string, unknown>): Promise<Response> {
  const phoneRaw = typeof body.phone === 'string' ? body.phone : ''
  const pin = body.pin

  if (!isValidPhoneDigits(normalizePhone(phoneRaw)) || !isValidPin(pin)) {
    return errorResponse('invalid_format', 400)
  }

  const candidates = phoneLookupCandidates(phoneRaw)
  const { data, error } = await admin!
    .from('guests')
    .select('*')
    .in('phone', candidates)
    .limit(1)

  if (error) {
    console.error('rsvp-auth: error buscando invitado', error.message)
    return errorResponse('server_error', 500)
  }

  const guest = (data?.[0] as GuestRow | undefined) ?? null
  if (!guest) return errorResponse('invalid_credentials', 401)

  const now = Date.now()
  if (guest.pin_locked_until && new Date(guest.pin_locked_until).getTime() > now) {
    return errorResponse('locked', 429)
  }

  let currentGuest: GuestRow = guest

  if (!guest.pin_hash) {
    // Primera vez: el invitado estrena su PIN. Se guarda solo el hash.
    const pinHash = await hashPin(pin)
    const { data: updated, error: updateError } = await admin!
      .from('guests')
      .update({
        pin_hash: pinHash,
        pin_set_at: new Date(now).toISOString(),
        pin_failed_attempts: 0,
        pin_locked_until: null,
      })
      .eq('id', guest.id)
      .select('*')
      .single()

    if (updateError || !updated) {
      console.error('rsvp-auth: error guardando PIN', updateError?.message)
      return errorResponse('server_error', 500)
    }
    currentGuest = updated as GuestRow
  } else {
    const valid = await verifyPin(pin, guest.pin_hash)

    if (!valid) {
      const attempts = (guest.pin_failed_attempts ?? 0) + 1
      const locked = attempts >= PIN_MAX_ATTEMPTS
      const update = locked
        ? {
            pin_failed_attempts: 0,
            pin_locked_until: new Date(now + PIN_LOCK_MINUTES * 60_000).toISOString(),
          }
        : { pin_failed_attempts: attempts }

      const { error: failError } = await admin!.from('guests').update(update).eq('id', guest.id)
      if (failError) console.error('rsvp-auth: error registrando intento', failError.message)

      return locked ? errorResponse('locked', 429) : errorResponse('invalid_credentials', 401)
    }

    if (guest.pin_failed_attempts !== 0 || guest.pin_locked_until) {
      await admin!
        .from('guests')
        .update({ pin_failed_attempts: 0, pin_locked_until: null })
        .eq('id', guest.id)
    }
  }

  const session = await createSessionToken(guest.id, SESSION_SECRET, now, SESSION_TTL)

  return jsonResponse({
    token: session.token,
    expiresAt: session.expiresAt,
    guest: toPublicGuest(currentGuest),
  })
}

type AuthResult = { guest: GuestRow } | { error: Response }

async function authenticate(request: Request): Promise<AuthResult> {
  const payload = await verifySessionToken(request.headers.get('x-rsvp-token'), SESSION_SECRET)
  if (!payload) return { error: errorResponse('session_expired', 401) }

  const { data, error } = await admin!
    .from('guests')
    .select('*')
    .eq('id', payload.sub)
    .maybeSingle()

  if (error) {
    console.error('rsvp-auth: error leyendo sesion', error.message)
    return { error: errorResponse('server_error', 500) }
  }
  if (!data) return { error: errorResponse('session_expired', 401) }

  return { guest: data as GuestRow }
}

async function checkSelectedBus(
  busId: string | null,
  direction: 'outbound' | 'return',
): Promise<Response | null> {
  if (!busId) return null

  const { data: bus, error: busError } = await admin!
    .from('buses')
    .select('id, direction')
    .eq('id', busId)
    .maybeSingle()

  if (busError) {
    console.error('rsvp-auth: error comprobando el autobus', busError.message)
    return errorResponse('server_error', 500)
  }
  if (!bus || bus.direction !== direction) return errorResponse('invalid_bus', 400)
  return null
}

async function handleUpdate(guest: GuestRow, input: UpdateInput): Promise<Response> {
  if (input.menuId) {
    const { data: menu, error: menuError } = await admin!
      .from('menus')
      .select('id')
      .eq('id', input.menuId)
      .maybeSingle()

    if (menuError) {
      console.error('rsvp-auth: error comprobando el menu', menuError.message)
      return errorResponse('server_error', 500)
    }
    if (!menu) return errorResponse('invalid_menu', 400)
  }

  const outboundError = await checkSelectedBus(input.busOutboundId, 'outbound')
  if (outboundError) return outboundError
  const returnError = await checkSelectedBus(input.busReturnId, 'return')
  if (returnError) return returnError

  const { data, error } = await admin!
    .from('guests')
    .update({
      full_name: input.fullName,
      email: input.email,
      attending: input.attending,
      companions: input.companions,
      menu_id: input.menuId,
      allergen_codes: input.allergenCodes,
      allergies: input.allergies,
      bus_outbound_id: input.busOutboundId,
      bus_return_id: input.busReturnId,
    })
    .eq('id', guest.id)
    .select('*')
    .single()

  if (error || !data) {
    const message = error?.message ?? ''
    if (message.includes('bus_full')) return errorResponse('bus_full', 409)
    if (message.includes('invalid_bus')) return errorResponse('invalid_bus', 400)
    console.error('rsvp-auth: error actualizando RSVP', error?.message)
    return errorResponse('server_error', 500)
  }

  return jsonResponse({ guest: toPublicGuest(data as GuestRow) })
}

Deno.serve(async (request) => {
  const preflight = handleOptions(request)
  if (preflight) return preflight

  if (request.method !== 'POST') return errorResponse('method_not_allowed', 405)

  if (!admin || SESSION_SECRET.length < 16) {
    console.error(
      'rsvp-auth: faltan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o RSVP_SESSION_SECRET (minimo 16 caracteres)',
    )
    return errorResponse('server_error', 500)
  }

  let body: Record<string, unknown>
  try {
    const parsed: unknown = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return errorResponse('invalid_payload', 400)
    }
    body = parsed as Record<string, unknown>
  } catch {
    return errorResponse('invalid_payload', 400)
  }

  const action = typeof body.action === 'string' ? body.action : 'login'

  if (action === 'login') return await handleLogin(body)

  if (action === 'get' || action === 'update') {
    const auth = await authenticate(request)
    if ('error' in auth) return auth.error

    if (action === 'get') return jsonResponse({ guest: toPublicGuest(auth.guest) })

    const input = parseUpdateInput(body.rsvp)
    if (!input) return errorResponse('invalid_payload', 400)

    return await handleUpdate(auth.guest, input)
  }

  return errorResponse('invalid_action', 400)
})
