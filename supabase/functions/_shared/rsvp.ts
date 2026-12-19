/**
 * Logica de autenticacion RSVP: normalizacion de telefono, hash/verificacion
 * del PIN (PBKDF2-SHA256) y tokens de sesion firmados con HMAC-SHA256.
 *
 * Solo usa APIs web estandar (WebCrypto, TextEncoder, btoa/atob) para poder
 * ejecutarse igual en Supabase Edge Functions (Deno) y en las pruebas locales
 * con Node (ver supabase/tests/rsvp-logic.test.mjs).
 */

export const PIN_MAX_ATTEMPTS = 5
export const PIN_LOCK_MINUTES = 15
export const SESSION_TTL_SECONDS = 24 * 60 * 60

const PBKDF2_ITERATIONS = 120_000
const PIN_PATTERN = /^\d{4}$/
const PHONE_PATTERN = /^\d{9,15}$/
const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

export interface SessionPayload {
  /** Id del invitado (uuid). */
  sub: string
  /** Emitido en (segundos Unix). */
  iat: number
  /** Caduca en (segundos Unix). */
  exp: number
}

export function normalizePhone(input: string): string {
  return input.replace(/\D/g, '')
}

export function isValidPhoneDigits(digits: string): boolean {
  return PHONE_PATTERN.test(digits)
}

/**
 * Variantes que se buscan en guests.phone para un telefono escrito por el
 * invitado: el propio numero y, si es espanol, con y sin prefijo 34. Asi
 * funciona tanto si el panel guardo "600111222" como "34600111222".
 */
export function phoneLookupCandidates(input: string): string[] {
  const digits = normalizePhone(input)
  if (!PHONE_PATTERN.test(digits)) return []

  const candidates = new Set<string>([digits])
  if (digits.length === 9) candidates.add(`34${digits}`)
  if (digits.length === 11 && digits.startsWith('34')) candidates.add(digits.slice(2))
  return [...candidates]
}

export function isValidPin(value: unknown): value is string {
  return typeof value === 'string' && PIN_PATTERN.test(value)
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4)
  return base64ToBytes(normalized + padding)
}

/** Comparacion en tiempo constante para buffers de la misma longitud. */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index += 1) {
    difference |= a[index] ^ b[index]
  }
  return difference === 0
}

/** Comparacion en tiempo constante para cadenas de texto. */
export function safeEqualText(a: string, b: string): boolean {
  return timingSafeEqual(textEncoder.encode(a), textEncoder.encode(b))
}

async function derivePin(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  return new Uint8Array(bits)
}

/**
 * Devuelve una cadena autodescriptiva:
 *   pbkdf2_sha256$<iteraciones>$<sal en base64>$<hash en base64>
 * El PIN nunca se guarda en claro.
 */
export async function hashPin(pin: string, iterations: number = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derivePin(pin, salt, iterations)
  return `pbkdf2_sha256$${iterations}$${bytesToBase64(salt)}$${bytesToBase64(hash)}`
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false

  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 1_000_000) return false

  let salt: Uint8Array<ArrayBuffer>
  let expected: Uint8Array<ArrayBuffer>
  try {
    salt = base64ToBytes(parts[2])
    expected = base64ToBytes(parts[3])
  } catch {
    return false
  }

  if (salt.length < 8 || expected.length !== 32) return false

  const actual = await derivePin(pin, salt, iterations)
  return timingSafeEqual(actual, expected)
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

export interface SignedSession {
  token: string
  expiresAt: string
}

/** Crea un token de sesion temporal: base64url(payload).base64url(HMAC). */
export async function createSessionToken(
  guestId: string,
  secret: string,
  nowMs: number = Date.now(),
  ttlSeconds: number = SESSION_TTL_SECONDS,
): Promise<SignedSession> {
  const issuedAt = Math.floor(nowMs / 1000)
  const expiresAt = issuedAt + ttlSeconds
  const payload: SessionPayload = { sub: guestId, iat: issuedAt, exp: expiresAt }
  const payloadPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)))
  const key = await hmacKey(secret)
  const signature = await crypto.subtle.sign('HMAC', key, textEncoder.encode(payloadPart))

  return {
    token: `${payloadPart}.${bytesToBase64Url(new Uint8Array(signature))}`,
    expiresAt: new Date(expiresAt * 1000).toISOString(),
  }
}

/** Devuelve el payload si la firma es valida y no ha caducado; si no, null. */
export async function verifySessionToken(
  token: string | null | undefined,
  secret: string,
  nowMs: number = Date.now(),
): Promise<SessionPayload | null> {
  if (!token) return null

  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payloadPart, signaturePart] = parts
  if (!payloadPart || !signaturePart) return null

  try {
    const key = await hmacKey(secret)
    const signature = base64UrlToBytes(signaturePart)
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      textEncoder.encode(payloadPart),
    )
    if (!valid) return null

    const payload = JSON.parse(textDecoder.decode(base64UrlToBytes(payloadPart))) as
      | Partial<SessionPayload>
      | null
    if (!payload || typeof payload.sub !== 'string' || typeof payload.iat !== 'number') return null
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= nowMs) return null

    return { sub: payload.sub, iat: payload.iat, exp: payload.exp }
  } catch {
    return null
  }
}

/** Lee RSVP_SESSION_TTL_SECONDS con limites razonables (5 min a 7 dias). */
export function resolveSessionTtl(raw: string | undefined): number {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0) return SESSION_TTL_SECONDS
  return Math.min(Math.max(Math.trunc(parsed), 300), 7 * 24 * 60 * 60)
}
