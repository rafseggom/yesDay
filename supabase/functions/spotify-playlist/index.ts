/**
 * Edge Function spotify-playlist
 *
 * OAuth Authorization Code + PKCE con Spotify para que la administradora
 * conecte su cuenta y cree o sincronice una playlist con las canciones mas
 * votadas. Los tokens se guardan en public.spotify_auth (solo service_role).
 *
 * Desplegar CON verificacion JWT activada (sin --no-verify-jwt). Ademas, la
 * funcion valida el JWT del administrador contra Supabase Auth en cada
 * peticion, asi que tambien esta protegida si se despliega sin ese flag:
 *   supabase functions deploy spotify-playlist
 *
 * Secretos necesarios (supabase secrets set ...):
 *   SPOTIFY_CLIENT_ID
 *   SPOTIFY_CLIENT_SECRET
 *   SPOTIFY_REDIRECT_URI   URL exacta registrada en Spotify, p. ej. https://tu-web/admin
 *
 * Acciones (POST JSON, cabecera Authorization: Bearer <JWT de Supabase Auth>):
 *   { action: 'status' } -> { connected, playlistId, playlistUrl, updatedAt }
 *   { action: 'authorize-url', state, codeChallenge } -> { url }
 *   { action: 'exchange', code, codeVerifier } -> { connected, playlistId, playlistUrl, updatedAt }
 *   { action: 'create-playlist', name, description? } -> { playlistId, playlistUrl, count }
 *   { action: 'sync' } -> { playlistId, playlistUrl, count }
 *   { action: 'disconnect' } -> { connected: false }
 */
// deno-lint-ignore no-import-prefix -- specifier npm: recomendado en Supabase Edge Functions
import { createClient } from 'npm:@supabase/supabase-js@2'
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts'

const SPOTIFY_ACCOUNTS_URL = 'https://accounts.spotify.com'
const SPOTIFY_API_URL = 'https://api.spotify.com/v1'
const SPOTIFY_SCOPES = 'playlist-modify-public playlist-modify-private'
const CHUNK_SIZE = 100
const MAX_TRACKS = 500
const REFRESH_MARGIN_MS = 60_000

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SPOTIFY_CLIENT_ID = Deno.env.get('SPOTIFY_CLIENT_ID') ?? ''
const SPOTIFY_CLIENT_SECRET = Deno.env.get('SPOTIFY_CLIENT_SECRET') ?? ''
const SPOTIFY_REDIRECT_URI = Deno.env.get('SPOTIFY_REDIRECT_URI') ?? ''

const admin =
  SUPABASE_URL && SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null

class SpotifyApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string) {
    super(code)
    this.name = 'SpotifyApiError'
    this.status = status
    this.code = code
  }
}

interface SpotifyAuthRow {
  id: number
  refresh_token: string
  access_token: string | null
  access_token_expires_at: string | null
  playlist_id: string | null
  playlist_url: string | null
  updated_at: string
}

interface TokenResult {
  access_token: string
  expires_in: number
  refresh_token?: string
}

interface SpotifyCreatedPlaylist {
  id?: string
  external_urls?: { spotify?: string }
}

interface SpotifyStatus {
  connected: boolean
  playlistId: string | null
  playlistUrl: string | null
  updatedAt: string | null
}

function playlistUrlFor(playlistId: string, url: string | null): string {
  return url ?? `https://open.spotify.com/playlist/${playlistId}`
}

async function requireAdmin(
  request: Request,
): Promise<{ ok: true } | { ok: false; response: Response }> {
  const header = request.headers.get('authorization') ?? ''
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  if (!token) return { ok: false, response: errorResponse('unauthorized', 401) }

  try {
    const { data, error } = await admin!.auth.getUser(token)
    if (error || !data.user) return { ok: false, response: errorResponse('unauthorized', 401) }
    return { ok: true }
  } catch {
    return { ok: false, response: errorResponse('unauthorized', 401) }
  }
}

async function requestToken(params: Record<string, string>): Promise<TokenResult> {
  const basic = btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)
  let response: Response

  try {
    response = await fetch(`${SPOTIFY_ACCOUNTS_URL}/api/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(params).toString(),
    })
  } catch {
    throw new SpotifyApiError(502, 'spotify_error')
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    console.error(`spotify-playlist: token endpoint respondio ${response.status}`, text.slice(0, 200))
    if (response.status === 400) throw new SpotifyApiError(400, 'spotify_auth')
    if (response.status === 429) throw new SpotifyApiError(429, 'rate_limited')
    throw new SpotifyApiError(502, 'spotify_error')
  }

  const payload = (await response.json()) as Partial<TokenResult>
  if (typeof payload.access_token !== 'string' || typeof payload.expires_in !== 'number') {
    throw new SpotifyApiError(502, 'spotify_error')
  }

  return {
    access_token: payload.access_token,
    expires_in: payload.expires_in,
    refresh_token: typeof payload.refresh_token === 'string' ? payload.refresh_token : undefined,
  }
}

async function getAccessToken(
  forceRefresh: boolean,
): Promise<{ token: string; row: SpotifyAuthRow }> {
  const { data, error } = await admin!
    .from('spotify_auth')
    .select('*')
    .eq('id', 1)
    .maybeSingle()

  if (error) {
    console.error('spotify-playlist: no se pudo leer spotify_auth', error.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  const row = data as SpotifyAuthRow | null
  if (!row) throw new SpotifyApiError(409, 'not_connected')

  const expiresAt = row.access_token_expires_at
    ? new Date(row.access_token_expires_at).getTime()
    : 0

  if (!forceRefresh && row.access_token && expiresAt > Date.now() + REFRESH_MARGIN_MS) {
    return { token: row.access_token, row }
  }

  let refreshed: TokenResult
  try {
    refreshed = await requestToken({
      grant_type: 'refresh_token',
      refresh_token: row.refresh_token,
    })
  } catch (caught) {
    if (caught instanceof SpotifyApiError && caught.status === 400) {
      // Refresh token revocado o invalido: hay que volver a conectar la cuenta.
      await admin!.from('spotify_auth').delete().eq('id', 1)
      throw new SpotifyApiError(409, 'not_connected')
    }
    throw caught
  }

  const nextRow: SpotifyAuthRow = {
    ...row,
    access_token: refreshed.access_token,
    access_token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
    refresh_token: refreshed.refresh_token ?? row.refresh_token,
  }

  const { error: updateError } = await admin!
    .from('spotify_auth')
    .update({
      access_token: nextRow.access_token,
      access_token_expires_at: nextRow.access_token_expires_at,
      refresh_token: nextRow.refresh_token,
    })
    .eq('id', 1)

  if (updateError) {
    console.error('spotify-playlist: no se pudo guardar el token', updateError.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  return { token: nextRow.access_token as string, row: nextRow }
}

async function spotifyFetch(token: string, path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${SPOTIFY_API_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    })
  } catch {
    throw new SpotifyApiError(502, 'spotify_error')
  }
}

/** Llamada a la Web API con un reintento si Spotify invalida el token (401). */
async function spotifyRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const first = await getAccessToken(false)
  let response = await spotifyFetch(first.token, path, init)

  if (response.status === 401) {
    const second = await getAccessToken(true)
    response = await spotifyFetch(second.token, path, init)
  }

  return response
}

function classifySpotifyFailure(status: number): SpotifyApiError {
  if (status === 403) return new SpotifyApiError(403, 'forbidden')
  if (status === 429) return new SpotifyApiError(429, 'rate_limited')
  return new SpotifyApiError(502, 'spotify_error')
}

async function ensureSpotifyOk(response: Response): Promise<void> {
  if (response.ok) return
  const text = await response.text().catch(() => '')
  console.error(`spotify-playlist: Web API respondio ${response.status}`, text.slice(0, 300))
  throw classifySpotifyFailure(response.status)
}

async function getTrackUris(): Promise<string[]> {
  const { data, error } = await admin!
    .from('song_suggestions')
    .select('spotify_track_id')
    .order('votes_count', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(MAX_TRACKS)

  if (error) {
    console.error('spotify-playlist: no se pudieron leer las canciones', error.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  return ((data ?? []) as { spotify_track_id: string }[]).map(
    (song) => `spotify:track:${song.spotify_track_id}`,
  )
}

/**
 * Sustituye el contenido de la playlist por `uris` (maximo 100 por peticion).
 * El primer lote reemplaza lo que hubiera; los siguientes se anaden al final.
 */
async function replacePlaylistItems(playlistId: string, uris: string[]): Promise<number> {
  const path = `/playlists/${encodeURIComponent(playlistId)}/items`
  const firstChunk = uris.slice(0, CHUNK_SIZE)

  const replaceResponse = await spotifyRequest(path, {
    method: 'PUT',
    body: JSON.stringify(firstChunk.length > 0 ? { uris: firstChunk } : {}),
  })
  await ensureSpotifyOk(replaceResponse)

  for (let index = CHUNK_SIZE; index < uris.length; index += CHUNK_SIZE) {
    const chunk = uris.slice(index, index + CHUNK_SIZE)
    const addResponse = await spotifyRequest(path, {
      method: 'POST',
      body: JSON.stringify({ uris: chunk }),
    })
    await ensureSpotifyOk(addResponse)
  }

  return Math.min(uris.length, MAX_TRACKS)
}

async function handleStatus(): Promise<Response> {
  const { data, error } = await admin!
    .from('spotify_auth')
    .select('playlist_id, playlist_url, updated_at')
    .eq('id', 1)
    .maybeSingle()

  if (error) {
    console.error('spotify-playlist: no se pudo leer el estado', error.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  const row = data as { playlist_id: string | null; playlist_url: string | null; updated_at: string } | null
  const status: SpotifyStatus = row
    ? {
        connected: true,
        playlistId: row.playlist_id,
        playlistUrl: row.playlist_url,
        updatedAt: row.updated_at,
      }
    : { connected: false, playlistId: null, playlistUrl: null, updatedAt: null }

  return jsonResponse(status)
}

async function handleDisconnect(): Promise<Response> {
  const { error } = await admin!.from('spotify_auth').delete().eq('id', 1)
  if (error) {
    console.error('spotify-playlist: no se pudo desconectar', error.message)
    throw new SpotifyApiError(500, 'server_error')
  }
  return jsonResponse({ connected: false })
}

function handleAuthorizeUrl(body: Record<string, unknown>): Response {
  const state = typeof body.state === 'string' ? body.state : ''
  const codeChallenge = typeof body.codeChallenge === 'string' ? body.codeChallenge : ''

  if (!/^[A-Za-z0-9_-]{8,128}$/.test(state) || !/^[A-Za-z0-9_-]{43,128}$/.test(codeChallenge)) {
    return errorResponse('invalid_request', 400)
  }

  const url = new URL(`${SPOTIFY_ACCOUNTS_URL}/authorize`)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', SPOTIFY_CLIENT_ID)
  url.searchParams.set('redirect_uri', SPOTIFY_REDIRECT_URI)
  url.searchParams.set('scope', SPOTIFY_SCOPES)
  url.searchParams.set('state', state)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('code_challenge', codeChallenge)

  return jsonResponse({ url: url.toString() })
}

async function handleExchange(body: Record<string, unknown>): Promise<Response> {
  const code = typeof body.code === 'string' ? body.code.trim() : ''
  const codeVerifier = typeof body.codeVerifier === 'string' ? body.codeVerifier.trim() : ''

  if (!code || !/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
    return errorResponse('invalid_request', 400)
  }

  const tokens = await requestToken({
    grant_type: 'authorization_code',
    code,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_verifier: codeVerifier,
  })

  if (!tokens.refresh_token) throw new SpotifyApiError(502, 'spotify_auth')

  const nowIso = new Date().toISOString()
  const { error } = await admin!.from('spotify_auth').upsert({
    id: 1,
    refresh_token: tokens.refresh_token,
    access_token: tokens.access_token,
    access_token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
    playlist_id: null,
    playlist_url: null,
    updated_at: nowIso,
  })

  if (error) {
    console.error('spotify-playlist: no se pudo guardar la conexion', error.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  return jsonResponse({
    connected: true,
    playlistId: null,
    playlistUrl: null,
    updatedAt: nowIso,
  })
}

async function handleCreatePlaylist(body: Record<string, unknown>): Promise<Response> {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : ''
  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 300) : ''

  if (name.length === 0) return errorResponse('invalid_request', 400)

  await getAccessToken(false)

  const createResponse = await spotifyRequest('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, description, public: false }),
  })
  await ensureSpotifyOk(createResponse)

  let created: SpotifyCreatedPlaylist
  try {
    created = (await createResponse.json()) as SpotifyCreatedPlaylist
  } catch {
    throw new SpotifyApiError(502, 'spotify_error')
  }

  if (typeof created.id !== 'string' || created.id.length === 0) {
    throw new SpotifyApiError(502, 'spotify_error')
  }

  const playlistId = created.id
  const playlistUrl = playlistUrlFor(playlistId, created.external_urls?.spotify ?? null)

  const { error: saveError } = await admin!
    .from('spotify_auth')
    .update({ playlist_id: playlistId, playlist_url: playlistUrl })
    .eq('id', 1)

  if (saveError) {
    console.error('spotify-playlist: no se pudo guardar la playlist', saveError.message)
    throw new SpotifyApiError(500, 'server_error')
  }

  const uris = await getTrackUris()
  const count = await replacePlaylistItems(playlistId, uris)

  return jsonResponse({ playlistId, playlistUrl, count })
}

async function handleSync(): Promise<Response> {
  const { row } = await getAccessToken(false)
  if (!row.playlist_id) throw new SpotifyApiError(409, 'no_playlist')

  const uris = await getTrackUris()
  const count = await replacePlaylistItems(row.playlist_id, uris)

  return jsonResponse({
    playlistId: row.playlist_id,
    playlistUrl: playlistUrlFor(row.playlist_id, row.playlist_url),
    count,
  })
}

Deno.serve(async (request) => {
  const preflight = handleOptions(request)
  if (preflight) return preflight

  if (request.method !== 'POST') return errorResponse('method_not_allowed', 405)

  if (!admin) {
    console.error('spotify-playlist: faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY')
    return errorResponse('not_configured', 500)
  }

  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response

  let body: Record<string, unknown>
  try {
    const parsed: unknown = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return errorResponse('invalid_request', 400)
    }
    body = parsed as Record<string, unknown>
  } catch {
    return errorResponse('invalid_request', 400)
  }

  const action = typeof body.action === 'string' ? body.action : ''

  try {
    if (action === 'status') return await handleStatus()
    if (action === 'disconnect') return await handleDisconnect()

    if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REDIRECT_URI) {
      console.error(
        'spotify-playlist: faltan SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET o SPOTIFY_REDIRECT_URI',
      )
      return errorResponse('not_configured', 500)
    }

    if (action === 'authorize-url') return handleAuthorizeUrl(body)
    if (action === 'exchange') return await handleExchange(body)
    if (action === 'create-playlist') return await handleCreatePlaylist(body)
    if (action === 'sync') return await handleSync()

    return errorResponse('invalid_action', 400)
  } catch (error) {
    if (error instanceof SpotifyApiError) {
      if (error.status >= 500 || error.code === 'spotify_auth') {
        console.error(`spotify-playlist: ${action} fallo (${error.status} ${error.code})`)
      }
      return errorResponse(error.code, error.status)
    }
    console.error(
      'spotify-playlist:',
      error instanceof Error ? error.message : String(error),
    )
    return errorResponse('server_error', 500)
  }
})
