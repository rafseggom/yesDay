import { weddingConfig } from '@/config/weddingConfig'
import { getEventPhotoUrl } from '@/lib/gallery'
import type { GalleryPhoto } from '@/lib/gallery'

const { calendar } = weddingConfig

export const ADMIN_PHOTOS_PAGE_SIZE = 24
const ZIP_CONCURRENCY = 4
const CHUNK_SIZE = 100

export interface ZipProgress {
  phase: 'fetching' | 'zipping'
  done: number
  total: number
  percent: number
}

export interface ZipResult {
  count: number
  failed: number
  blob: Blob | null
}

export function photoExtension(storagePath: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(storagePath)
  return match ? match[1].toLowerCase() : 'jpg'
}

/** Nombre legible dentro del ZIP: foto-001.jpg, foto-002.jpg... */
export function zipEntryName(index: number, photo: GalleryPhoto): string {
  return `foto-${String(index + 1).padStart(3, '0')}.${photoExtension(photo.storagePath)}`
}

export function getPhotosZipFilename(): string {
  return `${calendar.filenamePrefix}-fotos.zip`
}

export function sortPhotosOldestFirst(photos: GalleryPhoto[]): GalleryPhoto[] {
  return [...photos].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/**
 * Descarga las fotos (4 en paralelo) y las empaqueta en un ZIP. Se usa
 * compresion STORE porque JPEG/PNG/WebP ya vienen comprimidos: el ZIP se
 * genera mucho mas rapido y ocupa practicamente lo mismo.
 */
export async function buildPhotosZip(
  photos: GalleryPhoto[],
  onProgress: (progress: ZipProgress) => void,
): Promise<ZipResult> {
  const { default: JSZip } = await import('jszip')
  const sorted = sortPhotosOldestFirst(photos)
  const total = sorted.length
  let done = 0
  let failed = 0
  const buffers = new Array<ArrayBuffer | null>(total).fill(null)
  let cursor = 0

  onProgress({ phase: 'fetching', done: 0, total, percent: 0 })

  async function worker() {
    while (true) {
      const index = cursor
      cursor += 1
      if (index >= total) return

      try {
        const url = getEventPhotoUrl(sorted[index].storagePath)
        if (!url) throw new Error('photo_url')
        const response = await fetch(url)
        if (!response.ok) throw new Error('photo_fetch')
        buffers[index] = await response.arrayBuffer()
      } catch {
        failed += 1
      }

      done += 1
      onProgress({ phase: 'fetching', done, total, percent: 0 })
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(ZIP_CONCURRENCY, Math.max(total, 1)) }, () => worker()),
  )

  const zip = new JSZip()
  let added = 0
  for (let index = 0; index < total; index += 1) {
    const buffer = buffers[index]
    if (!buffer) continue
    zip.file(zipEntryName(added, sorted[index]), buffer)
    added += 1
  }

  if (added === 0) return { count: 0, failed, blob: null }

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'STORE' },
    (metadata) => {
      onProgress({
        phase: 'zipping',
        done: total,
        total,
        percent: Math.round(metadata.percent),
      })
    },
  )

  return { count: added, failed, blob }
}

/** Lanza la descarga de un Blob en el navegador con el nombre indicado. */
export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  link.style.display = 'none'

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Divide una lista en bloques (Storage y PostgREST admiten lotes grandes). */
export function chunkItems<T>(items: T[], size: number = CHUNK_SIZE): T[][] {
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }
  return chunks
}
