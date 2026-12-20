import { FileDown, Heart, LoaderCircle, Music, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { downloadSongsPdf } from '@/lib/adminPdfs'
import { cn } from '@/lib/cn'
import type { SongSuggestionRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { SongArt } from '@/components/music/SongArt'
import { ConfirmBar } from '@/components/admin/ConfirmBar'
import { SpotifySyncCard } from '@/components/admin/SpotifySyncCard'

const { admin } = weddingConfig
const copy = admin.songs

interface SongsTabProps {
  songs: SongSuggestionRowDb[]
  onRefresh: () => Promise<void>
}

export function SongsTab({ songs, onRefresh }: SongsTabProps) {
  const [busyPdf, setBusyPdf] = useState(false)
  const [pdfError, setPdfError] = useState(false)
  const [confirmSong, setConfirmSong] = useState<SongSuggestionRowDb | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const sorted = useMemo(
    () =>
      [...songs].sort(
        (a, b) => b.votes_count - a.votes_count || a.created_at.localeCompare(b.created_at),
      ),
    [songs],
  )

  async function handlePdf() {
    if (busyPdf) return
    setPdfError(false)
    setBusyPdf(true)
    try {
      await downloadSongsPdf(sorted)
    } catch {
      setPdfError(true)
    } finally {
      setBusyPdf(false)
    }
  }

  async function handleDelete() {
    if (!confirmSong || !supabase || deleting) return
    setDeleting(true)
    const song = confirmSong
    try {
      const { error } = await supabase.from('song_suggestions').delete().eq('id', song.id)
      if (error) throw error
      await onRefresh()
      setBanner({ kind: 'success', text: copy.deletedMessage })
    } catch {
      setBanner({ kind: 'error', text: copy.deleteError })
    } finally {
      setDeleting(false)
      setConfirmSong(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary min-h-11"
          onClick={() => void handlePdf()}
          disabled={busyPdf}
        >
          {busyPdf ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <FileDown className="size-4" aria-hidden />
          )}
          {copy.downloadPdfLabel}
        </button>
      </div>

      <SpotifySyncCard />

      {pdfError ? (
        <p
          role="alert"
          className="rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          {admin.pdf.error}
        </p>
      ) : null}

      {banner ? (
        <p
          role={banner.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'rounded-field border px-4 py-3 text-sm leading-relaxed',
            banner.kind === 'success'
              ? 'border-success/25 bg-success-soft text-ink'
              : 'border-danger/25 bg-danger-soft text-danger',
          )}
        >
          {banner.text}
        </p>
      ) : null}

      <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">
        {formatTemplate(copy.countLabel, { shown: sorted.length })}
      </p>

      {sorted.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Music className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyTitle}</h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">{copy.emptyMessage}</p>
        </div>
      ) : (
        <ol className="space-y-2.5">
          {sorted.map((song, index) => {
            const votesLabel =
              song.votes_count === 1 ? copy.votesSingular : copy.votesPlural

            return (
              <li
                key={song.id}
                className="card flex items-center gap-3 p-3 sm:gap-4 sm:p-4"
              >
                <span
                  aria-hidden
                  className="hidden w-6 shrink-0 text-center font-display text-xl font-medium leading-none text-gold sm:block"
                >
                  {index + 1}
                </span>

                <SongArt src={song.album_image_url} className="size-11" />

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">
                    {song.track_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-soft">{song.artist_names}</p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-accent-strong sm:px-3">
                  <Heart className="size-3.5" fill="currentColor" aria-hidden />
                  <span className="tabular-nums">{song.votes_count}</span>
                  <span className="hidden sm:inline">{votesLabel}</span>
                </span>

                <button
                  type="button"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-danger hover:text-danger"
                  onClick={() => setConfirmSong(song)}
                  aria-label={`${copy.deleteLabel}: ${song.track_name}`}
                  title={copy.deleteLabel}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            )
          })}
        </ol>
      )}

      {confirmSong ? (
        <ConfirmBar
          message={formatTemplate(copy.deleteConfirm, { cancion: confirmSong.track_name })}
          busy={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmSong(null)}
        />
      ) : null}
    </div>
  )
}
