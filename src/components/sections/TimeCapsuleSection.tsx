import { CheckCircle2, LoaderCircle, LockKeyhole, Send } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { couple, timeCapsule } = weddingConfig

/** Coincide con el CHECK de public.time_capsule_messages.name. */
const NAME_MAX_LENGTH = 80

type SubmissionStatus = 'idle' | 'submitting' | 'success' | 'invalid' | 'error'

export function TimeCapsuleSection() {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<SubmissionStatus>('idle')

  const isSubmitting = status === 'submitting'

  function clearError() {
    if (status === 'error' || status === 'invalid') setStatus('idle')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const trimmedName = name.trim()
    const trimmedMessage = message.trim()

    if (!trimmedName || !trimmedMessage) {
      setStatus('invalid')
      return
    }

    setStatus('submitting')

    try {
      // Carga diferida: supabase-js solo se descarga cuando alguien envia el
      // formulario y no engorda el bundle inicial de la web publica.
      const { supabase } = await import('@/lib/supabase')

      if (!supabase) {
        setStatus('error')
        return
      }

      // Sin .select(): anon solo tiene permiso INSERT y no puede leer el mensaje.
      const { error } = await supabase.from('time_capsule_messages').insert({
        name: trimmedName,
        message: trimmedMessage,
      })

      setStatus(error ? 'error' : 'success')
    } catch {
      setStatus('error')
    }
  }

  function handleReset() {
    setName('')
    setMessage('')
    setStatus('idle')
  }

  return (
    <section
      id={SECTION_IDS.timeCapsule}
      aria-labelledby="capsule-title"
      className="relative isolate overflow-hidden bg-accent-strong py-16 text-on-accent sm:py-24"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-24 -top-24 size-80 rounded-full bg-gold/15 blur-3xl" />
        <div className="absolute -bottom-28 -left-24 size-80 rounded-full bg-bg/10 blur-3xl" />
      </div>

      <div className="container-page">
        <SectionHeading
          titleId="capsule-title"
          tone="inverse"
          eyebrow={timeCapsule.section.eyebrow}
          title={timeCapsule.section.title}
          description={timeCapsule.section.description}
        />

        <div className="mx-auto mt-10 grid max-w-4xl gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal className="h-full">
            <aside className="flex h-full flex-col gap-3 rounded-card border border-on-accent/20 bg-on-accent/5 p-6 sm:p-7">
              <span className="flex size-11 items-center justify-center rounded-full bg-gold-soft/15 text-gold-soft">
                <LockKeyhole className="size-5" strokeWidth={1.6} aria-hidden />
              </span>
              <h3 className="font-display text-2xl font-medium leading-tight text-on-accent">
                {timeCapsule.noticeTitle}
              </h3>
              <p className="text-sm leading-relaxed text-on-accent/80">
                {timeCapsule.noticeText}
              </p>
              <p className="mt-auto pt-3 font-display text-lg italic text-gold-soft/90">
                {couple.monogram}
              </p>
            </aside>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="card p-6 text-ink sm:p-8">
              {status === 'success' ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-center py-4 text-center"
                >
                  <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
                    <CheckCircle2 className="size-7" strokeWidth={1.6} aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-medium text-ink">
                    {timeCapsule.successTitle}
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
                    {timeCapsule.successMessage}
                  </p>
                  <button type="button" className="btn btn-secondary mt-6" onClick={handleReset}>
                    {timeCapsule.anotherLabel}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div>
                    <label htmlFor="capsule-name" className="field-label">
                      {timeCapsule.nameLabel}
                    </label>
                    <input
                      id="capsule-name"
                      name="name"
                      type="text"
                      required
                      maxLength={NAME_MAX_LENGTH}
                      autoComplete="name"
                      placeholder={timeCapsule.namePlaceholder}
                      className="field-input"
                      value={name}
                      disabled={isSubmitting}
                      onChange={(event) => {
                        setName(event.target.value)
                        clearError()
                      }}
                    />
                  </div>

                  <div className="mt-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <label htmlFor="capsule-message" className="field-label">
                        {timeCapsule.messageLabel}
                      </label>
                      <span aria-hidden className="text-xs tabular-nums text-ink-faint">
                        {message.length} / {timeCapsule.maxLength}
                      </span>
                    </div>
                    <textarea
                      id="capsule-message"
                      name="message"
                      rows={5}
                      required
                      maxLength={timeCapsule.maxLength}
                      placeholder={timeCapsule.messagePlaceholder}
                      aria-describedby="capsule-message-hint"
                      className="field-input min-h-36 resize-y"
                      value={message}
                      disabled={isSubmitting}
                      onChange={(event) => {
                        setMessage(event.target.value)
                        clearError()
                      }}
                    />
                    <p id="capsule-message-hint" className="field-hint">
                      {timeCapsule.messageHint}
                    </p>
                  </div>

                  {status === 'invalid' || status === 'error' ? (
                    <p
                      role="alert"
                      className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
                    >
                      {status === 'invalid'
                        ? timeCapsule.validationError
                        : timeCapsule.errorMessage}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    className="btn btn-primary mt-6 min-h-12 w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Send className="size-4" aria-hidden />
                    )}
                    {isSubmitting ? timeCapsule.submittingLabel : timeCapsule.submitLabel}
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
