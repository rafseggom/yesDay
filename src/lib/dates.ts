import { weddingConfig } from '@/config/weddingConfig'

/** Fecha y hora de la ceremonia. */
export function getWeddingDate(): Date {
  return new Date(weddingConfig.wedding.dateISO)
}

/** Fecha limite para confirmar o modificar la asistencia. */
export function getRsvpDeadline(): Date {
  return new Date(weddingConfig.wedding.rsvpDeadlineISO)
}

/** "Sabado, 12 de junio de 2027" en el idioma y zona horaria de la boda. */
export function formatLongDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat(weddingConfig.site.locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: weddingConfig.site.timeZone,
  }).format(date)

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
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
