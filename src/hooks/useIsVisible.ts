import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

/**
 * Devuelve una ref y true en cuanto el elemento entra en pantalla (una sola
 * vez). Se usa para cargar de forma diferida secciones que dependen de red.
 */
export function useIsVisible<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  // Sin IntersectionObserver (navegadores muy antiguos) se considera visible.
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px 0px' },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, visible]
}
