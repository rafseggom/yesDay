import { getFunctionUrl, isSupabaseConfigured, supabaseAnonKey } from '@/lib/env'

export interface SpotifyTrack {
  id: string
  name: string
  artists: string[]
  albumName: string | null
  albumImageUrl: string | null
  externalUrl: string | null
  durationMs: number | null
}

/** Busca canciones a traves de la Edge Function spotify-search. */
export async function searchSpotifyTracks(
  query: string,
  signal?: AbortSignal,
): Promise<SpotifyTrack[]> {
  const url = getFunctionUrl('spotify-search')
  if (!url || !isSupabaseConfigured) throw new Error('not_configured')

  const response = await fetch(`${url}?q=${encodeURIComponent(query)}`, {
    // Solo `apikey`: compatible con la clave anon legacy y con las nuevas
    // claves publishable (sb_publishable_...), que no son JWT.
    headers: {
      apikey: supabaseAnonKey,
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) throw new Error(`spotify_search_${response.status}`)

  const data = (await response.json()) as { tracks?: SpotifyTrack[] }
  return Array.isArray(data.tracks) ? data.tracks : []
}
