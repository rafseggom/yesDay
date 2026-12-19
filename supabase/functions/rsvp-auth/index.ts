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
 *   { "action": "update", "rsvp": { fullName, attending, companions, menuType,
 *     allergies, busOutbound, busReturn, email } } -> 200 { guest }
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

const MENU_TYPES = new Set(['adult', 'child', 'vegan', 'gluten_free'])
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

interface GuestRow {
  id: string
  full_name: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menu_type: string | null
  allergies: string | null
  bus_outbound: boolean
  bus_return: boolean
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
  menuType: string | null
  allergies: string | null
  busOutbound: boolean
  busReturn: boolean
  updatedAt: string
}

interface UpdateInput {
  fullName: string
  email: string | null
  attending: boolean
  companions: number
  menuType: string | null
  allergies: string | null
  busOutbound: boolean
  busReturn: boolean
}

function toPublicGuest(guest: GuestRow): PublicGuest {
  return {
    id: guest.id,
    fullName: guest.full_name,
    phone: guest.phone,
    email: guest.email,
    attending: guest.attending,
    companions: guest.companions,
    menuType: guest.menu_type,
    allergies: guest.allergies,
    busOutbound: guest.bus_outbound,
    busReturn: guest.bus_return,
    updatedAt: guest.updated_at,
  }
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
      menuType: null,
      allergies: null,
      busOutbound: false,
      busReturn: false,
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

  if (typeof value.menuType !== 'string' || !MENU_TYPES.has(value.menuType)) return null

  let allergies: string | null = null
  if (value.allergies !== undefined && value.allergies !== null) {
    if (typeof value.allergies !== 'string') return null
    const trimmed = value.allergies.trim()
    if (trimmed.length > 500) return null
    allergies = trimmed.length > 0 ? trimmed : null
  }

  if (typeof value.busOutbound !== 'boolean' || typeof value.busReturn !== 'boolean') return null

  return {
    fullName,
    email,
    attending: true,
    companions,
    menuType: value.menuType,
    allergies,
    busOutbound: value.busOutbound,
    busReturn: value.busReturn,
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

async function handleUpdate(guest: GuestRow, input: UpdateInput): Promise<Response> {
  const { data, error } = await admin!
    .from('guests')
    .update({
      full_name: input.fullName,
      email: input.email,
      attending: input.attending,
      companions: input.companions,
      menu_type: input.menuType,
      allergies: input.allergies,
      bus_outbound: input.busOutbound,
      bus_return: input.busReturn,
    })
    .eq('id', guest.id)
    .select('*')
    .single()

  if (error || !data) {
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
