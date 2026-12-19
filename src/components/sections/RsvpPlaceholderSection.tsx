import { CalendarClock } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { formatLongDate, getRsvpDeadline } from '@/lib/dates'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { rsvp } = weddingConfig

/**
 * Fase 3: seccion provisional. En la Fase 4 se sustituye por el acceso con
 * telefono + PIN y el formulario real de confirmacion.
 */
export function RsvpPlaceholderSection() {
  return (
    <section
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

        <Reveal className="mx-auto mt-9 max-w-xl">
          <div className="card flex flex-col items-center gap-4 p-7 text-center sm:p-9">
            <span className="flex size-12 items-center justify-center rounded-full bg-gold-soft text-gold">
              <CalendarClock className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <p className="font-display text-2xl font-medium leading-snug text-ink">
              {rsvp.deadlinePrefix}{' '}
              <span className="text-accent-strong">
                {formatLongDate(getRsvpDeadline(), { capitalize: false })}
              </span>
            </p>
            <p className="text-sm leading-relaxed text-ink-soft">{rsvp.comingSoon}</p>
            <p className="text-xs leading-relaxed text-ink-faint">{rsvp.deadlineNote}</p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
