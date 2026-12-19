/**
 * Edge Function spotify-search
 *
 * Proxy de busqueda de canciones en Spotify con el flujo Client Credentials.
 * El SPOTIFY_CLIENT_SECRET nunca sale del servidor.
 *
 * Desplegar sin verificacion JWT de Supabase:
 *   supabase functions deploy spotify-search --no-verify-jwt
 *
 * Secretos necesarios:
 *   SPOTIFY_CLIENT_ID
 *   SPOTIFY_CLIENT_SECRET
 *
 * Uso: GET ?q=<texto>  (3 a 100 caracteres)
 *   200 { tracks: [{ id, name, artists, albumName, albumImageUrl, externalUrl, durationMs }] }
 *   400 invalid_query | 429 spotify_rate_limited | 502 spotify_unavailable | 500 server_error
 */
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts'


const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
const SPOTIFY_SEARCH_URL = 'https://api.spotify.com/v1/search'
const RESULTS_LIMIT = 6
const MIN_QUERY_LENGTH = 3
const MAX_QUERY_LENGTH = 100

interface TokenCache {
  token: string
  expiresAt: number
}

let tokenCache: TokenCache | null = null

interface SpotifyImage {
  url?: string
  width?: number | null
  height?: number | null
}

interface SpotifyArtist {
  name?: string
}

interface SpotifyTrack {
  id?: string
  name?: string
  artists?: SpotifyArtist[]
  album?: { name?: string; images?: SpotifyImage[] }
  external_urls?: { spotify?: string }
  duration_ms?: number
}

interface SearchResponse {
  tracks?: { items?: SpotifyTrack[] }
}

async function getAccessToken(
  clientId: string,
  clientSecret: string,
  forceRefresh = false,
): Promise<string> {
  if (!forceRefresh && tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache.token
  }

  const basic = btoa(`${clientId}:${clientSecret}`)
  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })

  if (!response.ok) throw new Error(`spotify_token_${response.status}`)

  const data = (await response.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) throw new Error('spotify_token_missing')

  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  }
  return tokenCache.token
}

function mapTrack(track: SpotifyTrack) {
  if (!track.id || !track.name) return null

  const images = track.album?.images ?? []
  const image = images.find((item) => (item.width ?? 0) >= 200) ?? images[0] ?? images.at(-1)
  const artists = (track.artists ?? [])
    .map((artist) => artist.name)
    .filter((name): name is string => typeof name === 'string' && name.length > 0)

  return {
    id: track.id,
    name: track.name,
    artists,
    albumName: track.album?.name ?? null,
    albumImageUrl: image?.url ?? null,
    externalUrl: track.external_urls?.spotify ?? null,
    durationMs: typeof track.duration_ms === 'number' ? track.duration_ms : null,
  }
}

Deno.serve(async (request) => {
  const preflight = handleOptions(request)
  if (preflight) return preflight

  if (request.method !== 'GET') return errorResponse('method_not_allowed', 405)

  const clientId = Deno.env.get('SPOTIFY_CLIENT_ID') ?? ''
  const clientSecret = Deno.env.get('SPOTIFY_CLIENT_SECRET') ?? ''
  if (!clientId || !clientSecret) {
    console.error('spotify-search: faltan SPOTIFY_CLIENT_ID o SPOTIFY_CLIENT_SECRET')
    return errorResponse('server_error', 500)
  }

  const query = (new URL(request.url).searchParams.get('q') ?? '').trim()
  if (query.length < MIN_QUERY_LENGTH || query.length > MAX_QUERY_LENGTH) {
    return errorResponse('invalid_query', 400)
  }

  const searchUrl = new URL(SPOTIFY_SEARCH_URL)
  searchUrl.searchParams.set('q', query)
  searchUrl.searchParams.set('type', 'track')
  searchUrl.searchParams.set('limit', String(RESULTS_LIMIT))

  try {
    let token = await getAccessToken(clientId, clientSecret)
    let response = await fetch(searchUrl, { headers: { Authorization: `Bearer ${token}` } })

    // Si Spotify invalido el token antes de tiempo, se renueva una sola vez.
    if (response.status === 401) {
      tokenCache = null
      token = await getAccessToken(clientId, clientSecret, true)
      response = await fetch(searchUrl, { headers: { Authorization: `Bearer ${token}` } })
    }

    if (response.status === 429) return errorResponse('spotify_rate_limited', 429)
    if (!response.ok) {
      console.error(`spotify-search: Spotify respondio ${response.status}`)
      return errorResponse('spotify_unavailable', 502)
    }

    const data = (await response.json()) as SearchResponse
    const tracks = (data.tracks?.items ?? [])
      .map(mapTrack)
      .filter((track): track is NonNullable<ReturnType<typeof mapTrack>> => track !== null)

    return jsonResponse({ tracks })
  } catch (error) {
    console.error('spotify-search:', error instanceof Error ? error.message : String(error))
    return errorResponse('spotify_unavailable', 502)
  }
})
