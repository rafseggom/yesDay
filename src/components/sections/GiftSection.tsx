import { Check, Copy, Gift } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { copyToClipboard } from '@/lib/clipboard'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { bank } = weddingConfig

type CopyStatus = 'idle' | 'copied' | 'error'

/**
 * Seccion propia de regalos: datos bancarios visibles y boton para copiar el
 * IBAN sin espacios. Antes vivia escondida dentro de las preguntas frecuentes.
 */
export function GiftSection() {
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
    <section id={SECTION_IDS.gifts} aria-labelledby="gifts-title" className="section">
      <div className="container-page">
        <SectionHeading
          titleId="gifts-title"
          eyebrow={bank.section.eyebrow}
          title={bank.section.title}
          description={bank.section.description}
        />

        <Reveal className="mx-auto mt-10 max-w-2xl sm:mt-12">
          <div className="card relative overflow-hidden px-6 pb-8 pt-10 text-center sm:px-10 sm:pb-10 sm:pt-12">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-gold/70 to-transparent"
            />

            <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-gold/30 bg-gold-soft/60 text-gold">
              <Gift className="size-5" strokeWidth={1.6} aria-hidden />
            </span>

            <p className="mt-5 text-[0.65rem] font-medium uppercase tracking-[0.24em] text-ink-faint">
              {bank.ibanLabel}
            </p>
            <p className="mx-auto mt-2 max-w-md break-words font-mono text-base font-medium leading-relaxed tracking-[0.04em] text-ink select-all sm:text-xl sm:tracking-[0.06em]">
              {bank.iban}
            </p>

            <div className="mt-5 flex flex-col items-center gap-1.5">
              <button
                type="button"
                className="btn btn-primary min-h-11 px-6"
                onClick={() => void handleCopyIban()}
              >
                {copyStatus === 'copied' ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Copy className="size-4" aria-hidden />
                )}
                {bank.copyLabel}
              </button>

              <div role="status" aria-live="polite" className="min-h-5 text-xs">
                {copyStatus === 'copied' ? (
                  <p className="flex items-center gap-1.5 text-success">
                    <Check className="size-3.5" aria-hidden />
                    {bank.copiedLabel}
                  </p>
                ) : copyStatus === 'error' ? (
                  <p className="text-danger">{bank.copyError}</p>
                ) : null}
              </div>
            </div>

            <dl className="mx-auto mt-3 grid max-w-lg gap-4 border-t border-line pt-6 text-sm sm:grid-cols-2 sm:gap-8 sm:text-left">
              <div>
                <dt className="text-[0.65rem] font-medium uppercase tracking-[0.24em] text-ink-faint">
                  {bank.holderLabel}
                </dt>
                <dd className="mt-1.5 text-ink">{bank.holder}</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-medium uppercase tracking-[0.24em] text-ink-faint">
                  {bank.conceptLabel}
                </dt>
                <dd className="mt-1.5 text-ink">{bank.concept}</dd>
              </div>
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
