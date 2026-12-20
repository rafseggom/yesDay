import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Bus, ChevronDown, Shirt } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { BusRoute, FaqItem } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { faqs, bus } = weddingConfig

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

function getFaqIcon(item: FaqItem): LucideIcon {
  if (item.kind === 'bus') return Bus
  return Shirt
}

function BusColumn({ title, routes }: { title: string; routes: BusRoute[] }) {
  return (
    <div>
      <p className="eyebrow text-[0.65rem]">{title}</p>
      <ul className="mt-3 space-y-3">
        {routes.map((route) => (
          <li
            key={route.id}
            className="rounded-field border border-line bg-bg/60 px-4 py-3"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-ink">{route.label}</span>
              <span className="font-display text-2xl font-medium leading-none text-accent-strong">
                {route.time}
              </span>
            </div>
            <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              <span>{route.from}</span>
            </p>
            <p className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
              <span>{route.to}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function FaqAnswer({ item }: { item: FaqItem }) {
  if (item.kind === 'bus') {
    return (
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]">
          {bus.intro}
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <BusColumn title={bus.outboundTitle} routes={bus.outbound} />
          <BusColumn title={bus.returnTitle} routes={bus.return} />
        </div>
        <p className="rounded-field bg-surface-muted px-4 py-3 text-xs leading-relaxed text-ink-soft">
          {bus.note}
        </p>
      </div>
    )
  }

  return (
    <p className="text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]">{item.answer}</p>
  )
}

export function FaqSection() {
  const reduceMotion = useReducedMotion()
  const [openId, setOpenId] = useState<string | null>(null)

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
            {faqs.items.map((item) => {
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
                          <FaqAnswer item={item} />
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
