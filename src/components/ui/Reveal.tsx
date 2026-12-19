import { m, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Retardo en segundos para escalonar elementos hermanos. */
  delay?: number
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/**
 * Aparicion muy sutil al entrar en pantalla. Con preferencia de movimiento
 * reducido renderiza el contenido sin animacion.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: EASE, delay }}
    >
      {children}
    </m.div>
  )
}
