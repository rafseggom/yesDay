import { weddingConfig } from '../config/weddingConfig.ts'

const OFFSET_PATTERN = /(Z|[+-]\d{2}:\d{2})$/

/** Fecha y hora de la ceremonia. */
export function getWeddingDate(): Date {
  return new Date(weddingConfig.wedding.dateISO)
}

/** Fecha limite para confirmar o modificar la asistencia. */
export function getRsvpDeadline(): Date {
  return new Date(weddingConfig.wedding.rsvpDeadlineISO)
}

/**
 * Fecha y hora de un evento que ocurre el mismo dia de la boda a partir de
 * una hora local "HH:mm". Usa la fecha y el desfase horario de
 * wedding.dateISO, por lo que ese valor debe incluir la zona (por ejemplo
 * "2027-09-04T18:00:00+02:00").
 */
export function getEventDate(time: string): Date {
  const datePart = weddingConfig.wedding.dateISO.slice(0, 10)
  const offset = OFFSET_PATTERN.exec(weddingConfig.wedding.dateISO)?.[1] ?? ''
  return new Date(`${datePart}T${time}:00${offset}`)
}

interface LongDateOptions {
  /** Si es true (por defecto) la primera letra se escribe en mayuscula. */
  capitalize?: boolean
}

/** "Sabado, 4 de septiembre de 2027" en el idioma y zona horaria de la boda. */
export function formatLongDate(date: Date, options: LongDateOptions = {}): string {
  const { capitalize = true } = options
  const formatted = new Intl.DateTimeFormat(weddingConfig.site.locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: weddingConfig.site.timeZone,
  }).format(date)

  return capitalize ? formatted.charAt(0).toUpperCase() + formatted.slice(1) : formatted
}

/** "4 de septiembre de 2027, 18:00" en el idioma y zona horaria de la boda. */
export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat(weddingConfig.site.locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: weddingConfig.site.timeZone,
  }).format(date)
}

/** "12 · 06 · 2027" en el idioma y zona horaria de la boda. */
export function formatDotDate(date: Date): string {
  const parts = new Intl.DateTimeFormat(weddingConfig.site.locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: weddingConfig.site.timeZone,
  }).formatToParts(date)

  const valueOf = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${valueOf('day')} · ${valueOf('month')} · ${valueOf('year')}`
}
