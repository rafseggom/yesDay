import { useEffect, useState } from 'react'

export interface CountdownValue {
  days: number
  hours: number
  minutes: number
  seconds: number
  isFinished: boolean
}

const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

function computeCountdown(targetMs: number, nowMs: number): CountdownValue {
  const remaining = Math.max(0, targetMs - nowMs)

  return {
    days: Math.floor(remaining / DAY_MS),
    hours: Math.floor((remaining % DAY_MS) / HOUR_MS),
    minutes: Math.floor((remaining % HOUR_MS) / MINUTE_MS),
    seconds: Math.floor((remaining % MINUTE_MS) / SECOND_MS),
    isFinished: remaining === 0,
  }
}

/** Cuenta atras en vivo (se actualiza cada segundo) hasta la fecha indicada. */
export function useCountdown(targetDate: Date): CountdownValue {
  const targetMs = targetDate.getTime()
  const [value, setValue] = useState<CountdownValue>(() =>
    computeCountdown(targetMs, Date.now()),
  )

  useEffect(() => {
    let timerId: number | undefined

    const tick = () => {
      const next = computeCountdown(targetMs, Date.now())
      setValue((previous) =>
        previous.isFinished && next.isFinished && previous.days === next.days ? previous : next,
      )

      if (next.isFinished && timerId !== undefined) {
        window.clearInterval(timerId)
        timerId = undefined
      }
    }

    tick()

    // Si la fecha objetivo ya paso no se crea ningun intervalo.
    if (Date.now() < targetMs) {
      timerId = window.setInterval(tick, SECOND_MS)
    }

    return () => {
      if (timerId !== undefined) window.clearInterval(timerId)
    }
  }, [targetMs])

  return value
}
