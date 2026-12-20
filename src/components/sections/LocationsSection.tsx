import { CalendarPlus, Clock, Gem, MapPin, Wine } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { LocationInfo } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'
import { AddToCalendarDialog } from '@/components/sections/AddToCalendarDialog'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { locations } = weddingConfig

const LOCATION_ICONS: Record<LocationInfo['id'], LucideIcon> = {
  ceremony: Gem,
  celebration: Wine,
}

const LOCATION_CARDS: LocationInfo[] = [locations.ceremony, locations.celebration]

interface CalendarDialogState {
  location: LocationInfo
  trigger: HTMLButtonElement | null
}

export function LocationsSection() {
  const [calendarDialog, setCalendarDialog] = useState<CalendarDialogState | null>(null)
  const closeCalendarDialog = useCallback(() => setCalendarDialog(null), [])

  return (
    <section
      id={SECTION_IDS.location}
      aria-labelledby="locations-title"
      className="section"
    >
      <div className="container-page">
        <SectionHeading
          titleId="locations-title"
          eyebrow={locations.section.eyebrow}
          title={locations.section.title}
          description={locations.section.description}
        />

        <div className="mt-10 grid gap-5 sm:mt-12 md:grid-cols-2">
          {LOCATION_CARDS.map((location, index) => {
            const Icon = LOCATION_ICONS[location.id]

            return (
              <Reveal key={location.id} delay={index * 0.08} className="h-full">
                <article className="card flex h-full flex-col p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                      <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                    </span>
                    <p className="eyebrow">{location.label}</p>
                  </div>

                  <h3 className="mt-5 font-display text-[2rem] font-medium leading-tight text-ink sm:text-[2.15rem]">
                    {location.name}
                  </h3>

                  <div className="mt-4 space-y-2.5 text-sm text-ink-soft">
                    <p className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                      <span>{location.address}</span>
                    </p>
                    <p className="flex items-center gap-2.5">
                      <Clock className="size-4 shrink-0 text-gold" aria-hidden />
                      <span className="font-medium tracking-wide text-ink">{location.time}</span>
                    </p>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                    {location.notes}
                  </p>

                  <div className="mt-6 flex flex-1 items-end">
                    <div className="flex w-full flex-col gap-3 lg:flex-row">
                      <a
                        href={location.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary whitespace-nowrap px-5"
                        aria-label={`${location.mapCtaLabel}: ${location.name}`}
                      >
                        <MapPin className="size-4" aria-hidden />
                        {location.mapCtaLabel}
                      </a>
                      <button
                        type="button"
                        className="btn btn-secondary whitespace-nowrap px-5"
                        onClick={(event) =>
                          setCalendarDialog({ location, trigger: event.currentTarget })
                        }
                        aria-haspopup="dialog"
                        aria-label={`${location.calendarCtaLabel}: ${location.name}`}
                      >
                        <CalendarPlus className="size-4" aria-hidden />
                        {location.calendarCtaLabel}
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>

      {calendarDialog ? (
        <AddToCalendarDialog
          location={calendarDialog.location}
          onClose={closeCalendarDialog}
          returnFocusTo={calendarDialog.trigger}
        />
      ) : null}
    </section>
  )
}
