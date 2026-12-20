/**
 * Utilidades PKCE (RFC 7636) para el OAuth de Spotify del panel: solo usan
 * WebCrypto y sessionStorage, sin dependencias externas.
 */

export const SPOTIFY_PKCE_STORAGE_KEY = 'brindis:spotify-pkce:v1'
export const SPOTIFY_PKCE_TTL_MS = 10 * 60 * 1000

const VERIFIER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'

export interface StoredSpotifyPkce {
  verifier: string
  state: string
  createdAt: number
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

export function generateCodeVerifier(length = 64): string {
  const bytes = randomBytes(length)
  let verifier = ''
  for (const byte of bytes) verifier += VERIFIER_CHARS[byte % VERIFIER_CHARS.length]
  return verifier
}

export function generateState(): string {
  return Array.from(randomBytes(16), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** code_challenge = BASE64URL(SHA-256(code_verifier)). */
export async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return bytesToBase64Url(new Uint8Array(digest))
}

export function saveSpotifyPkce(value: StoredSpotifyPkce): void {
  try {
    window.sessionStorage.setItem(SPOTIFY_PKCE_STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Sin sessionStorage la verificacion del callback fallara de forma segura.
  }
}

export function loadSpotifyPkce(): StoredSpotifyPkce | null {
  try {
    const raw = window.sessionStorage.getItem(SPOTIFY_PKCE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSpotifyPkce>
    if (
      typeof parsed.verifier !== 'string' ||
      typeof parsed.state !== 'string' ||
      typeof parsed.createdAt !== 'number'
    ) {
      return null
    }
    return { verifier: parsed.verifier, state: parsed.state, createdAt: parsed.createdAt }
  } catch {
    return null
  }
}

export function clearSpotifyPkce(): void {
  try {
    window.sessionStorage.removeItem(SPOTIFY_PKCE_STORAGE_KEY)
  } catch {
    // Nada que limpiar.
  }
}
