import {
  CheckCircle2,
  Download,
  Images,
  LoaderCircle,
  RefreshCw,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import {
  buildPhotosZip,
  chunkItems,
  downloadBlobFile,
  getPhotosZipFilename,
} from '@/lib/photoArchive'
import type { ZipProgress } from '@/lib/photoArchive'
import { formatDateTime } from '@/lib/dates'
import { formatTemplate } from '@/lib/format'
import { PHOTO_BUCKET, getEventPhotoUrl } from '@/lib/gallery'
import type { GalleryPhoto } from '@/lib/gallery'
import { supabase } from '@/lib/supabase'
import { ConfirmBar } from '@/components/admin/ConfirmBar'

const { admin, common, gallery: publicGallery } = weddingConfig
const copy = admin.gallery
const ADMIN_PHOTOS_PAGE_SIZE = 24

type Notice = { kind: 'success' | 'info' | 'error'; text: string }
type BusyState = 'zip-all' | 'zip-selected' | 'delete' | null

interface LightboxState {
  url: string
  alt: string
}

/**
 * Pestana Album del panel: lista todas las fotos (aunque el album este oculto
 * en la web), permite descargarlas en un ZIP (todas o una seleccion) y
 * eliminarlas del bucket event-photos y de public.event_photos.
 */
export function GalleryTab({ galleryEnabled }: { galleryEnabled: boolean }) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([])
  const [totalCount, setTotalCount] = useState<number | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState<BusyState>(null)
  const [zipProgress, setZipProgress] = useState<ZipProgress | null>(null)
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const startedRef = useRef(false)

  const fetchPage = useCallback(
    async (offset: number, limit: number): Promise<GalleryPhoto[]> => {
      if (!supabase) throw new Error('not_configured')
      const { data, error } = await supabase
        .from('event_photos')
        .select('id, storage_path, width, height, created_at')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error

      return (data ?? []).map((row) => ({
        id: row.id,
        storagePath: row.storage_path,
        width: row.width,
        height: row.height,
        createdAt: row.created_at,
      }))
    },
    [],
  )

  const loadFirstPage = useCallback(async () => {
    if (!supabase) {
      setLoadError(true)
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError(false)
    try {
      const [page, countResult] = await Promise.all([
        fetchPage(0, ADMIN_PHOTOS_PAGE_SIZE),
        supabase.from('event_photos').select('id', { count: 'exact', head: true }),
      ])
      setPhotos(page)
      setHasMore(page.length === ADMIN_PHOTOS_PAGE_SIZE)
      setTotalCount(
        typeof countResult.count === 'number' ? countResult.count : page.length,
      )
      setSelectedIds(new Set())
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [fetchPage])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (startedRef.current) return
      startedRef.current = true
      void loadFirstPage()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadFirstPage])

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

  const selectedPhotos = useMemo(
    () => photos.filter((photo) => selectedIds.has(photo.id)),
    [photos, selectedIds],
  )
  const selectedCount = selectedPhotos.length
  const allLoadedSelected = photos.length > 0 && selectedCount === photos.length
  const isBusy = busy !== null
  const photoCount = totalCount ?? photos.length

  async function handleRefresh() {
    if (isBusy) return
    setNotice(null)
    await loadFirstPage()
  }

  async function handleLoadMore() {
    if (loadingMore || isBusy) return
    setLoadingMore(true)
    try {
      const page = await fetchPage(photos.length, ADMIN_PHOTOS_PAGE_SIZE)
      setPhotos((current) => [...current, ...page])
      setHasMore(page.length === ADMIN_PHOTOS_PAGE_SIZE)
    } catch {
      setNotice({ kind: 'error', text: copy.loadError })
    } finally {
      setLoadingMore(false)
    }
  }

  function toggleSelect(photoId: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(photoId)) next.delete(photoId)
      else next.add(photoId)
      return next
    })
  }

  function selectAllLoaded() {
    setSelectedIds(new Set(photos.map((photo) => photo.id)))
  }

  function clearSelection() {
    setSelectedIds(new Set())
  }

  async function fetchAllPhotos(): Promise<GalleryPhoto[]> {
    const all: GalleryPhoto[] = []
    const pageSize = 100
    // Tope de seguridad: 5000 fotos.
    for (let offset = 0; offset < 5000; offset += pageSize) {
      const page = await fetchPage(offset, pageSize)
      all.push(...page)
      if (page.length < pageSize) break
    }
    return all
  }

  async function handleZip(target: 'all' | 'selected') {
    if (isBusy) return
    if (target === 'selected' && selectedCount === 0) return

    setBusy(target === 'all' ? 'zip-all' : 'zip-selected')
    setNotice(null)
    setConfirmIds(null)
    setZipProgress(null)

    try {
      const list = target === 'all' ? await fetchAllPhotos() : selectedPhotos
      if (list.length === 0) {
        setNotice({ kind: 'error', text: copy.zipError })
        return
      }

      const result = await buildPhotosZip(list, setZipProgress)
      if (!result.blob || result.count === 0) {
        setNotice({ kind: 'error', text: copy.zipError })
        return
      }

      downloadBlobFile(result.blob, getPhotosZipFilename())

      if (result.failed > 0) {
        setNotice({
          kind: 'info',
          text: formatTemplate(copy.zipPartialMessage, {
            done: result.count,
            total: result.count + result.failed,
          }),
        })
      } else {
        setNotice({
          kind: 'success',
          text: formatTemplate(copy.zipReadyMessage, { count: result.count }),
        })
      }
    } catch {
      setNotice({ kind: 'error', text: copy.zipError })
    } finally {
      setZipProgress(null)
      setBusy(null)
    }
  }

  async function handleConfirmDelete() {
    if (!confirmIds || confirmIds.length === 0 || !supabase || isBusy) return

    const ids = confirmIds
    setConfirmIds(null)
    setBusy('delete')
    setNotice(null)

    const idSet = new Set(ids)
    const targets = photos.filter((photo) => idSet.has(photo.id))
    let hadError = false

    // Se procesa por lotes: primero se borran los objetos del bucket y, solo
    // si se han borrado, sus filas. Si un lote falla se conserva la fila para
    // no dejar fotos huerfanas en el album y se continua con el resto.
    for (const chunk of chunkItems(targets)) {
      try {
        const { error: storageError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .remove(chunk.map((photo) => photo.storagePath))
        if (storageError) {
          hadError = true
          continue
        }

        const { error: rowError } = await supabase
          .from('event_photos')
          .delete()
          .in(
            'id',
            chunk.map((photo) => photo.id),
          )
        if (rowError) hadError = true
      } catch {
        hadError = true
      }
    }

    if (lightbox && targets.some((photo) => getEventPhotoUrl(photo.storagePath) === lightbox.url)) {
      setLightbox(null)
    }

    await loadFirstPage()

    if (hadError) {
      setNotice({ kind: 'error', text: copy.deleteError })
    } else {
      setNotice({
        kind: 'success',
        text:
          ids.length === 1
            ? copy.deletedOneMessage
            : formatTemplate(copy.deletedManyMessage, { count: ids.length }),
      })
    }

    setBusy(null)
  }

  const confirmMessage = confirmIds
    ? confirmIds.length === 1
      ? copy.deleteOneConfirm
      : formatTemplate(copy.deleteManyConfirm, { count: confirmIds.length })
    : ''

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
          {copy.description}
        </p>
      </div>

      {!galleryEnabled ? (
        <p className="rounded-field border border-gold/30 bg-gold-soft/60 px-4 py-3 text-sm leading-relaxed text-ink">
          {copy.hiddenNotice}
        </p>
      ) : null}

      {notice ? (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={cn(
            'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
            notice.kind === 'success' && 'border-success/25 bg-success-soft text-ink',
            notice.kind === 'info' && 'border-gold/30 bg-gold-soft/60 text-ink',
            notice.kind === 'error' && 'border-danger/25 bg-danger-soft text-danger',
          )}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          ) : (
            <TriangleAlert
              className={cn(
                'mt-0.5 size-4 shrink-0',
                notice.kind === 'info' && 'text-gold',
              )}
              aria-hidden
            />
          )}
          <p>{notice.text}</p>
        </div>
      ) : null}

      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.68rem] font-medium uppercase tracking-[0.16em] text-ink-soft">
            {formatTemplate(copy.countLabel, { count: photoCount })}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary min-h-10 px-4 py-2 text-xs"
              onClick={() => void handleZip('all')}
              disabled={isBusy || loading || photoCount === 0}
            >
              {busy === 'zip-all' ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Download className="size-3.5" aria-hidden />
              )}
              {copy.zipAllLabel}
            </button>

            <button
              type="button"
              className="btn btn-secondary min-h-10 px-4 py-2 text-xs"
              onClick={() => void handleZip('selected')}
              disabled={isBusy || selectedCount === 0}
            >
              {busy === 'zip-selected' ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Download className="size-3.5" aria-hidden />
              )}
              {copy.zipSelectedLabel}
            </button>

            <button
              type="button"
              className="btn btn-secondary min-h-10 px-4 py-2 text-xs text-danger hover:border-danger hover:text-danger"
              onClick={() => setConfirmIds(selectedPhotos.map((photo) => photo.id))}
              disabled={isBusy || selectedCount === 0}
            >
              <Trash2 className="size-3.5" aria-hidden />
              {copy.deleteSelectedLabel}
            </button>

            <button
              type="button"
              className="btn btn-ghost min-h-10 gap-1.5 px-3 py-2 text-xs"
              onClick={() => void handleRefresh()}
              disabled={isBusy || loading}
            >
              <RefreshCw
                className={cn('size-3.5', loading && 'animate-spin')}
                aria-hidden
              />
              {copy.refreshLabel}
            </button>
          </div>
        </div>

        {photos.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="font-medium text-accent-strong underline decoration-accent/30 underline-offset-4 hover:decoration-accent disabled:cursor-not-allowed disabled:text-ink-faint disabled:no-underline"
                onClick={selectAllLoaded}
                disabled={isBusy || loading || allLoadedSelected}
              >
                {copy.selectAllLabel}
              </button>
              {selectedCount > 0 ? (
                <button
                  type="button"
                  className="font-medium text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink disabled:opacity-50"
                  onClick={clearSelection}
                  disabled={isBusy}
                >
                  {copy.clearSelectionLabel}
                </button>
              ) : null}
            </div>
            {selectedCount > 0 ? (
              <p aria-live="polite" className="font-medium text-ink-soft">
                {formatTemplate(copy.selectedCountLabel, { count: selectedCount })}
              </p>
            ) : null}
          </div>
        ) : null}

        {zipProgress ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center gap-2.5 rounded-field bg-surface-muted px-4 py-3 text-sm text-ink-soft"
          >
            <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
            {zipProgress.phase === 'fetching'
              ? formatTemplate(copy.zipFetchingLabel, {
                  done: zipProgress.done,
                  total: zipProgress.total,
                })
              : formatTemplate(copy.zipCompressingLabel, {
                  percent: zipProgress.percent,
                })}
          </p>
        ) : null}

        {busy === 'delete' ? (
          <p
            role="status"
            className="mt-4 flex items-center gap-2.5 rounded-field bg-surface-muted px-4 py-3 text-sm text-ink-soft"
          >
            <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
            {copy.deletingLabel}
          </p>
        ) : null}
      </div>

      {loading && photos.length === 0 ? (
        <div
          role="status"
          className="card flex items-center justify-center gap-2.5 p-10 text-sm text-ink-soft"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {common.loading}
        </div>
      ) : loadError && photos.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-9 text-center">
          <p role="alert" className="text-sm leading-relaxed text-ink-soft">
            {copy.loadError}
          </p>
          <button
            type="button"
            className="btn btn-secondary min-h-10 text-xs"
            onClick={() => void handleRefresh()}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            {common.retry}
          </button>
        </div>
      ) : photos.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Images className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyTitle}</h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">{copy.emptyMessage}</p>
        </div>
      ) : (
        <>
          <ul
            aria-label={publicGallery.photosLabel}
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
          >
            {photos.map((photo) => {
              const url = getEventPhotoUrl(photo.storagePath)
              if (!url) return null
              const selected = selectedIds.has(photo.id)
              const timestamp = formatDateTime(photo.createdAt)

              return (
                <li
                  key={photo.id}
                  className={cn(
                    'relative overflow-hidden rounded-[1.1rem] border border-line bg-surface-muted shadow-soft',
                    selected && 'border-accent ring-2 ring-accent',
                  )}
                >
                  <button
                    type="button"
                    className="group block aspect-square w-full"
                    onClick={() => setLightbox({ url, alt: publicGallery.photoAlt })}
                    aria-label={publicGallery.viewPhotoLabel}
                  >
                    <img
                      src={url}
                      alt={publicGallery.photoAlt}
                      width={photo.width}
                      height={photo.height}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-500 ease-elegant group-hover:scale-[1.03]"
                    />
                  </button>

                  <label className="absolute left-2.5 top-2.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-surface/95 shadow-soft transition-colors hover:bg-surface">
                    <input
                      type="checkbox"
                      className="size-4 accent-accent"
                      checked={selected}
                      disabled={isBusy}
                      onChange={() => toggleSelect(photo.id)}
                      aria-label={`${copy.selectPhotoLabel}: ${timestamp}`}
                    />
                  </label>

                  <button
                    type="button"
                    className="absolute bottom-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-surface/95 text-ink-soft shadow-soft transition-colors hover:bg-surface hover:text-danger disabled:opacity-60"
                    onClick={() => setConfirmIds([photo.id])}
                    disabled={isBusy}
                    aria-label={`${copy.deletePhotoLabel}: ${timestamp}`}
                    title={copy.deletePhotoLabel}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>

          {hasMore ? (
            <div className="text-center">
              <button
                type="button"
                className="btn btn-secondary min-h-11"
                onClick={() => void handleLoadMore()}
                disabled={loadingMore || isBusy}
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
      )}

      {confirmIds ? (
        <ConfirmBar
          message={confirmMessage}
          busy={busy === 'delete'}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setConfirmIds(null)}
        />
      ) : null}

      {lightbox ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={publicGallery.photoAlt}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-surface/95 text-ink shadow-card transition-colors hover:bg-surface"
            onClick={() => setLightbox(null)}
            aria-label={publicGallery.closePhotoLabel}
            autoFocus
          >
            <X className="size-5" aria-hidden />
          </button>
          <img
            src={lightbox.url}
            alt={lightbox.alt}
            className="max-h-[85dvh] max-w-full rounded-[1.1rem] object-contain shadow-card"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  )
}
