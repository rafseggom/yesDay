import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/env'
import { normalizeLocation } from '@/lib/places'
import type { BusLocation } from '@/lib/places'
import type { BusDirectionDb } from '@/lib/database.types'

export interface PublicBus {
  id: string
  direction: BusDirectionDb
  name: string
  origin: string
  originLat: number | null
  originLng: number | null
  destination: string
  destinationLat: number | null
  destinationLng: number | null
  stops: BusLocation[]
  departureTime: string
  capacity: number
  seatsUsed: number
  seatsLeft: number
  position: number
}

interface RawPublicBus {
  bus_id?: unknown
  direction?: unknown
  bus_name?: unknown
  origin?: unknown
  origin_lat?: unknown
  origin_lng?: unknown
  destination?: unknown
  destination_lat?: unknown
  destination_lng?: unknown
  stops?: unknown
  departure_time?: unknown
  capacity?: unknown
  seats_used?: unknown
  seats_left?: unknown
  bus_position?: unknown
}

const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/

function normalizeStops(value: unknown): BusLocation[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => normalizeLocation(item))
    .filter((location) => location.name.length > 0)
}

function parseCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return value >= min && value <= max ? value : null
}

function parseBus(raw: unknown): PublicBus | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as RawPublicBus

  if (value.direction !== 'outbound' && value.direction !== 'return') return null
  if (typeof value.bus_id !== 'string' || typeof value.bus_name !== 'string') return null
  if (typeof value.origin !== 'string' || typeof value.destination !== 'string') return null
  if (typeof value.departure_time !== 'string' || !TIME_PATTERN.test(value.departure_time)) {
    return null
  }

  const capacity = typeof value.capacity === 'number' ? value.capacity : Number(value.capacity)
  const seatsUsed = typeof value.seats_used === 'number' ? value.seats_used : 0
  const seatsLeft = typeof value.seats_left === 'number' ? value.seats_left : 0
  const position = typeof value.bus_position === 'number' ? value.bus_position : 0

  if (!Number.isFinite(capacity) || capacity < 1) return null

  return {
    id: value.bus_id,
    direction: value.direction,
    name: value.bus_name,
    origin: value.origin,
    originLat: parseCoordinate(value.origin_lat, -90, 90),
    originLng: parseCoordinate(value.origin_lng, -180, 180),
    destination: value.destination,
    destinationLat: parseCoordinate(value.destination_lat, -90, 90),
    destinationLng: parseCoordinate(value.destination_lng, -180, 180),
    stops: normalizeStops(value.stops),
    departureTime: value.departure_time,
    capacity,
    seatsUsed: Math.max(0, seatsUsed),
    seatsLeft: Math.max(0, seatsLeft),
    position,
  }
}

/** Nombres de las paradas intermedias como texto legible. */
export function stopNames(stops: BusLocation[]): string {
  return stops.map((stop) => stop.name).join(' · ')
}

function sortPublicBuses(buses: PublicBus[]): PublicBus[] {
  return [...buses].sort((a, b) => {
    if (a.direction !== b.direction) return a.direction === 'outbound' ? -1 : 1
    return (
      a.position - b.position ||
      a.departureTime.localeCompare(b.departureTime) ||
      a.name.localeCompare(b.name, 'es')
    )
  })
}

/**
 * Lee los autobuses publicados con plazas ocupadas/libres mediante la RPC
 * publica list_public_buses. Usa fetch directo (sin cargar supabase-js) para
 * mantener ligera la carga inicial de la web publica.
 */
export async function fetchPublicBuses(): Promise<PublicBus[]> {
  if (!isSupabaseConfigured) return []

  const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/list_public_buses`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: supabaseAnonKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: '{}',
  })

  if (!response.ok) throw new Error('bus_fetch_failed')

  const payload: unknown = await response.json()
  if (!Array.isArray(payload)) throw new Error('invalid_payload')

  return sortPublicBuses(
    payload
      .map(parseBus)
      .filter((bus): bus is PublicBus => bus !== null),
  )
}

/** Plazas que ocupa una reserva (invitado + acompañantes). */
export function seatsNeeded(companions: number): number {
  return 1 + Math.max(0, Math.trunc(companions))
}
