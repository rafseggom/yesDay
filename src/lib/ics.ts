import { weddingConfig } from '@/config/weddingConfig'
import type { LocationInfo } from '@/config/weddingConfig'
import { getEventDate } from '@/lib/dates'

const { calendar, couple, site } = weddingConfig

const encoder = new TextEncoder()
/** Limite conservador (RFC 5545 permite 75 octetos por linea sin CRLF). */
const MAX_LINE_OCTETS = 73

/** Convierte una fecha a formato UTC de iCalendar: 20270612T160000Z. */
function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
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

/** Genera el contenido .ics de un evento (ceremonia o celebracion). */
export function buildLocationIcs(location: LocationInfo, now: Date = new Date()): string {
  const start = getEventDate(location.time)
  const end = new Date(start.getTime() + location.durationMinutes * 60_000)
  const dateStamp = weddingConfig.wedding.dateISO.slice(0, 10).replace(/-/g, '')
  const uid = `${location.id}-${dateStamp}@${calendar.uidDomain}`
  const summary = `${location.label} · Boda de ${couple.bride.firstName} y ${couple.groom.firstName}`
  const description = `${location.notes}\n\n${site.url}`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${site.name}//${site.tagline}//ES`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtc(now)}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(`${location.name}, ${location.address}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return `${lines.map(foldLine).join('\r\n')}\r\n`
}

/** Nombre de archivo descargable para el evento. */
export function getLocationIcsFilename(location: LocationInfo): string {
  return `${calendar.filenamePrefix}-${location.id}.ics`
}

/** Descarga en el navegador el .ics del evento indicado. */
export function downloadLocationIcs(location: LocationInfo): void {
  const blob = new Blob([buildLocationIcs(location)], {
    type: 'text/calendar;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = getLocationIcsFilename(location)
  link.rel = 'noopener'
  link.style.display = 'none'

  document.body.appendChild(link)
  link.click()
  link.remove()

  // Se revoca en el siguiente ciclo para no cancelar la descarga en curso.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
