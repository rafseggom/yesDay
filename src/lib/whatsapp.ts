const SPANISH_PREFIX = '34'

/** Pasa un telefono guardado en digitos a formato internacional para wa.me. */
export function toInternationalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  // Los moviles espanoles se guardan con 9 digitos; wa.me necesita el prefijo.
  return digits.length === 9 ? `${SPANISH_PREFIX}${digits}` : digits
}

/** Enlace de WhatsApp con el mensaje ya rellenado. */
export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${toInternationalPhone(phone)}?text=${encodeURIComponent(message)}`
}
