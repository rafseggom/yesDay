import {
  CheckCircle2,
  ExternalLink,
  ListMusic,
  LoaderCircle,
  LogIn,
  RefreshCw,
  TriangleAlert,
  Unplug,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { formatTemplate } from '@/lib/format'
import { SPOTIFY_PKCE_TTL_MS, clearSpotifyPkce, loadSpotifyPkce } from '@/lib/spotifyPkce'
import {
  SpotifyAdminError,
  completeSpotifyAuthorization,
  createSpotifyPlaylist,
  describeSpotifyError,
  disconnectSpotify,
  getSpotifyStatus,
  startSpotifyAuthorization,
  syncSpotifyPlaylist,
} from '@/lib/spotifyAdmin'
import type { SpotifyStatus } from '@/lib/spotifyAdmin'

const { admin, common } = weddingConfig
const copy = admin.spotify

type CardStatus = 'loading' | 'ready' | 'error'
type BusyAction = 'connect' | 'exchange' | 'create' | 'sync' | 'disconnect' | null
type Notice = { kind: 'success' | 'error'; text: string }

const DISCONNECTED: SpotifyStatus = {
  connected: false,
  playlistId: null,
  playlistUrl: null,
  updatedAt: null,
}

function errorText(error: unknown): string {
  if (error instanceof SpotifyAdminError) return describeSpotifyError(error.code)
  return copy.errors.generic
}

/**
 * Tarjeta de conexion con Spotify (OAuth Authorization Code + PKCE) y
 * sincronizacion de la playlist. El intercambio de tokens y las llamadas a la
 * Web API se hacen en la Edge Function spotify-playlist.
 */
export function SpotifySyncCard() {
  const [status, setStatus] = useState<CardStatus>('loading')
  const [spotify, setSpotify] = useState<SpotifyStatus>(DISCONNECTED)
  const [busyAction, setBusyAction] = useState<BusyAction>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const startedRef = useRef(false)

  const loadStatus = useCallback(async () => {
    setStatus('loading')
    try {
      const next = await getSpotifyStatus()
      setSpotify(next)
      setStatus('ready')
      return next
    } catch (error) {
      setSpotify(DISCONNECTED)
      setStatus('error')
      setNotice({ kind: 'error', text: errorText(error) })
      return null
    }
  }, [])

  const runInitial = useCallback(async () => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const stateParam = params.get('state')

    if (!code || !stateParam) {
      await loadStatus()
      return
    }

    // Callback de Spotify: se limpia la URL y se valida el state guardado.
    window.history.replaceState({}, '', window.location.pathname)
    const stored = loadSpotifyPkce()

    if (!stored) {
      setNotice({ kind: 'error', text: copy.errors.callbackMissing })
      await loadStatus()
      return
    }
    if (stored.state !== stateParam) {
      clearSpotifyPkce()
      setNotice({ kind: 'error', text: copy.errors.callbackState })
      await loadStatus()
      return
    }
    if (Date.now() - stored.createdAt > SPOTIFY_PKCE_TTL_MS) {
      clearSpotifyPkce()
      setNotice({ kind: 'error', text: copy.errors.callbackMissing })
      await loadStatus()
      return
    }

    setBusyAction('exchange')
    try {
      const connected = await completeSpotifyAuthorization(code, stored.verifier)
      setSpotify(connected)
      setStatus('ready')
      setNotice({ kind: 'success', text: copy.callbackSuccessMessage })
    } catch (error) {
      clearSpotifyPkce()
      setNotice({ kind: 'error', text: errorText(error) })
      await loadStatus()
    } finally {
      setBusyAction(null)
    }
  }, [loadStatus])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (startedRef.current) return
      startedRef.current = true
      void runInitial()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [runInitial])

  async function handleConnect() {
    if (busyAction) return
    setNotice(null)
    setBusyAction('connect')
    try {
      // Si todo va bien, esta llamada navega a accounts.spotify.com.
      await startSpotifyAuthorization()
    } catch (error) {
      setBusyAction(null)
      setNotice({ kind: 'error', text: errorText(error) })
    }
  }

  async function handleCreate() {
    if (busyAction) return
    setNotice(null)
    setBusyAction('create')
    try {
      const result = await createSpotifyPlaylist()
      setSpotify((previous) => ({
        ...previous,
        connected: true,
        playlistId: result.playlistId,
        playlistUrl: result.playlistUrl,
      }))
      setStatus('ready')
      setNotice({
        kind: 'success',
        text: formatTemplate(copy.createPlaylistSuccess, { count: result.count }),
      })
    } catch (error) {
      if (error instanceof SpotifyAdminError && error.code === 'not_connected') {
        await loadStatus()
      }
      setNotice({ kind: 'error', text: errorText(error) })
    } finally {
      setBusyAction(null)
    }
  }

  async function handleSync() {
    if (busyAction) return
    setNotice(null)
    setBusyAction('sync')
    try {
      const result = await syncSpotifyPlaylist()
      setSpotify((previous) => ({
        ...previous,
        connected: true,
        playlistId: result.playlistId,
        playlistUrl: result.playlistUrl,
      }))
      setNotice({
        kind: 'success',
        text: formatTemplate(copy.syncSuccess, { count: result.count }),
      })
    } catch (error) {
      if (error instanceof SpotifyAdminError && error.code === 'not_connected') {
        await loadStatus()
      } else if (
        error instanceof SpotifyAdminError &&
        (error.code === 'generic' || error.code === 'spotify_error')
      ) {
        setNotice({ kind: 'error', text: copy.errors.syncFailed })
        return
      }
      setNotice({ kind: 'error', text: errorText(error) })
    } finally {
      setBusyAction(null)
    }
  }

  async function handleDisconnect() {
    if (busyAction) return
    setConfirmDisconnect(false)
    setNotice(null)
    setBusyAction('disconnect')
    try {
      await disconnectSpotify()
      setSpotify(DISCONNECTED)
      setStatus('ready')
      setNotice({ kind: 'success', text: copy.disconnectedMessage })
    } catch (error) {
      setNotice({ kind: 'error', text: errorText(error) })
    } finally {
      setBusyAction(null)
    }
  }

  function handleRetry() {
    setNotice(null)
    void loadStatus()
  }

  const anyBusy = busyAction !== null
  const connected = status === 'ready' && spotify.connected

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="spotify-sync-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <ListMusic className="size-[1.1rem]" strokeWidth={1.6} aria-hidden />
          </span>
          <div>
            <h3
              id="spotify-sync-title"
              className="font-display text-2xl font-medium leading-tight text-ink"
            >
              {copy.title}
            </h3>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {copy.description}
            </p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.68rem] font-medium',
            connected ? 'bg-success-soft text-success' : 'bg-surface-muted text-ink-soft',
          )}
        >
          {status === 'loading' ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <span
              aria-hidden
              className={cn('size-2 rounded-full', connected ? 'bg-success' : 'bg-ink-faint')}
            />
          )}
          {status === 'loading'
            ? common.loading
            : connected
              ? copy.connectedLabel
              : copy.notConnectedLabel}
        </span>
      </div>

      {notice ? (
        <p
          role={notice.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={cn(
            'mt-4 flex items-start gap-2.5 rounded-field border px-4 py-3 text-sm leading-relaxed',
            notice.kind === 'success'
              ? 'border-success/25 bg-success-soft text-ink'
              : 'border-danger/25 bg-danger-soft text-danger',
          )}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <span>{notice.text}</span>
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        {status === 'loading' && busyAction !== 'exchange' ? (
          <p role="status" className="flex items-center gap-2.5 text-sm text-ink-soft">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {common.loading}
          </p>
        ) : status === 'error' ? (
          <button type="button" className="btn btn-secondary min-h-11 text-xs" onClick={handleRetry}>
            <RefreshCw className="size-4" aria-hidden />
            {common.retry}
          </button>
        ) : connected ? (
          <>
            <button
              type="button"
              className="btn btn-primary min-h-11"
              onClick={() => void handleCreate()}
              disabled={anyBusy}
            >
              {busyAction === 'create' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <ListMusic className="size-4" aria-hidden />
              )}
              {busyAction === 'create' ? copy.creatingPlaylistLabel : copy.createPlaylistLabel}
            </button>

            {spotify.playlistId ? (
              <button
                type="button"
                className="btn btn-secondary min-h-11"
                onClick={() => void handleSync()}
                disabled={anyBusy}
              >
                {busyAction === 'sync' ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <RefreshCw className="size-4" aria-hidden />
                )}
                {busyAction === 'sync' ? copy.syncingLabel : copy.syncLabel}
              </button>
            ) : null}

            {spotify.playlistUrl ? (
              <a
                href={spotify.playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost min-h-11 text-xs"
              >
                <ExternalLink className="size-4" aria-hidden />
                {copy.openPlaylistLabel}
              </a>
            ) : null}

            <button
              type="button"
              className="btn btn-ghost min-h-11 text-xs text-ink-soft hover:text-danger sm:ml-auto"
              onClick={() => setConfirmDisconnect(true)}
              disabled={anyBusy}
            >
              {busyAction === 'disconnect' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Unplug className="size-4" aria-hidden />
              )}
              {copy.disconnectLabel}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary min-h-11"
            onClick={() => void handleConnect()}
            disabled={anyBusy}
          >
            {busyAction === 'connect' ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <LogIn className="size-4" aria-hidden />
            )}
            {busyAction === 'connect' ? copy.connectingLabel : copy.connectLabel}
          </button>
        )}
      </div>

      {connected ? (
        <p className="mt-3 text-xs leading-relaxed text-ink-faint">{copy.playlistHint}</p>
      ) : null}

      {confirmDisconnect ? (
        <div className="fixed inset-x-0 bottom-0 z-50 p-4">
          <div className="card mx-auto flex max-w-xl flex-col gap-4 border-line-strong p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
            <p className="flex-1 text-sm leading-relaxed text-ink">{copy.disconnectConfirm}</p>
            <div className="flex shrink-0 justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-10 px-4 py-2 text-xs"
                onClick={() => setConfirmDisconnect(false)}
                disabled={anyBusy}
              >
                {admin.cancelLabel}
              </button>
              <button
                type="button"
                className="btn btn-primary min-h-10 px-4 py-2 text-xs"
                onClick={() => void handleDisconnect()}
                disabled={anyBusy}
                autoFocus
              >
                {admin.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
