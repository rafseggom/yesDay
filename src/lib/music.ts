export interface Song {
  id: string
  spotifyTrackId: string
  trackName: string
  artistNames: string
  albumImageUrl: string | null
  externalUrl: string | null
  votesCount: number
  createdAt: string
}

const VOTER_TOKEN_KEY = 'brindis:voter-token:v1'
const VOTED_SONGS_KEY = 'brindis:voted-songs:v1'
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,64}$/

let memoryVoterToken: string | null = null

function generateToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Identificador anonimo del dispositivo para votar (un voto por cancion).
 * Vive solo en localStorage; si no esta disponible se usa uno en memoria.
 */
export function getVoterToken(): string {
  if (memoryVoterToken) return memoryVoterToken

  try {
    const stored = window.localStorage.getItem(VOTER_TOKEN_KEY)
    if (stored && TOKEN_PATTERN.test(stored)) {
      memoryVoterToken = stored
      return stored
    }
    const token = generateToken()
    window.localStorage.setItem(VOTER_TOKEN_KEY, token)
    memoryVoterToken = token
    return token
  } catch {
    memoryVoterToken = generateToken()
    return memoryVoterToken
  }
}

export function loadVotedSongIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(VOTED_SONGS_KEY)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return new Set()
  }
}

export function saveVotedSongIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(VOTED_SONGS_KEY, JSON.stringify([...ids]))
  } catch {
    // Sin almacenamiento: el estado de la pestana sigue funcionando.
  }
}
