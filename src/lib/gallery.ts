import { weddingConfig } from '@/config/weddingConfig'
import { supabaseUrl } from '@/lib/env'

export const PHOTO_BUCKET = 'event-photos'
export const GALLERY_PAGE_SIZE = 12

export interface GalleryPhoto {
  id: string
  storagePath: string
  width: number
  height: number
  createdAt: string
}

/** URL publica de una foto del bucket event-photos. */
export function getEventPhotoUrl(storagePath: string): string | null {
  if (!supabaseUrl) return null
  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${PHOTO_BUCKET}/${encodedPath}`
}

/** Extension del fichero guardado en Storage (jpg por defecto). */
export function getPhotoExtension(storagePath: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(storagePath)
  return match ? match[1].toLowerCase() : 'jpg'
}

/** Nombre legible al descargar una foto suelta. */
export function getPhotoDownloadFilename(photo: GalleryPhoto): string {
  const shortId = photo.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'foto'
  return `${weddingConfig.calendar.filenamePrefix}-${shortId}.${getPhotoExtension(photo.storagePath)}`
}

/**
 * URL de descarga de una foto: el parametro `download` de Supabase Storage
 * envia Content-Disposition attachment con el nombre indicado.
 */
export function getEventPhotoDownloadUrl(storagePath: string, filename: string): string | null {
  const url = getEventPhotoUrl(storagePath)
  return url ? `${url}?download=${encodeURIComponent(filename)}` : null
}

/** Los formatos permitidos en el bucket son JPEG, PNG, WebP, HEIC y HEIF. */
export function normalizeImageMime(type: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (type === 'image/png') return 'image/png'
  if (type === 'image/webp') return 'image/webp'
  return 'image/jpeg'
}

export function extensionForMime(mimeType: string): 'jpg' | 'png' | 'webp' {
  if (mimeType === 'image/png') return 'png'
  if (mimeType === 'image/webp') return 'webp'
  return 'jpg'
}

export function createPhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Lee las dimensiones reales de una imagen ya comprimida. */
export function readImageDimensions(blob: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({
        width: image.naturalWidth || image.width,
        height: image.naturalHeight || image.height,
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image_decode_failed'))
    }
    image.src = url
  })
}
