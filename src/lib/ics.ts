import { weddingConfig } from '../config/weddingConfig.ts'
import type { LocationInfo } from '../config/weddingConfig.ts'
import { getEventDate } from './dates.ts'

const { calendar, couple, locations, site } = weddingConfig

const encoder = new TextEncoder()
/** Limite conservador (RFC 5545 permite 75 octetos por linea sin CRLF). */
const MAX_LINE_OCTETS = 73
/** Carpeta publica donde el build genera los .ics de cada evento. */
export const CALENDAR_FILE_DIRECTORY = 'calendar'

interface LocationEvent {
  start: Date
  end: Date
  summary: string
  description: string
  place: string
}

/** Datos comunes del evento (fechas, titulo, descripcion y lugar). */
function getLocationEvent(location: LocationInfo): LocationEvent {
  const start = getEventDate(location.time)
  const end = new Date(start.getTime() + location.durationMinutes * 60_000)

  return {
    start,
    end,
    summary: `${location.label} · Boda de ${couple.bride.firstName} y ${couple.groom.firstName}`,
    description: `${location.notes}\n\n${site.url}`,
    place: `${location.name}, ${location.address}`,
  }
}

/** Convierte una fecha a formato UTC de iCalendar: 20270612T160000Z. */
function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

/** Fecha ISO 8601 en UTC sin milisegundos, como la espera Outlook. */
function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

/** Escapa texto segun RFC 5545 (barras, punto y coma, comas y saltos). */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

/**
 * Pliega lineas largas a 75 octetos como maximo sin partir caracteres
 * multibyte: las lineas de continuacion empiezan por un espacio.
 */
function foldLine(line: string): string {
  if (encoder.encode(line).length <= MAX_LINE_OCTETS) return line

  const segments: string[] = []
  let current = ''
  let currentOctets = 0

  for (const char of line) {
    const charOctets = encoder.encode(char).length
    if (currentOctets + charOctets > MAX_LINE_OCTETS) {
      segments.push(current)
      current = ` ${char}`
      currentOctets = 1 + charOctets
    } else {
      current += char
      currentOctets += charOctets
    }
  }

  segments.push(current)
  return segments.join('\r\n')
}

/** Lugares que tienen evento propio en el calendario. */
export function getCalendarLocations(): LocationInfo[] {
  return [locations.ceremony, locations.celebration]
}

/** Genera el contenido .ics de un evento (ceremonia o celebracion). */
export function buildLocationIcs(location: LocationInfo, now: Date = new Date()): string {
  const event = getLocationEvent(location)
  const dateStamp = weddingConfig.wedding.dateISO.slice(0, 10).replace(/-/g, '')
  const uid = `${location.id}-${dateStamp}@${calendar.uidDomain}`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${site.name}//${site.tagline}//ES`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtc(now)}`,
    `DTSTART:${toIcsUtc(event.start)}`,
    `DTEND:${toIcsUtc(event.end)}`,
    `SUMMARY:${escapeIcsText(event.summary)}`,
    `LOCATION:${escapeIcsText(event.place)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(event.summary)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return `${lines.map(foldLine).join('\r\n')}\r\n`
}

/** Nombre de archivo del evento (tambien usado como nombre del .ics publico). */
export function getLocationIcsFilename(location: LocationInfo): string {
  return `${calendar.filenamePrefix}-${location.id}.ics`
}

/**
 * URL publica del .ics del evento. Se sirve como archivo estatico generado en
 * el build para que Safari en iOS lo entregue directamente a Calendario.
 */
export function getLocationIcsPath(location: LocationInfo): string {
  return `/${CALENDAR_FILE_DIRECTORY}/${encodeURIComponent(getLocationIcsFilename(location))}`
}

/**
 * Enlace para abrir Google Calendar con el evento ya rellenado (sin API ni
 * OAuth): el usuario solo tiene que revisar los datos y guardarlo.
 */
export function buildGoogleCalendarUrl(location: LocationInfo): string {
  const event = getLocationEvent(location)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.summary,
    dates: `${toIcsUtc(event.start)}/${toIcsUtc(event.end)}`,
    details: event.description,
    location: event.place,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Enlace para abrir Outlook con el evento ya rellenado (cuentas Outlook.com
 * y Microsoft 365). Tampoco necesita API ni OAuth.
 */
export function buildOutlookCalendarUrl(location: LocationInfo): string {
  const event = getLocationEvent(location)
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.summary,
    startdt: toIsoUtc(event.start),
    enddt: toIsoUtc(event.end),
    body: event.description,
    location: event.place,
  })

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`
}
