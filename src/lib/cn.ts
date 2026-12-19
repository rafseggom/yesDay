export type ClassValue = string | false | null | undefined

/** Une clases condicionales en una sola cadena. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ')
}
