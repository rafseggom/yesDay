/**
 * Utilidades de localizaciones para los autobuses.
 *
 * Busca sugerencias con Photon (geocodificador gratuito basado en
 * OpenStreetMap, sin API key ni facturación) y genera enlaces a Google Maps
 * para abrir la ubicación. Si el administrador escribe a mano una dirección,
 * se guarda igualmente aunque no tenga coordenadas.
 *
 * Nota: Photon no admite lang=es (solo default/de/en/fr); enviar lang=es
 * devuelve 400 y hacía fallar la búsqueda. Se omite lang para obtener los
 * nombres locales.
 */

export interface BusLocation {
  name: string
  address: string | null
  lat: number | null
  lng: number | null
}

export interface PlaceSuggestion extends BusLocation {
  id: string
}

const PHOTON_SEARCH_URL = 'https://photon.komoot.io/api/'

export function emptyLocation(): BusLocation {
  return { name: '', address: null, lat: null, lng: null }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function cleanString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function cleanCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return value >= min && value <= max ? value : null
}

/** Normaliza una ubicación venida del formulario, de la BD o de una sugerencia. */
export function normalizeLocation(value: unknown): BusLocation {
  if (typeof value === 'string') {
    return { name: value.trim(), address: null, lat: null, lng: null }
  }
  if (!isRecord(value)) return emptyLocation()

  const name = cleanString(value.name) ?? ''
  const address = cleanString(value.address)
  const lat = cleanCoordinate(value.lat, -90, 90)
  const lng = cleanCoordinate(value.lng, -180, 180)
  const validPair = lat !== null && lng !== null

  return {
    name,
    address,
    lat: validPair ? lat : null,
    lng: validPair ? lng : null,
  }
}

export function hasCoordinates(
  location: BusLocation,
): location is BusLocation & { lat: number; lng: number } {
  return location.lat !== null && location.lng !== null
}

/** Texto visible de una ubicación: "Nombre, dirección" o solo el nombre. */
export function locationText(location: BusLocation): string {
  const address = location.address?.trim()
  if (!address) return location.name
  return `${location.name}, ${address}`
}

/** URL de Google Maps para ver el punto (coordenadas) o buscar el texto. */
export function mapsUrlFor(location: BusLocation): string {
  const query = hasCoordinates(location)
    ? `${location.lat},${location.lng}`
    : locationText(location)
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

function uniqueParts(parts: Array<string | null | undefined>, exclude: string): string[] {
  const result: string[] = []
  const seen = new Set<string>()
  const excluded = exclude.toLowerCase()
  for (const raw of parts) {
    const part = raw?.trim()
    if (!part) continue
    const key = part.toLowerCase()
    if (key === excluded || seen.has(key)) continue
    seen.add(key)
    result.push(part)
  }
  return result
}

function parseFeature(raw: unknown): PlaceSuggestion | null {
  if (!isRecord(raw)) return null
  const geometry = isRecord(raw.geometry) ? raw.geometry : {}
  const coordinates = geometry.coordinates
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null

  const lng = Number(coordinates[0])
  const lat = Number(coordinates[1])
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null
  }

  const properties = isRecord(raw.properties) ? raw.properties : {}
  const streetLine = [properties.street, properties.housenumber]
    .map(cleanString)
    .filter(Boolean)
    .join(' ')
  const cityLine = [properties.postcode, properties.city ?? properties.town ?? properties.village]
    .map(cleanString)
    .filter(Boolean)
    .join(' ')

  const name =
    cleanString(properties.name) ??
    cleanString(streetLine) ??
    cleanString(properties.city ?? properties.town ?? properties.village) ??
    cleanString(properties.county) ??
    cleanString(properties.state) ??
    cleanString(properties.country) ??
    'Ubicación'

  const address = uniqueParts(
    [streetLine, cityLine, cleanString(properties.state), cleanString(properties.country)],
    name,
  ).join(', ')

  const osmType = cleanString(properties.osm_type) ?? ''
  const osmId = cleanString(String(properties.osm_id ?? '')) ?? ''
  const id = `${osmType}${osmId}-${lat.toFixed(5)}-${lng.toFixed(5)}`

  return {
    id,
    name,
    address: address.length > 0 ? address : null,
    lat,
    lng,
  }
}

interface SearchPlacesOptions {
  signal?: AbortSignal
}

/** Sugerencias de lugares con Photon (OpenStreetMap), sin API de pago. */
export async function searchPlaces(
  query: string,
  options: SearchPlacesOptions = {},
): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const url = new URL(PHOTON_SEARCH_URL)
  url.searchParams.set('q', trimmed)
  url.searchParams.set('limit', '5')

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: options.signal,
  })
  if (!response.ok) throw new Error('places_search_failed')

  const payload: unknown = await response.json()
  const features = isRecord(payload) && Array.isArray(payload.features) ? payload.features : []
  const seen = new Set<string>()
  const results: PlaceSuggestion[] = []
  for (const feature of features) {
    const place = parseFeature(feature)
    if (!place || seen.has(place.id)) continue
    seen.add(place.id)
    results.push(place)
  }
  return results
}


