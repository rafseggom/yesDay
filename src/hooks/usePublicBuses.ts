import { useCallback, useEffect, useState } from 'react'
import { fetchPublicBuses } from '@/lib/buses'
import type { PublicBus } from '@/lib/buses'

export type PublicBusesStatus = 'loading' | 'ready' | 'error'

export interface PublicBusesState {
  buses: PublicBus[]
  status: PublicBusesStatus
  reload: () => Promise<void>
}

/**
 * Carga los autobuses publicos con sus plazas libres. Se comparte en la home
 * entre FAQ, formulario RSVP y cabecera del Modo Dia B.
 */
export function usePublicBuses(): PublicBusesState {
  const [buses, setBuses] = useState<PublicBus[]>([])
  const [status, setStatus] = useState<PublicBusesStatus>('loading')

  const reload = useCallback(async () => {
    setStatus('loading')
    try {
      const list = await fetchPublicBuses()
      setBuses(list)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const initialTimer = window.setTimeout(() => void reload(), 0)
    return () => window.clearTimeout(initialTimer)
  }, [reload])

  return { buses, status, reload }
}
