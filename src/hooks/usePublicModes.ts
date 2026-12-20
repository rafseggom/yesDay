import { useEffect, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/env'

const DAY_MS = 24 * 60 * 60 * 1000
const PUBLIC_CONFIG_QUERY =
  'select=wedding_date,day_b_override,day_b_days_before,table_finder_enabled,gallery_enabled&id=eq.1'

type DayBOverrideValue = 'auto' | 'on' | 'off'

interface PublicConfigRow {
  wedding_date: string
  day_b_override: DayBOverrideValue
  day_b_days_before: number
  table_finder_enabled: boolean
  gallery_enabled: boolean
}

export interface PublicModes {
  dayBActive: boolean
  tableFinderEnabled: boolean
  galleryEnabled: boolean
}

/**
 * Lee los modos publicos de wedding_config (columnas publicas por RLS) sin
 * cargar supabase-js. Si la red falla se usan los valores por defecto:
 * Modo Dia B automatico segun weddingConfig y buscador/galeria desactivados.
 */
export function usePublicModes(): PublicModes {
  const [row, setRow] = useState<PublicConfigRow | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let controller: AbortController | null = null

    const load = () => {
      controller?.abort()
      const current = new AbortController()
      controller = current
      const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/wedding_config?${PUBLIC_CONFIG_QUERY}`

      fetch(url, {
        headers: { apikey: supabaseAnonKey, Accept: 'application/json' },
        signal: current.signal,
      })
        .then((response) => (response.ok ? (response.json() as Promise<unknown>) : null))
        .then((payload) => {
          if (current.signal.aborted) return
          const first = Array.isArray(payload)
            ? (payload[0] as Partial<PublicConfigRow> | undefined)
            : undefined
          if (!first || typeof first.wedding_date !== 'string') return

          setRow({
            wedding_date: first.wedding_date,
            day_b_override:
              first.day_b_override === 'on' || first.day_b_override === 'off'
                ? first.day_b_override
                : 'auto',
            day_b_days_before:
              typeof first.day_b_days_before === 'number'
                ? first.day_b_days_before
                : weddingConfig.wedding.dayBDaysBefore,
            table_finder_enabled: first.table_finder_enabled === true,
            gallery_enabled: first.gallery_enabled === true,
          })
        })
        .catch(() => {
          // Si falla la red se mantienen los valores por defecto.
        })
    }

    const initialTimer = window.setTimeout(load, 0)
    const handleFocus = () => load()
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') load()
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.clearTimeout(initialTimer)
      controller?.abort()
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const weddingMs = new Date(row?.wedding_date ?? weddingConfig.wedding.dateISO).getTime()
  const daysBefore = row?.day_b_days_before ?? weddingConfig.wedding.dayBDaysBefore
  const override = row?.day_b_override ?? 'auto'
  const dayBActive =
    override === 'on' ? true : override === 'off' ? false : now >= weddingMs - daysBefore * DAY_MS

  return {
    dayBActive,
    tableFinderEnabled: row?.table_finder_enabled ?? false,
    galleryEnabled: row?.gallery_enabled ?? false,
  }
}
