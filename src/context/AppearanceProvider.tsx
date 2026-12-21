import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { AppearanceContext } from '@/context/appearanceContext'
import {
  DEFAULT_APPEARANCE,
  applyAppearanceToRoot,
  clearAppearanceFromRoot,
  fetchPublicAppearance,
} from '@/lib/appearance'
import type { AppearanceSettings } from '@/lib/appearance'

interface AppearanceProviderProps {
  children: ReactNode
}

/**
 * Carga la apariencia pública de wedding_config, aplica las variables CSS y
 * las fuentes al documento y las limpia al salir de la web pública. Se monta
 * solo en HomePage para no afectar al panel de administración.
 */
export function AppearanceProvider({ children }: AppearanceProviderProps) {
  const [appearance, setAppearance] = useState<AppearanceSettings>(DEFAULT_APPEARANCE)

  useEffect(() => {
    let active = true
    applyAppearanceToRoot(DEFAULT_APPEARANCE)

    fetchPublicAppearance()
      .then((loaded) => {
        if (!active) return
        setAppearance(loaded)
        applyAppearanceToRoot(loaded)
      })
      .catch(() => {
        // Si falla la red se mantiene la apariencia por defecto.
      })

    return () => {
      active = false
      clearAppearanceFromRoot()
    }
  }, [])

  return <AppearanceContext.Provider value={appearance}>{children}</AppearanceContext.Provider>
}
