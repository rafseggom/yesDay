import { Bus, Gem, Music, PartyPopper, UtensilsCrossed, Wine } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import type { ScheduleIcon } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { timeline } = weddingConfig

const TIMELINE_ICONS: Record<ScheduleIcon, LucideIcon> = {
  ceremony: Gem,
  cocktail: Wine,
  dinner: UtensilsCrossed,
  toast: PartyPopper,
  music: Music,
  bus: Bus,
}

export function TimelineSection() {
  return (
    <section
      id={SECTION_IDS.timeline}
      aria-labelledby="timeline-title"
      className="section border-y border-line bg-surface"
    >
      <div className="container-page">
        <SectionHeading
          titleId="timeline-title"
          eyebrow={timeline.section.eyebrow}
          title={timeline.section.title}
          description={timeline.section.description}
        />

        <Reveal className="mx-auto mt-10 max-w-2xl sm:mt-12">
          <ol>
            {timeline.items.map((item, index) => {
              const Icon = TIMELINE_ICONS[item.icon]
              const isLast = index === timeline.items.length - 1

              return (
                <li
                  key={item.id}
                  className="grid grid-cols-[2.75rem_1fr] gap-x-4 sm:grid-cols-[5rem_2.75rem_1fr] sm:gap-x-5"
                >
                  <div className="relative flex flex-col items-center sm:col-start-2 sm:row-start-1">
                    <span className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-bg text-accent-strong shadow-soft">
                      <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                    </span>
                    {!isLast ? (
                      <span
                        aria-hidden
                        className="absolute bottom-0 left-1/2 top-11 w-px -translate-x-1/2 bg-line"
                      />
                    ) : null}
                  </div>

                  <div className="hidden pb-10 pt-2.5 text-right sm:col-start-1 sm:row-start-1 sm:block">
                    <time className="font-sans text-sm font-medium tracking-[0.14em] text-gold">
                      {item.time}
                    </time>
                  </div>

                  <div className="pb-9 sm:col-start-3 sm:row-start-1 sm:pb-10">
                    <time className="mb-1 block font-sans text-sm font-medium tracking-[0.14em] text-gold sm:hidden">
                      {item.time}
                    </time>
                    <h3 className="font-display text-2xl font-medium leading-tight text-ink sm:text-[1.7rem]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                      {item.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </Reveal>
      </div>
    </section>
  )
}
