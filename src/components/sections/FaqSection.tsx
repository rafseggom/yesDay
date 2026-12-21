import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Bus, ChevronDown, MapPin, Shirt } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { FaqItem } from '@/config/weddingConfig'
import type { PublicBus } from '@/lib/buses'
import { stopNames } from '@/lib/buses'
import { cn } from '@/lib/cn'
import { formatTemplate } from '@/lib/format'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { faqs, bus: busCopy } = weddingConfig

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

function getFaqIcon(item: FaqItem): LucideIcon {
  if (item.kind === 'bus') return Bus
  return Shirt
}

function busSeatsLabel(bus: PublicBus): string {
  if (bus.seatsLeft <= 0) return busCopy.fullLabel
  if (bus.seatsLeft === 1) return busCopy.seatsLeftSingular
  return formatTemplate(busCopy.seatsLeftPlural, { count: bus.seatsLeft })
}

function BusColumn({ title, buses }: { title: string; buses: PublicBus[] }) {
  if (buses.length === 0) return null

  return (
    <div>
      <p className="eyebrow text-[0.65rem]">{title}</p>
      <ul className="mt-3 space-y-3">
        {buses.map((bus) => {
          const full = bus.seatsLeft <= 0
          return (
            <li key={bus.id} className="rounded-field border border-line bg-bg/60 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-ink">{bus.name}</span>
                <span className="font-display text-2xl font-medium leading-none text-accent-strong">
                  {bus.departureTime}
                </span>
              </div>
              <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>{bus.origin}</span>
              </p>
              <p className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
                <span>{bus.destination}</span>
              </p>
              {bus.stops.length > 0 ? (
                <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                  <span>
                    <span className="font-medium text-ink">{busCopy.stopsLabel}: </span>
                    {stopNames(bus.stops)}
                  </span>
                </p>
              ) : null}
              <span
                className={cn(
                  'mt-3 inline-flex items-center rounded-full px-2.5 py-1 text-[0.68rem] font-medium',
                  full ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
                )}
              >
                {busSeatsLabel(bus)}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function FaqAnswer({ item, buses }: { item: FaqItem; buses: PublicBus[] }) {
  if (item.kind === 'bus') {
    const outbound = buses.filter((bus) => bus.direction === 'outbound')
    const returnBuses = buses.filter((bus) => bus.direction === 'return')

    return (
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]">
          {busCopy.intro}
        </p>
        <div
          className={cn(
            'grid gap-5',
            outbound.length > 0 && returnBuses.length > 0 && 'sm:grid-cols-2',
          )}
        >
          <BusColumn title={busCopy.outboundTitle} buses={outbound} />
          <BusColumn title={busCopy.returnTitle} buses={returnBuses} />
        </div>
        <p className="rounded-field bg-surface-muted px-4 py-3 text-xs leading-relaxed text-ink-soft">
          {busCopy.note}
        </p>
      </div>
    )
  }

  return (
    <p className="text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]">{item.answer}</p>
  )
}

interface FaqSectionProps {
  buses: PublicBus[]
}

export function FaqSection({ buses }: FaqSectionProps) {
  const reduceMotion = useReducedMotion()
  const [openId, setOpenId] = useState<string | null>(null)
  const visibleItems = faqs.items.filter((item) => item.kind !== 'bus' || buses.length > 0)

  return (
    <section id={SECTION_IDS.faqs} aria-labelledby="faqs-title" className="section">
      <div className="container-page">
        <SectionHeading
          titleId="faqs-title"
          eyebrow={faqs.section.eyebrow}
          title={faqs.section.title}
          description={faqs.section.description}
        />

        <Reveal className="mx-auto mt-10 max-w-3xl sm:mt-12">
          <ul className="space-y-3">
            {visibleItems.map((item) => {
              const open = openId === item.id
              const Icon = getFaqIcon(item)
              const triggerId = `faq-trigger-${item.id}`
              const panelId = `faq-panel-${item.id}`

              return (
                <li key={item.id} className="card overflow-hidden">
                  <h3>
                    <button
                      type="button"
                      id={triggerId}
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setOpenId(open ? null : item.id)}
                      className="flex w-full items-center gap-4 px-5 py-5 text-left transition-colors hover:bg-surface-muted/50 sm:px-6"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                        <Icon className="size-[1.15rem]" strokeWidth={1.6} aria-hidden />
                      </span>
                      <span className="flex-1 font-display text-xl font-medium leading-snug text-ink sm:text-2xl">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={cn(
                          'size-5 shrink-0 text-ink-faint transition-transform duration-300',
                          open && 'rotate-180',
                        )}
                        aria-hidden
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {open ? (
                      <m.div
                        key="panel"
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0.15 : 0.3, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-6 sm:px-6 sm:pl-20">
                          <FaqAnswer item={item} buses={buses} />
                        </div>
                      </m.div>
                    ) : null}
                  </AnimatePresence>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
