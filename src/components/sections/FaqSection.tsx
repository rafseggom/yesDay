import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Bus, Check, ChevronDown, Copy, Gift, Shirt } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import type { BusRoute, FaqItem } from '@/config/weddingConfig'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/cn'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { faqs, bus, bank } = weddingConfig

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type CopyStatus = 'idle' | 'copied' | 'error'

function getFaqIcon(item: FaqItem): LucideIcon {
  if (item.kind === 'bus') return Bus
  if (item.kind === 'bank') return Gift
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

interface FaqAnswerProps {
  item: FaqItem
  copyStatus: CopyStatus
  onCopyIban: () => void
}

function FaqAnswer({ item, copyStatus, onCopyIban }: FaqAnswerProps) {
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

  if (item.kind === 'bank') {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]">
          {bank.intro}
        </p>

        <div className="rounded-field border border-line bg-bg/60 p-4 sm:p-5">
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.2em] text-ink-faint">
            {bank.ibanLabel}
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="break-words font-mono text-base font-medium tracking-[0.05em] text-ink sm:text-lg">
              {bank.iban}
            </p>
            <button
              type="button"
              className="btn btn-primary min-h-10 shrink-0 px-5 py-2 text-xs"
              onClick={onCopyIban}
            >
              {copyStatus === 'copied' ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )}
              {bank.copyLabel}
            </button>
          </div>

          <div role="status" aria-live="polite" className="mt-2 min-h-5 text-xs">
            {copyStatus === 'copied' ? (
              <p className="flex items-center gap-1.5 text-success">
                <Check className="size-3.5" aria-hidden />
                {bank.copiedLabel}
              </p>
            ) : copyStatus === 'error' ? (
              <p className="text-danger">{bank.copyError}</p>
            ) : null}
          </div>

          <dl className="mt-3 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[0.65rem] font-medium uppercase tracking-[0.2em] text-ink-faint">
                {bank.holderLabel}
              </dt>
              <dd className="mt-1 text-ink">{bank.holder}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-medium uppercase tracking-[0.2em] text-ink-faint">
                {bank.conceptLabel}
              </dt>
              <dd className="mt-1 text-ink">{bank.concept}</dd>
            </div>
          </dl>
        </div>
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
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const copyTimer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      if (copyTimer.current !== undefined) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  async function handleCopyIban() {
    // Se copia sin espacios para que se pueda pegar directamente en la banca.
    const copied = await copyToClipboard(bank.iban.replace(/\s+/g, ''))
    setCopyStatus(copied ? 'copied' : 'error')

    if (copyTimer.current !== undefined) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopyStatus('idle'), 3000)
  }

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
                          <FaqAnswer
                            item={item}
                            copyStatus={copyStatus}
                            onCopyIban={handleCopyIban}
                          />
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
