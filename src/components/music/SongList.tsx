import { Disc3, Heart, LoaderCircle, RefreshCw } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import type { Song } from '@/lib/music'
import { SongArt } from '@/components/music/SongArt'

const { music, common } = weddingConfig

interface SongListProps {
  /** null mientras la lista aun no ha cargado. */
  songs: Song[] | null
  loadError: boolean
  votedIds: Set<string>
  votingId: string | null
  onVote: (song: Song) => void
  onRetry: () => void
}

export function SongList({
  songs,
  loadError,
  votedIds,
  votingId,
  onVote,
  onRetry,
}: SongListProps) {
  return (
    <div className="card p-5 sm:p-6">
      <h3 className="font-display text-2xl font-medium leading-tight text-ink">
        {music.playlistTitle}
      </h3>

      {loadError ? (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-field border border-dashed border-line-strong bg-bg/60 px-5 py-7 text-center">
          <p role="alert" className="text-sm leading-relaxed text-ink-soft">
            {music.playlistError}
          </p>
          <button
            type="button"
            className="btn btn-secondary min-h-10 px-5 py-2 text-xs"
            onClick={onRetry}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            {common.retry}
          </button>
        </div>
      ) : songs === null ? (
        <p role="status" className="mt-5 flex items-center gap-2.5 py-4 text-sm text-ink-soft">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {music.playlistLoading}
        </p>
      ) : songs.length === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-field border border-dashed border-line-strong bg-bg/60 px-5 py-8 text-center">
          <Disc3 className="size-6 text-gold" strokeWidth={1.5} aria-hidden />
          <p className="text-sm leading-relaxed text-ink-soft">{music.playlistEmpty}</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {songs.map((song, index) => {
            const voted = votedIds.has(song.id)
            const voting = votingId === song.id
            const votesLabel = `${song.votesCount} ${
              song.votesCount === 1 ? music.votesSingular : music.votesPlural
            }`

            return (
              <li
                key={song.id}
                className="flex items-center gap-3 rounded-field border border-line bg-bg/60 p-2.5 sm:p-3"
              >
                <span
                  aria-hidden
                  className="w-5 shrink-0 text-center font-display text-lg font-medium leading-none text-gold"
                >
                  {index + 1}
                </span>

                <SongArt src={song.albumImageUrl} className="size-11" />

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">
                    {song.trackName}
                  </p>
                  <p className="truncate text-xs text-ink-soft">{song.artistNames}</p>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-1">
                  <button
                    type="button"
                    disabled={voted || votingId !== null}
                    onClick={() => onVote(song)}
                    aria-label={`${voted ? music.votedLabel : music.voteLabel}: ${song.trackName}`}
                    className={cn(
                      'btn min-h-9 gap-1.5 px-3.5 py-1.5 text-xs disabled:opacity-100',
                      voted
                        ? 'cursor-default border border-accent/30 bg-accent-soft text-accent-strong'
                        : 'btn-secondary',
                    )}
                  >
                    {voting ? (
                      <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                    ) : (
                      <Heart
                        className="size-3.5"
                        fill={voted ? 'currentColor' : 'none'}
                        aria-hidden
                      />
                    )}
                    {voted ? music.votedLabel : music.voteLabel}
                  </button>
                  <span className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-faint">
                    {votesLabel}
                  </span>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
