import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

/** Parametro de la URL para ver la web publica con sesion de admin sin redirigir. */
export const VIEW_PUBLIC_PARAM = 'vista'
export const VIEW_PUBLIC_VALUE = 'web'
export const VIEW_PUBLIC_HREF = `/?${VIEW_PUBLIC_PARAM}=${VIEW_PUBLIC_VALUE}`

/**
 * Clave donde supabase-js guarda la sesion de administracion. Puede estar
 * fragmentada en claves numeradas cuando el token es muy largo.
 */
const ADMIN_SESSION_KEY = /^sb-.*-auth-token(?:\.\d+)?$/

/** Comprueba si hay indicios de una sesion de admin sin cargar supabase-js. */
function hasStoredAdminSessionHint(): boolean {
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key && ADMIN_SESSION_KEY.test(key)) return true
    }
  } catch {
    // Si el navegador bloquea localStorage se muestra la web publica normal.
  }
  return false
}

/**
 * Al abrir la web publica (tambien desde la PWA) comprueba si existe una
 * sesion de administracion guardada de veces anteriores:
 * - Sin sesion de admin (invitados) no hace nada ni carga supabase-js.
 * - Con sesion valida lleva directamente a /admin.
 * - Con ?vista=web se queda en la web publica (para el enlace "Ver la web").
 */
export function useAdminEntry(): { isAdminViewingPublic: boolean } {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const viewPublic =
    searchParams.get(VIEW_PUBLIC_PARAM) === VIEW_PUBLIC_VALUE
  const [hasSessionHint] = useState(hasStoredAdminSessionHint)
  const [hasAdminSession, setHasAdminSession] = useState(false)

  useEffect(() => {
    if (!hasSessionHint) return

    let active = true
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          // Import diferido: quien no es admin nunca descarga supabase-js.
          const { supabase } = await import('@/lib/supabase')
          if (!supabase) return

          const { data } = await supabase.auth.getSession()
          if (!active) return

          if (data.session) {
            setHasAdminSession(true)
            if (!viewPublic) navigate('/admin', { replace: true })
          }
        } catch {
          // Sesion invalida o caducada: se sigue mostrando la web publica.
        }
      })()
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [hasSessionHint, navigate, viewPublic])

  return { isAdminViewingPublic: hasAdminSession && viewPublic }
}
