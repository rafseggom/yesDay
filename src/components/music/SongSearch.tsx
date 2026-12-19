import { Check, LoaderCircle, Plus, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { searchSpotifyTracks } from '@/lib/spotify'
import type { SpotifyTrack } from '@/lib/spotify'
import { SongArt } from '@/components/music/SongArt'

const { music, common } = weddingConfig

const MIN_QUERY_LENGTH = 3
const DEBOUNCE_MS = 350

type SearchResult =
  | { query: string; status: 'done'; tracks: SpotifyTrack[] }
  | { query: string; status: 'error' }

interface SongSearchProps {
  existingTrackIds: Set<string>
  onAdd: (track: SpotifyTrack) => Promise<void>
}

export function SongSearch({ existingTrackIds, onAdd }: SongSearchProps) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [retryTick, setRetryTick] = useState(0)

  const trimmedQuery = query.trim()
  const isQueryValid = trimmedQuery.length >= MIN_QUERY_LENGTH
  const queryKey = `${trimmedQuery}|${retryTick}`

  useEffect(() => {
    if (trimmedQuery.length < MIN_QUERY_LENGTH) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchSpotifyTracks(trimmedQuery, controller.signal)
        .then((tracks) => {
          if (controller.signal.aborted) return
          setResult({ query: trimmedQuery, status: 'done', tracks })
          setPendingKey(null)
        })
        .catch(() => {
          if (controller.signal.aborted) return
          setResult({ query: trimmedQuery, status: 'error' })
          setPendingKey(null)
        })
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmedQuery, retryTick])

  // Estados derivados en render: sin setState sincrono dentro del efecto.
  const currentResult = isQueryValid && result?.query === trimmedQuery ? result : null
  const searching = isQueryValid && (currentResult === null || pendingKey === queryKey)
  const tracks = currentResult?.status === 'done' ? currentResult.tracks : []
  const showResults = !searching && currentResult?.status === 'done' && tracks.length > 0
  const showError = !searching && currentResult?.status === 'error'
  const showNoResults = !searching && currentResult?.status === 'done' && tracks.length === 0

  async function handleAdd(track: SpotifyTrack) {
    if (addingId) return
    setAddingId(track.id)
    try {
      await onAdd(track)
    } finally {
      setAddingId(null)
    }
  }

  function handleRetry() {
    if (!isQueryValid) return
    setPendingKey(`${trimmedQuery}|${retryTick + 1}`)
    setRetryTick((tick) => tick + 1)
  }

  return (
    <div className="card p-5 sm:p-6">
      <div>
        <label htmlFor="music-search" className="field-label">
          {music.searchLabel}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            id="music-search"
            name="music-search"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            placeholder={music.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="field-input pl-10 pr-11"
            aria-describedby="music-search-hint"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={music.clearSearchLabel}
              className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <p id="music-search-hint" className="field-hint">
          {music.searchHint}
        </p>
      </div>

      <div className="mt-4">
        <div aria-live="polite">
          {searching ? (
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {music.searchingLabel}
            </p>
          ) : null}

          {showError ? (
            <div className="flex flex-wrap items-center gap-3">
              <p role="alert" className="text-sm leading-relaxed text-ink-soft">
                {music.searchError}
              </p>
              <button
                type="button"
                className="btn btn-secondary min-h-9 px-4 py-1.5 text-xs"
                onClick={handleRetry}
              >
                {common.retry}
              </button>
            </div>
          ) : null}

          {showNoResults ? (
            <p className="text-sm leading-relaxed text-ink-soft">{music.noResults}</p>
          ) : null}
        </div>

        {showResults ? (
          <ul aria-label={music.searchResultsLabel} className="space-y-2">
            {tracks.map((track) => {
              const already = existingTrackIds.has(track.id)
              const adding = addingId === track.id

              return (
                <li
                  key={track.id}
                  className="flex items-center gap-3 rounded-field border border-line bg-bg/60 p-2.5"
                >
                  <SongArt src={track.albumImageUrl} className="size-11" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">
                      {track.name}
                    </p>
                    <p className="truncate text-xs text-ink-soft">{track.artists.join(', ')}</p>
                  </div>
                  <button
                    type="button"
                    className={cn(
                      'btn min-h-9 shrink-0 gap-1.5 px-3.5 py-1.5 text-xs disabled:opacity-100',
                      already
                        ? 'cursor-default border border-accent/30 bg-accent-soft text-accent-strong'
                        : 'btn-secondary',
                    )}
                    disabled={already || adding || addingId !== null}
                    onClick={() => void handleAdd(track)}
                    aria-label={`${already ? music.alreadyAddedLabel : music.addLabel}: ${track.name}`}
                  >
                    {already ? (
                      <Check className="size-3.5" aria-hidden />
                    ) : adding ? (
                      <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                    ) : (
                      <Plus className="size-3.5" aria-hidden />
                    )}
                    {already ? music.alreadyAddedLabel : adding ? music.addingLabel : music.addLabel}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
