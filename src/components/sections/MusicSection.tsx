import { CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { useIsVisible } from '@/hooks/useIsVisible'
import { cn } from '@/lib/cn'
import { getVoterToken, loadVotedSongIds, saveVotedSongIds } from '@/lib/music'
import type { Song } from '@/lib/music'
import { SECTION_IDS } from '@/lib/sections'
import type { SpotifyTrack } from '@/lib/spotify'
import { SongList } from '@/components/music/SongList'
import { SongSearch } from '@/components/music/SongSearch'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { music } = weddingConfig

interface Banner {
  kind: 'success' | 'info' | 'error'
  text: string
}

function sortSongs(list: Song[]): Song[] {
  return [...list].sort(
    (a, b) => b.votesCount - a.votesCount || a.createdAt.localeCompare(b.createdAt),
  )
}

export function MusicSection() {
  const [sectionRef, isVisible] = useIsVisible<HTMLElement>()
  const [songs, setSongs] = useState<Song[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const requestedRef = useRef(false)
  const [votedIds, setVotedIds] = useState<Set<string>>(() => loadVotedSongIds())
  const [votingId, setVotingId] = useState<string | null>(null)
  const [banner, setBanner] = useState<Banner | null>(null)

  const loadSongs = useCallback(async () => {
    setLoadError(false)
    try {
      // Carga diferida de supabase-js: la lista se pide al acercarse a la
      // seccion para no competir con el hero en la carga inicial.
      const { supabase } = await import('@/lib/supabase')
      if (!supabase) throw new Error('not_configured')

      const { data, error } = await supabase
        .from('song_suggestions')
        .select(
          'id, spotify_track_id, track_name, artist_names, album_image_url, external_url, votes_count, created_at',
        )
        .order('votes_count', { ascending: false })
        .order('created_at', { ascending: true })

      if (error) throw error

      setSongs(
        (data ?? []).map((row) => ({
          id: row.id,
          spotifyTrackId: row.spotify_track_id,
          trackName: row.track_name,
          artistNames: row.artist_names,
          albumImageUrl: row.album_image_url,
          externalUrl: row.external_url,
          votesCount: row.votes_count,
          createdAt: row.created_at,
        })),
      )
    } catch {
      setLoadError(true)
    }
  }, [])

  useEffect(() => {
    if (!isVisible || requestedRef.current) return
    requestedRef.current = true
    void loadSongs()
  }, [isVisible, loadSongs])

  const existingTrackIds = useMemo(
    () => new Set((songs ?? []).map((song) => song.spotifyTrackId)),
    [songs],
  )

  const handleAdd = useCallback(
    async (track: SpotifyTrack) => {
      setBanner(null)
      try {
        const { supabase } = await import('@/lib/supabase')
        if (!supabase) throw new Error('not_configured')

        const { data, error } = await supabase.rpc('add_song_suggestion', {
          p_spotify_track_id: track.id,
          p_track_name: track.name,
          p_artist_names: track.artists.join(', ') || track.name,
          p_album_name: track.albumName,
          p_album_image_url: track.albumImageUrl,
          p_external_url: track.externalUrl,
          p_duration_ms: track.durationMs,
        })

        if (error) throw error
        const result = data?.[0]

        await loadSongs()

        if (result?.already_exists) {
          setBanner({ kind: 'info', text: music.duplicateHint })
        } else {
          setBanner({ kind: 'success', text: music.addedMessage })
        }
      } catch {
        setBanner({ kind: 'error', text: music.addError })
      }
    },
    [loadSongs],
  )

  const handleVote = useCallback(async (song: Song) => {
    setVotingId(song.id)
    setBanner(null)

    try {
      const { supabase } = await import('@/lib/supabase')
      if (!supabase) throw new Error('not_configured')

      const { data, error } = await supabase.rpc('vote_for_song', {
        p_song_id: song.id,
        p_voter_token: getVoterToken(),
      })

      if (error) throw error
      const result = data?.[0]

      if (result) {
        setSongs((current) =>
          current
            ? sortSongs(
                current.map((item) =>
                  item.id === song.id ? { ...item, votesCount: result.votes_count } : item,
                ),
              )
            : current,
        )
      }

      setVotedIds((current) => {
        const next = new Set(current)
        next.add(song.id)
        saveVotedSongIds(next)
        return next
      })
    } catch {
      setBanner({ kind: 'error', text: music.voteError })
    } finally {
      setVotingId(null)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.music}
      aria-labelledby="music-title"
      className="section border-y border-line bg-surface"
    >
      <div className="container-page">
        <SectionHeading
          titleId="music-title"
          eyebrow={music.section.eyebrow}
          title={music.section.title}
          description={music.section.description}
        />

        {banner ? (
          <div className="mx-auto mt-6 max-w-4xl">
            <div
              role={banner.kind === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={cn(
                'flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
                banner.kind === 'success' && 'border-success/25 bg-success-soft text-ink',
                banner.kind === 'info' && 'border-accent/25 bg-accent-soft text-ink',
                banner.kind === 'error' && 'border-danger/25 bg-danger-soft text-danger',
              )}
            >
              {banner.kind === 'success' ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              ) : banner.kind === 'info' ? (
                <Info className="mt-0.5 size-4 shrink-0 text-accent-strong" aria-hidden />
              ) : (
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <p>{banner.text}</p>
            </div>
          </div>
        ) : null}

        {/* Columnas con minmax(0, ...) y min-w-0: las canciones con titulos o
            artistas largos deben truncarse dentro de la tarjeta y no ensanchar
            la pista del grid (eso hacia que la pagina desbordara en movil). */}
        <div className="mx-auto mt-9 grid max-w-4xl grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
          <Reveal className="min-w-0">
            <SongSearch existingTrackIds={existingTrackIds} onAdd={handleAdd} />
          </Reveal>

          <Reveal delay={0.08} className="min-w-0">
            <SongList
              songs={songs}
              loadError={loadError}
              votedIds={votedIds}
              votingId={votingId}
              onVote={(song) => void handleVote(song)}
              onRetry={() => void loadSongs()}
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
