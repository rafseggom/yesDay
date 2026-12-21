import { CalendarClock, LoaderCircle, LogOut } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { PublicBusesStatus } from '@/hooks/usePublicBuses'
import type { PublicBus } from '@/lib/buses'
import { formatLongDate, getRsvpDeadline } from '@/lib/dates'
import { fetchMenus } from '@/lib/menus'
import type { MenuWithDishes } from '@/lib/menus'
import {
  RsvpApiError,
  clearRsvpSession,
  loadRsvpSession,
  rsvpGet,
  saveRsvpSession,
  type RsvpGuest,
  type RsvpLoginResult,
  type RsvpSession,
} from '@/lib/rsvp'
import { SECTION_IDS } from '@/lib/sections'
import { RsvpAuthCard } from '@/components/rsvp/RsvpAuthCard'
import { RsvpForm } from '@/components/rsvp/RsvpForm'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { rsvp, common } = weddingConfig

interface RsvpSectionProps {
  buses: PublicBus[]
  busesStatus: PublicBusesStatus
  onReloadBuses: () => Promise<void>
}

export function RsvpSection({ buses, busesStatus, onReloadBuses }: RsvpSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const [restoring, setRestoring] = useState(() => loadRsvpSession() !== null)
  const [session, setSession] = useState<RsvpSession | null>(null)
  const [guest, setGuest] = useState<RsvpGuest | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [menus, setMenus] = useState<MenuWithDishes[]>([])
  const [menusStatus, setMenusStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  const loadMenus = useCallback(async () => {
    setMenusStatus('loading')
    try {
      const list = await fetchMenus()
      setMenus(list)
      setMenusStatus('ready')
    } catch {
      setMenusStatus('error')
    }
  }, [])

  useEffect(() => {
    // Igual que en el panel: se difiere al siguiente tick para no encadenar
    // actualizaciones de estado dentro del propio efecto.
    const initialTimer = window.setTimeout(() => void loadMenus(), 0)
    return () => window.clearTimeout(initialTimer)
  }, [loadMenus])

  useEffect(() => {
    const stored = loadRsvpSession()
    // Sin sesion guardada restoring ya arranca en false (estado inicial).
    if (!stored) return

    let cancelled = false
    rsvpGet(stored.token)
      .then(({ guest: loaded }) => {
        if (cancelled) return
        setSession(stored)
        setGuest(loaded)
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        clearRsvpSession()
        if (
          caught instanceof RsvpApiError &&
          (caught.code === 'session_expired' || caught.code === 'invalid_credentials')
        ) {
          setNotice(rsvp.auth.errors.sessionExpired)
        }
      })
      .finally(() => {
        if (!cancelled) setRestoring(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  function handleAuthenticated(result: RsvpLoginResult) {
    const stored: RsvpSession = { token: result.token, expiresAt: result.expiresAt }
    saveRsvpSession(stored)
    setSession(stored)
    setGuest(result.guest)
    setNotice(null)
  }

  function handleLogout() {
    clearRsvpSession()
    setSession(null)
    setGuest(null)
    setNotice(null)
  }

  function handleSessionExpired() {
    clearRsvpSession()
    setSession(null)
    setGuest(null)
    setNotice(rsvp.auth.errors.sessionExpired)

    // El formulario es mucho mas alto que la tarjeta de acceso: al encoger,
    // se vuelve a la seccion para que el aviso quede a la vista.
    window.requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      sectionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    })
  }

  function handleSaved(updated: RsvpGuest) {
    setGuest(updated)
    // Refresca plazas de autobús y menús tras guardar la confirmación.
    void onReloadBuses()
  }

  return (
    <section
      ref={sectionRef}
      id={SECTION_IDS.rsvp}
      aria-labelledby="rsvp-title"
      className="section"
    >
      <div className="container-page">
        <SectionHeading
          titleId="rsvp-title"
          eyebrow={rsvp.section.eyebrow}
          title={rsvp.section.title}
          description={rsvp.section.description}
        />

        <Reveal className="mx-auto mt-6 flex max-w-2xl flex-col items-center gap-2 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-soft/60 px-4 py-1.5 text-xs font-medium tracking-wide text-ink">
            <CalendarClock className="size-4 shrink-0 text-gold" aria-hidden />
            <span>
              {rsvp.deadlinePrefix}{' '}
              <strong className="font-semibold">
                {formatLongDate(getRsvpDeadline(), { capitalize: false })}
              </strong>
            </span>
          </p>
          <p className="text-xs leading-relaxed text-ink-faint">{rsvp.deadlineNote}</p>
        </Reveal>

        <Reveal delay={0.08} className="mx-auto mt-8 max-w-2xl">
          {restoring ? (
            <div
              role="status"
              className="card flex items-center justify-center gap-2.5 p-8 text-sm text-ink-soft"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {common.loading}
            </div>
          ) : session && guest ? (
            <div className="card p-6 sm:p-8">
              <div className="border-b border-line pb-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">{rsvp.auth.greeting}</p>
                    <h3 className="mt-1.5 font-display text-2xl font-medium leading-tight text-ink sm:text-[1.75rem]">
                      {guest.fullName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost min-h-10 px-3 text-xs"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-4" aria-hidden />
                    {rsvp.auth.logoutLabel}
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <RsvpForm
                  key={guest.id}
                  token={session.token}
                  guest={guest}
                  menus={menus}
                  menusStatus={menusStatus}
                  buses={buses}
                  busesStatus={busesStatus}
                  onRetryMenus={() => void loadMenus()}
                  onRetryBuses={() => void onReloadBuses()}
                  onSaved={handleSaved}
                  onSessionExpired={handleSessionExpired}
                />
              </div>
            </div>
          ) : (
            <RsvpAuthCard notice={notice} onAuthenticated={handleAuthenticated} />
          )}
        </Reveal>
      </div>
    </section>
  )
}
