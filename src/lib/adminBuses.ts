import type { BusDirectionKey } from '@/config/weddingConfig'
import type { BusRowDb } from '@/lib/database.types'
import { emptyLocation, locationText, normalizeLocation } from '@/lib/places'
import type { BusLocation } from '@/lib/places'

export interface BusFormValues {
  direction: BusDirectionKey
  name: string
  origin: BusLocation
  destination: BusLocation
  stops: BusLocation[]
  departureTime: string
  capacity: string
}

export function emptyBusForm(direction: BusDirectionKey = 'outbound'): BusFormValues {
  return {
    direction,
    name: '',
    origin: emptyLocation(),
    destination: emptyLocation(),
    stops: [],
    departureTime: '',
    capacity: '50',
  }
}

function normalizeStops(value: unknown): BusLocation[] {
  if (!Array.isArray(value)) return []
  return value
    .map((stop) => normalizeLocation(stop))
    .filter((stop) => stop.name.length > 0)
}

export function busToFormValues(bus: BusRowDb): BusFormValues {
  return {
    direction: bus.direction,
    name: bus.name,
    origin: normalizeLocation({
      name: bus.origin,
      address: null,
      lat: bus.origin_lat,
      lng: bus.origin_lng,
    }),
    destination: normalizeLocation({
      name: bus.destination,
      address: null,
      lat: bus.destination_lat,
      lng: bus.destination_lng,
    }),
    stops: normalizeStops(bus.stops),
    departureTime: bus.departure_time,
    capacity: String(bus.capacity),
  }
}

export const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/

export type BusFormError =
  | 'name'
  | 'origin'
  | 'destination'
  | 'stops'
  | 'departureTime'
  | 'capacity'

export function validateBusForm(values: BusFormValues): BusFormError | null {
  const name = values.name.trim()
  if (name.length < 1 || name.length > 80) return 'name'

  const originText = locationText(values.origin).trim()
  if (originText.length < 1 || originText.length > 300) return 'origin'
  const destinationText = locationText(values.destination).trim()
  if (destinationText.length < 1 || destinationText.length > 300) return 'destination'

  if (values.stops.length > 30) return 'stops'
  for (const stop of values.stops) {
    const stopText = locationText(stop).trim()
    if (stopText.length < 1 || stopText.length > 300) return 'stops'
  }

  if (!TIME_PATTERN.test(values.departureTime.trim())) return 'departureTime'

  const capacityText = values.capacity.trim()
  if (!/^\d+$/.test(capacityText)) return 'capacity'
  const capacity = Number(capacityText)
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 300) return 'capacity'

  return null
}

export interface BusDbPayload {
  direction: BusDirectionKey
  name: string
  origin: string
  origin_lat: number | null
  origin_lng: number | null
  destination: string
  destination_lat: number | null
  destination_lng: number | null
  stops: BusLocation[]
  departure_time: string
  capacity: number
}

export function toBusDbPayload(values: BusFormValues): BusDbPayload {
  const origin = normalizeLocation(values.origin)
  const destination = normalizeLocation(values.destination)
  return {
    direction: values.direction,
    name: values.name.trim(),
    origin: locationText(origin).trim(),
    origin_lat: origin.lat,
    origin_lng: origin.lng,
    destination: locationText(destination).trim(),
    destination_lat: destination.lat,
    destination_lng: destination.lng,
    stops: values.stops.map((stop) => normalizeLocation(stop)),
    departure_time: values.departureTime.trim(),
    capacity: Number(values.capacity.trim()),
  }
}

export function sortBusesForDirection(
  buses: BusRowDb[],
  direction: BusDirectionKey,
): BusRowDb[] {
  return buses
    .filter((bus) => bus.direction === direction)
    .sort(
      (a, b) =>
        a.position - b.position ||
        a.departure_time.localeCompare(b.departure_time) ||
        a.name.localeCompare(b.name, 'es'),
    )
}

/** Plazas ocupadas por invitado confirmado (1 + acompañantes), por autobús. */
export function seatUsageByBus(
  guests: Array<{
    attending: boolean | null
    companions: number
    bus_outbound_id: string | null
    bus_return_id: string | null
  }>,
): Map<string, number> {
  const usage = new Map<string, number>()
  for (const guest of guests) {
    if (guest.attending !== true) continue
    const seats = 1 + Math.max(0, guest.companions)
    if (guest.bus_outbound_id) {
      usage.set(guest.bus_outbound_id, (usage.get(guest.bus_outbound_id) ?? 0) + seats)
    }
    if (guest.bus_return_id) {
      usage.set(guest.bus_return_id, (usage.get(guest.bus_return_id) ?? 0) + seats)
    }
  }
  return usage
}
