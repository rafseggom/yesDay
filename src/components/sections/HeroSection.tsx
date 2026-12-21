import { CalendarCheck, ChevronDown } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { useAppearance } from '@/hooks/useAppearance'
import { useCountdown } from '@/hooks/useCountdown'
import { heroImageCss, heroImageUrlFor } from '@/lib/appearance'
import { formatLongDate, getWeddingDate } from '@/lib/dates'
import { SECTION_IDS } from '@/lib/sections'

const { couple, wedding, hero } = weddingConfig

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function HeroSection() {
  const weddingDate = getWeddingDate()
  const countdown = useCountdown(weddingDate)
  const appearance = useAppearance()
  const heroImage = heroImageUrlFor(appearance)

  const units = [
    { key: 'days', label: hero.countdown.units.days, value: countdown.days },
    { key: 'hours', label: hero.countdown.units.hours, value: countdown.hours },
    { key: 'minutes', label: hero.countdown.units.minutes, value: countdown.minutes },
    { key: 'seconds', label: hero.countdown.units.seconds, value: countdown.seconds },
  ]

  return (
    <section
      id={SECTION_IDS.home}
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 top-6 size-72 rounded-full bg-accent-soft/70 blur-3xl sm:size-96" />
        <div className="absolute -right-24 bottom-0 size-80 rounded-full bg-gold-soft/60 blur-3xl sm:size-96" />
      </div>

      <div className="container-page grid w-full gap-8 pb-16 pt-8 sm:pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-[auto_auto] lg:gap-x-16 lg:gap-y-9 lg:pb-24 lg:pt-16">
        <div className="text-center lg:col-start-1 lg:row-start-1 lg:self-end lg:text-left">
          <p className="eyebrow animate-fade-up justify-center lg:justify-start">
            {hero.eyebrow}
          </p>

          <h1
            id="hero-title"
            className="mt-4 animate-fade-up font-display text-[3.25rem] font-medium leading-[0.98] tracking-[-0.02em] text-ink [animation-delay:80ms] sm:text-7xl lg:text-[5.25rem]"
          >
            {couple.bride.firstName}{' '}
            <span className="font-normal italic text-gold">&</span>{' '}
            {couple.groom.firstName}
          </h1>

          <p className="mt-4 animate-fade-up font-display text-2xl leading-snug text-ink-soft italic [animation-delay:160ms] sm:text-3xl">
            {formatLongDate(weddingDate)}
          </p>

          <p className="mt-2.5 animate-fade-up text-[0.7rem] font-medium uppercase tracking-[0.32em] text-gold [animation-delay:200ms]">
            {wedding.city}
          </p>

          <p className="lead mx-auto mt-6 max-w-md animate-fade-up [animation-delay:240ms] lg:mx-0">
            {hero.lead}
          </p>
        </div>

        <div className="animate-fade-up [animation-delay:300ms] lg:col-start-1 lg:row-start-2 lg:self-start">
          <div className="rounded-card border border-line/80 bg-surface/70 p-4 shadow-soft backdrop-blur-sm sm:p-5">
            <p className="text-center text-[0.65rem] font-medium uppercase tracking-[0.24em] text-ink-soft">
              {hero.countdown.label}
            </p>

            {countdown.isFinished ? (
              <p
                role="status"
                className="mt-3 text-center font-display text-2xl italic text-accent-strong"
              >
                {hero.countdown.finished}
              </p>
            ) : (
              <div
                role="timer"
                aria-live="off"
                className="mt-3 grid grid-cols-4 gap-2 sm:gap-3"
              >
                {units.map((unit) => (
                  <div
                    key={unit.key}
                    className="rounded-field bg-bg/70 px-1 py-2.5 text-center sm:py-3"
                  >
                    <span className="block font-display text-3xl font-medium leading-none tabular-nums text-ink sm:text-4xl">
                      {pad(unit.value)}
                    </span>
                    <span className="mt-1.5 block text-[0.6rem] font-medium uppercase tracking-[0.18em] text-ink-soft sm:text-[0.65rem]">
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
            <a href={`#${SECTION_IDS.rsvp}`} className="btn btn-primary min-h-12 px-7 shadow-soft">
              <CalendarCheck className="size-4" aria-hidden />
              {hero.ctaLabel}
            </a>
            <a href={`#${SECTION_IDS.location}`} className="btn btn-ghost min-h-12">
              {hero.secondaryCtaLabel}
              <ChevronDown className="size-4" aria-hidden />
            </a>
          </div>
        </div>

        <div className="relative isolate mx-auto w-full max-w-[15.5rem] animate-fade-up [animation-delay:180ms] sm:max-w-[19rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-sm lg:self-center">
          <div
            aria-hidden
            className="absolute -inset-3 -z-10 rounded-t-full rounded-b-[2rem] border border-gold/35"
          />
          <div className="overflow-hidden rounded-t-full rounded-b-card border border-line bg-surface-muted shadow-card">
            <img
              src={heroImage}
              alt={hero.imageAlt}
              width={800}
              height={1000}
              fetchPriority="high"
              style={heroImageCss(appearance)}
              className="aspect-[4/5] h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
