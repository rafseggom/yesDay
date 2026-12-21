import type { Session } from '@supabase/supabase-js'
import {
  Armchair,
  Bus,
  ExternalLink,
  Images,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Music,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { VIEW_PUBLIC_HREF } from '@/hooks/useAdminEntry'
import { cn } from '@/lib/cn'
import type {
  BusRowDb,
  DishRowDb,
  GuestRowDb,
  MenuRowDb,
  SongSuggestionRowDb,
  TableRowDb,
  TimeCapsuleMessageRowDb,
  WeddingConfigRowDb,
} from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { isSpotifyCallbackUrl } from '@/lib/spotifyAdmin'
import { AppearanceTab } from '@/components/admin/AppearanceTab'
import { BusesTab } from '@/components/admin/BusesTab'
import { CapsuleTab } from '@/components/admin/CapsuleTab'
import type { CapsuleState } from '@/components/admin/CapsuleTab'
import { DashboardTab } from '@/components/admin/DashboardTab'
import { GalleryTab } from '@/components/admin/GalleryTab'
import { GuestsTab } from '@/components/admin/GuestsTab'
import { MenusTab } from '@/components/admin/MenusTab'
import { SettingsTab } from '@/components/admin/SettingsTab'
import { SongsTab } from '@/components/admin/SongsTab'
import { TablesTab } from '@/components/admin/TablesTab'

const { admin, couple, site, common } = weddingConfig

type AdminTab =
  | 'dashboard'
  | 'guests'
  | 'menus'
  | 'buses'
  | 'tables'
  | 'songs'
  | 'gallery'
  | 'capsule'
  | 'settings'
  | 'appearance'

const TABS: Array<{ id: AdminTab; label: string; icon: LucideIcon }> = [
  { id: 'dashboard', label: admin.nav.dashboard, icon: LayoutDashboard },
  { id: 'guests', label: admin.nav.guests, icon: Users },
  { id: 'menus', label: admin.nav.menus, icon: UtensilsCrossed },
  { id: 'buses', label: admin.nav.buses, icon: Bus },
  { id: 'tables', label: admin.nav.tables, icon: Armchair },
  { id: 'songs', label: admin.nav.songs, icon: Music },
  { id: 'gallery', label: admin.nav.gallery, icon: Images },
  { id: 'capsule', label: admin.nav.capsule, icon: LockKeyhole },
  { id: 'settings', label: admin.nav.settings, icon: SlidersHorizontal },
  { id: 'appearance', label: admin.nav.appearance, icon: Palette },
]

const POLL_INTERVAL_MS = 15_000

const EMPTY_CAPSULE: CapsuleState = { status: 'idle', messages: [] }

interface AdminShellProps {
  session: Session
  onSignOut: () => void
}

export function AdminShell({ session, onSignOut }: AdminShellProps) {
  // Si venimos del callback de Spotify (?code=...&state=...), se abre directamente
  // la pestana Canciones, que canjea el codigo y muestra el estado de la conexion.
  const [tab, setTab] = useState<AdminTab>(() => (isSpotifyCallbackUrl() ? 'songs' : 'dashboard'))
  const [guests, setGuests] = useState<GuestRowDb[]>([])
  const [menus, setMenus] = useState<MenuRowDb[]>([])
  const [buses, setBuses] = useState<BusRowDb[]>([])
  const [dishes, setDishes] = useState<DishRowDb[]>([])
  const [tables, setTables] = useState<TableRowDb[]>([])
  const [songs, setSongs] = useState<SongSuggestionRowDb[]>([])
  const [config, setConfig] = useState<WeddingConfigRowDb | null>(null)
  const [capsule, setCapsule] = useState<CapsuleState>(EMPTY_CAPSULE)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const inFlight = useRef(false)

  const loadCore = useCallback(async () => {
    if (!supabase || inFlight.current) return
    inFlight.current = true

    try {
      const [
        guestsResult,
        menusResult,
        busesResult,
        dishesResult,
        tablesResult,
        songsResult,
        configResult,
      ] = await Promise.all([
        supabase.from('guests').select('*').order('full_name', { ascending: true }),
        supabase
          .from('menus')
          .select('*')
          .order('position', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('buses')
          .select('*')
          .order('position', { ascending: true })
          .order('departure_time', { ascending: true }),
        supabase
          .from('dishes')
          .select('*')
          .order('position', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('tables')
          .select('*')
          .order('position', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('song_suggestions')
          .select('*')
          .order('votes_count', { ascending: false })
          .order('created_at', { ascending: true }),
        supabase.from('wedding_config').select('*').eq('id', 1).single(),
      ])

      if (
        guestsResult.error ||
        menusResult.error ||
        busesResult.error ||
        dishesResult.error ||
        tablesResult.error ||
        songsResult.error ||
        configResult.error ||
        !configResult.data
      ) {
        throw new Error('load_failed')
      }

      setGuests((guestsResult.data ?? []) as GuestRowDb[])
      setMenus((menusResult.data ?? []) as MenuRowDb[])
      setBuses((busesResult.data ?? []) as BusRowDb[])
      setDishes((dishesResult.data ?? []) as DishRowDb[])
      setTables((tablesResult.data ?? []) as TableRowDb[])
      setSongs((songsResult.data ?? []) as SongSuggestionRowDb[])
      setConfig(configResult.data as WeddingConfigRowDb)
      setLoadError(false)
    } catch {
      setLoadError(true)
    } finally {
      inFlight.current = false
      setInitialLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Carga inicial y refresco automatico (cada 15 s con la pestana visible,
  // al volver a la pestana y al recuperar el foco de la ventana).
  useEffect(() => {
    // La primera carga se difiere al siguiente tick para no encadenar
    // actualizaciones de estado dentro del propio efecto.
    const initialTimer = window.setTimeout(() => void loadCore(), 0)

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadCore()
    }, POLL_INTERVAL_MS)

    const handleFocus = () => void loadCore()
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void loadCore()
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(interval)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [loadCore])

  const handleRefresh = () => {
    if (refreshing) return
    setRefreshing(true)
    void loadCore()
  }

  const loadCapsule = useCallback(async () => {
    if (!supabase) return
    setCapsule((previous) => ({ ...previous, status: 'loading' }))

    try {
      const { data, error } = await supabase
        .from('time_capsule_messages')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setCapsule({
        status: 'loaded',
        messages: (data ?? []) as TimeCapsuleMessageRowDb[],
      })
    } catch {
      setCapsule((previous) => ({ ...previous, status: 'error' }))
    }
  }, [])

  function selectTab(next: AdminTab) {
    setTab(next)

    if (
      next === 'capsule' &&
      config &&
      Date.now() >= new Date(config.wedding_date).getTime() &&
      capsule.status !== 'loading'
    ) {
      void loadCapsule()
    }
  }

  const email = session.user.email ?? ''

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-[4.25rem] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/favicon.svg"
                alt=""
                width={36}
                height={36}
                className="size-9 shrink-0 rounded-[0.7rem] shadow-soft"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-medium leading-none text-ink">
                  {couple.bride.firstName}{' '}
                  <span className="font-normal italic text-gold">&</span>{' '}
                  {couple.groom.firstName}
                </p>
                <p className="mt-1 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-ink-faint">
                  {site.name} · {admin.header.badge}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {email ? (
                <span className="mr-1 hidden max-w-[13rem] truncate text-xs text-ink-soft xl:inline">
                  {email}
                </span>
              ) : null}
              <Link
                to={VIEW_PUBLIC_HREF}
                className="btn btn-ghost min-h-10 gap-1.5 px-3 text-xs"
                aria-label={admin.header.viewSiteLabel}
              >
                <ExternalLink className="size-4" aria-hidden />
                <span className="hidden sm:inline">{admin.header.viewSiteLabel}</span>
              </Link>
              <button
                type="button"
                className="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-accent hover:text-accent-strong disabled:opacity-60"
                onClick={handleRefresh}
                disabled={refreshing || initialLoading}
                aria-label={refreshing ? admin.header.refreshingLabel : admin.header.refreshLabel}
                title={admin.header.refreshLabel}
              >
                <RefreshCw
                  className={cn('size-4', refreshing && 'animate-spin')}
                  aria-hidden
                />
              </button>
              <button
                type="button"
                className="btn btn-ghost min-h-10 gap-1.5 px-3 text-xs"
                onClick={onSignOut}
                aria-label={admin.header.logoutLabel}
              >
                <LogOut className="size-4" aria-hidden />
                <span className="hidden sm:inline">{admin.header.logoutLabel}</span>
              </button>
            </div>
          </div>

          <nav aria-label={admin.nav.label} className="-mx-1 flex flex-wrap gap-1.5 pb-3">
            {TABS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => selectTab(item.id)}
                  className={cn(
                    'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4',
                    active
                      ? 'bg-accent text-on-accent shadow-soft'
                      : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.7} aria-hidden />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {initialLoading ? (
          <div
            role="status"
            className="card flex items-center justify-center gap-2.5 p-10 text-sm text-ink-soft"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {admin.states.loading}
          </div>
        ) : loadError && !config ? (
          <div className="card mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
            <p role="alert" className="text-sm leading-relaxed text-ink-soft">
              {admin.states.loadError}
            </p>
            <button
              type="button"
              className="btn btn-primary min-h-11"
              onClick={handleRefresh}
            >
              {common.retry}
            </button>
          </div>
        ) : config ? (
          <>
            {loadError ? (
              <p
                role="alert"
                className="mb-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
              >
                {admin.states.loadError}
              </p>
            ) : null}

            {tab === 'dashboard' ? (
              <DashboardTab guests={guests} menus={menus} buses={buses} songs={songs} tables={tables} />
            ) : tab === 'guests' ? (
              <GuestsTab guests={guests} menus={menus} buses={buses} onRefresh={loadCore} />
            ) : tab === 'menus' ? (
              <MenusTab
                menus={menus}
                dishes={dishes}
                guests={guests}
                onRefresh={loadCore}
              />
            ) : tab === 'buses' ? (
              <BusesTab buses={buses} guests={guests} onRefresh={loadCore} />
            ) : tab === 'tables' ? (
              <TablesTab guests={guests} tables={tables} onRefresh={loadCore} />
            ) : tab === 'songs' ? (
              <SongsTab songs={songs} onRefresh={loadCore} />
            ) : tab === 'gallery' ? (
              <GalleryTab galleryEnabled={config.gallery_enabled} />
            ) : tab === 'capsule' ? (
              <CapsuleTab
                weddingDateISO={config.wedding_date}
                state={capsule}
                onLoad={() => void loadCapsule()}
              />
            ) : tab === 'settings' ? (
              <SettingsTab config={config} onUpdated={setConfig} />
            ) : (
              <AppearanceTab config={config} onUpdated={setConfig} />
            )}
          </>
        ) : null}
      </main>
    </div>
  )
}
