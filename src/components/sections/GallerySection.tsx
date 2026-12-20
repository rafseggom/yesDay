import { AnimatePresence, m } from 'framer-motion'
import { Camera, ImagePlus, Images, LoaderCircle, RefreshCw, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { useIsVisible } from '@/hooks/useIsVisible'
import { cn } from '@/lib/cn'
import { formatTemplate } from '@/lib/format'
import {
  GALLERY_PAGE_SIZE,
  PHOTO_BUCKET,
  createPhotoId,
  extensionForMime,
  getEventPhotoUrl,
  normalizeImageMime,
  readImageDimensions,
} from '@/lib/gallery'
import type { GalleryPhoto } from '@/lib/gallery'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { gallery: copy, common } = weddingConfig

/** Tamano objetivo tras comprimir en el movil (el bucket admite hasta 15 MB). */
const MAX_OUTPUT_MB = 1.5

type GalleryStatus = 'idle' | 'loading' | 'ready' | 'error'
type Banner = { kind: 'success' | 'info' | 'error'; text: string }

interface UploadProgress {
  done: number
  total: number
}

interface LightboxState {
  url: string
  alt: string
}

/**
 * Album colaborativo del Modo Dia B. Solo se muestra con gallery_enabled
 * activo. Las fotos se comprimen en el cliente antes de subirlas al bucket
 * publico event-photos y se registran en public.event_photos.
 */
export function GallerySection() {
  const [sectionRef, visible] = useIsVisible<HTMLElement>()
  const [photos, setPhotos] = useState<GalleryPhoto[]>([])
  const [status, setStatus] = useState<GalleryStatus>('idle')
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [uploading, setUploading] = useState<UploadProgress | null>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const requestedRef = useRef(false)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const libraryInputRef = useRef<HTMLInputElement>(null)

  const fetchPage = useCallback(async (offset: number): Promise<GalleryPhoto[]> => {
    const { supabase } = await import('@/lib/supabase')
    if (!supabase) throw new Error('not_configured')

    const { data, error } = await supabase
      .from('event_photos')
      .select('id, storage_path, width, height, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + GALLERY_PAGE_SIZE - 1)

    if (error) throw error

    return (data ?? []).map((row) => ({
      id: row.id,
      storagePath: row.storage_path,
      width: row.width,
      height: row.height,
      createdAt: row.created_at,
    }))
  }, [])

  const loadFirstPage = useCallback(async () => {
    setStatus((previous) => (previous === 'ready' ? previous : 'loading'))
    try {
      const page = await fetchPage(0)
      setPhotos(page)
      setHasMore(page.length === GALLERY_PAGE_SIZE)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [fetchPage])

  // La galeria se carga al acercarse a la seccion (IntersectionObserver).
  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(() => {
      if (requestedRef.current) return
      requestedRef.current = true
      void loadFirstPage()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [visible, loadFirstPage])

  useEffect(() => {
    if (!lightbox) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightbox])

  async function handleLoadMore() {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const page = await fetchPage(photos.length)
      setPhotos((current) => [...current, ...page])
      setHasMore(page.length === GALLERY_PAGE_SIZE)
    } catch {
      setBanner({ kind: 'error', text: common.error })
    } finally {
      setLoadingMore(false)
    }
  }

  async function processFiles(files: File[]) {
    if (uploading || files.length === 0) return
    setBanner(null)

    if (files.length > copy.maxFilesPerUpload) {
      setBanner({
        kind: 'error',
        text: formatTemplate(copy.tooManyFilesLabel, { max: copy.maxFilesPerUpload }),
      })
      return
    }

    setUploading({ done: 0, total: files.length })
    let successCount = 0
    let failedCount = 0

    try {
      const [{ supabase }, { default: imageCompression }] = await Promise.all([
        import('@/lib/supabase'),
        import('browser-image-compression'),
      ])
      if (!supabase) throw new Error('not_configured')

      const folder = new Date().toISOString().slice(0, 10)
      const maxInputBytes = copy.maxSizeMB * 1024 * 1024

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]
        try {
          if (file.size > maxInputBytes) throw new Error('file_too_large')

          // Las fotos de camara (JPEG/HEIC) se convierten a JPEG; PNG y WebP
          // conservan su formato. El resultado siempre es una imagen valida.
          const outputType =
            file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg'

          const compressed = await imageCompression(file, {
            maxSizeMB: MAX_OUTPUT_MB,
            maxWidthOrHeight: 1920,
            useWebWorker: true,
            fileType: outputType,
          })

          const mimeType = normalizeImageMime(compressed.type || outputType)
          const { width, height } = await readImageDimensions(compressed)
          if (
            !Number.isFinite(width) ||
            !Number.isFinite(height) ||
            width < 1 ||
            height < 1 ||
            compressed.size < 1 ||
            compressed.size > 15_728_640
          ) {
            throw new Error('invalid_image')
          }

          const storagePath = `${folder}/${createPhotoId()}.${extensionForMime(mimeType)}`
          const { error: uploadError } = await supabase.storage
            .from(PHOTO_BUCKET)
            .upload(storagePath, compressed, { contentType: mimeType, upsert: false })
          if (uploadError) throw uploadError

          const { error: insertError } = await supabase.from('event_photos').insert({
            storage_path: storagePath,
            width,
            height,
            mime_type: mimeType,
            size_bytes: compressed.size,
          })

          if (insertError) {
            // Si falla el registro, se retira la foto huerfana del bucket.
            try {
              await supabase.storage.from(PHOTO_BUCKET).remove([storagePath])
            } catch {
              // Sin nada mas que hacer: la foto no sera visible en la galeria.
            }
            throw insertError
          }

          successCount += 1
        } catch {
          failedCount += 1
        } finally {
          setUploading({ done: index + 1, total: files.length })
        }
      }
    } catch {
      failedCount = files.length - successCount
    }

    setUploading(null)

    if (successCount > 0) {
      await loadFirstPage()
      setBanner(
        failedCount === 0
          ? { kind: 'success', text: copy.successLabel }
          : { kind: 'info', text: copy.partialErrorLabel },
      )
    } else {
      setBanner({ kind: 'error', text: copy.errorLabel })
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    void processFiles(files)
  }

  const isUploading = uploading !== null

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.gallery}
      aria-labelledby="gallery-title"
      className="section border-y border-line bg-surface"
    >
      <div className="container-page">
        <SectionHeading
          titleId="gallery-title"
          eyebrow={copy.section.eyebrow}
          title={copy.section.title}
          description={copy.section.description}
        />

        <Reveal className="mx-auto mt-9 max-w-3xl sm:mt-10">
          <div className="card p-5 sm:p-6">
            <input
              ref={cameraInputRef}
              type="file"
              accept={copy.acceptedTypes}
              capture={copy.captureMode}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={handleFileChange}
            />
            <input
              ref={libraryInputRef}
              type="file"
              accept={copy.acceptedTypes}
              multiple
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={handleFileChange}
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                className="btn btn-primary min-h-12 flex-1"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Camera className="size-4" aria-hidden />
                )}
                {copy.takePhotoLabel}
              </button>
              <button
                type="button"
                className="btn btn-secondary min-h-12 flex-1"
                onClick={() => libraryInputRef.current?.click()}
                disabled={isUploading}
              >
                <ImagePlus className="size-4" aria-hidden />
                {copy.uploadLabel}
              </button>
            </div>

            <p className="field-hint text-center sm:text-left">{copy.uploadHint}</p>

            {uploading ? (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 flex items-center justify-center gap-2.5 rounded-field bg-surface-muted px-4 py-3 text-sm text-ink-soft sm:justify-start"
              >
                <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                {formatTemplate(copy.uploadingProgressLabel, {
                  done: uploading.done,
                  total: uploading.total,
                })}
              </p>
            ) : null}

            {banner ? (
              <p
                role={banner.kind === 'error' ? 'alert' : 'status'}
                className={cn(
                  'mt-4 rounded-field border px-4 py-3 text-sm leading-relaxed',
                  banner.kind === 'success' && 'border-success/25 bg-success-soft text-ink',
                  banner.kind === 'info' && 'border-gold/30 bg-gold-soft/60 text-ink',
                  banner.kind === 'error' && 'border-danger/25 bg-danger-soft text-danger',
                )}
              >
                {banner.text}
              </p>
            ) : null}
          </div>
        </Reveal>

        <div className="mx-auto mt-8 max-w-4xl sm:mt-10">
          {photos.length > 0 ? (
            <>
              <ul
                aria-label={copy.photosLabel}
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
              >
                {photos.map((photo) => {
                  const url = getEventPhotoUrl(photo.storagePath)
                  if (!url) return null

                  return (
                    <li key={photo.id}>
                      <button
                        type="button"
                        className="group relative block aspect-square w-full overflow-hidden rounded-[1.1rem] border border-line bg-surface-muted shadow-soft"
                        onClick={() => setLightbox({ url, alt: copy.photoAlt })}
                        aria-label={copy.viewPhotoLabel}
                      >
                        <img
                          src={url}
                          alt={copy.photoAlt}
                          width={photo.width}
                          height={photo.height}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition-transform duration-500 ease-elegant group-hover:scale-[1.03]"
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>

              {hasMore ? (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    className="btn btn-secondary min-h-11"
                    onClick={() => void handleLoadMore()}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Images className="size-4" aria-hidden />
                    )}
                    {copy.loadMoreLabel}
                  </button>
                </div>
              ) : null}
            </>
          ) : status === 'error' ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-9 text-center">
              <p role="alert" className="text-sm leading-relaxed text-ink-soft">
                {common.error}
              </p>
              <button
                type="button"
                className="btn btn-secondary min-h-10 text-xs"
                onClick={() => void loadFirstPage()}
              >
                <RefreshCw className="size-3.5" aria-hidden />
                {common.retry}
              </button>
            </div>
          ) : status === 'ready' ? (
            <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line-strong bg-bg/60 px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                <Images className="size-5" strokeWidth={1.6} aria-hidden />
              </span>
              <p className="text-sm leading-relaxed text-ink-soft">{copy.emptyLabel}</p>
            </div>
          ) : (
            <p
              role="status"
              className="flex items-center justify-center gap-2.5 py-6 text-sm text-ink-soft"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {copy.loadingLabel}
            </p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {lightbox ? (
          <m.div
            key="lightbox"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={copy.photoAlt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setLightbox(null)}
          >
            <button
              type="button"
              className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-surface/95 text-ink shadow-card transition-colors hover:bg-surface"
              onClick={() => setLightbox(null)}
              aria-label={copy.closePhotoLabel}
              autoFocus
            >
              <X className="size-5" aria-hidden />
            </button>
            <m.img
              src={lightbox.url}
              alt={lightbox.alt}
              className="max-h-[85dvh] max-w-full rounded-[1.1rem] object-contain shadow-card"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
            />
          </m.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}
