import { weddingConfig } from '@/config/weddingConfig'
import { getFunctionUrl, isSupabaseConfigured, supabaseAnonKey } from '@/lib/env'
import { supabase } from '@/lib/supabase'
import {
  clearSpotifyPkce,
  createCodeChallenge,
  generateCodeVerifier,
  generateState,
  saveSpotifyPkce,
} from '@/lib/spotifyPkce'

const { admin } = weddingConfig
const FUNCTION_NAME = 'spotify-playlist'

export class SpotifyAdminError extends Error {
  readonly code: string

  constructor(code: string) {
    super(code)
    this.name = 'SpotifyAdminError'
    this.code = code
  }
}

export interface SpotifyStatus {
  connected: boolean
  playlistId: string | null
  playlistUrl: string | null
  updatedAt: string | null
}

export interface SpotifyPlaylistResult {
  playlistId: string
  playlistUrl: string
  count: number
}

async function callSpotifyFunction<T>(body: Record<string, unknown>): Promise<T> {
  const url = getFunctionUrl(FUNCTION_NAME)
  if (!url || !isSupabaseConfigured || !supabase) throw new SpotifyAdminError('not_configured')

  let accessToken: string | null = null
  try {
    const { data } = await supabase.auth.getSession()
    accessToken = data.session?.access_token ?? null
  } catch {
    accessToken = null
  }
  if (!accessToken) throw new SpotifyAdminError('unauthorized')

  let response: Response
  try {
    // La clave publica viaja en `apikey`; en Authorization va el JWT real del
    // administrador, que la Edge Function valida con Supabase Auth.
    response = await fetch(url, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new SpotifyAdminError('network')
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    // Respuesta sin JSON (por ejemplo un 404 de la pasarela).
  }

  if (!response.ok) {
    const raw = typeof payload.error === 'string' ? payload.error : ''
    if (response.status === 404 && raw === '') throw new SpotifyAdminError('not_configured')
    if (response.status === 401 && (raw === '' || raw === 'unauthorized')) {
      throw new SpotifyAdminError('unauthorized')
    }
    throw new SpotifyAdminError(raw || 'generic')
  }

  return payload as T
}

function toStatus(payload: Partial<SpotifyStatus>): SpotifyStatus {
  return {
    connected: Boolean(payload.connected),
    playlistId: payload.playlistId ?? null,
    playlistUrl: payload.playlistUrl ?? null,
    updatedAt: payload.updatedAt ?? null,
  }
}

export async function getSpotifyStatus(): Promise<SpotifyStatus> {
  return toStatus(await callSpotifyFunction<Partial<SpotifyStatus>>({ action: 'status' }))
}

/** Genera el PKCE, guarda el verifier y navega a la pantalla de permiso de Spotify. */
export async function startSpotifyAuthorization(): Promise<void> {
  const verifier = generateCodeVerifier()
  const state = generateState()
  const codeChallenge = await createCodeChallenge(verifier)

  const payload = await callSpotifyFunction<{ url?: string }>({
    action: 'authorize-url',
    state,
    codeChallenge,
  })

  if (
    typeof payload.url !== 'string' ||
    !payload.url.startsWith('https://accounts.spotify.com/')
  ) {
    throw new SpotifyAdminError('generic')
  }

  saveSpotifyPkce({ verifier, state, createdAt: Date.now() })
  window.location.assign(payload.url)
}

/** Canjea el codigo de Spotify (ya validado el state) por tokens en el servidor. */
export async function completeSpotifyAuthorization(
  code: string,
  verifier: string,
): Promise<SpotifyStatus> {
  const payload = await callSpotifyFunction<Partial<SpotifyStatus>>({
    action: 'exchange',
    code,
    codeVerifier: verifier,
  })
  clearSpotifyPkce()
  return toStatus(payload)
}

function toPlaylistResult(payload: Partial<SpotifyPlaylistResult>): SpotifyPlaylistResult {
  if (
    typeof payload.playlistId !== 'string' ||
    typeof payload.playlistUrl !== 'string' ||
    typeof payload.count !== 'number'
  ) {
    throw new SpotifyAdminError('generic')
  }
  return {
    playlistId: payload.playlistId,
    playlistUrl: payload.playlistUrl,
    count: payload.count,
  }
}

export async function createSpotifyPlaylist(): Promise<SpotifyPlaylistResult> {
  const payload = await callSpotifyFunction<Partial<SpotifyPlaylistResult>>({
    action: 'create-playlist',
    name: admin.spotify.playlistName,
    description: admin.spotify.playlistDescription,
  })
  return toPlaylistResult(payload)
}

export async function syncSpotifyPlaylist(): Promise<SpotifyPlaylistResult> {
  const payload = await callSpotifyFunction<Partial<SpotifyPlaylistResult>>({ action: 'sync' })
  return toPlaylistResult(payload)
}

export async function disconnectSpotify(): Promise<void> {
  await callSpotifyFunction({ action: 'disconnect' })
}

export function describeSpotifyError(code: string): string {
  const errors = admin.spotify.errors
  switch (code) {
    case 'not_configured':
      return errors.notConfigured
    case 'unauthorized':
      return errors.unauthorized
    case 'not_connected':
      return errors.notConnected
    case 'no_playlist':
      return errors.noPlaylist
    case 'forbidden':
      return errors.forbidden
    case 'rate_limited':
      return errors.rateLimited
    case 'sync_failed':
      return errors.syncFailed
    default:
      return errors.generic
  }
}

/** true si la URL actual trae el callback de Spotify (?code=...&state=...). */
export function isSpotifyCallbackUrl(): boolean {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return params.has('code') && params.has('state')
}
