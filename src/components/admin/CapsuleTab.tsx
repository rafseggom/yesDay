import { LoaderCircle, LockKeyhole, MailOpen, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import type { TimeCapsuleMessageRowDb } from '@/lib/database.types'
import { formatDateTime, formatLongDate } from '@/lib/dates'
import { formatTemplate } from '@/lib/format'

const { admin, common } = weddingConfig
const copy = admin.capsule

export interface CapsuleState {
  status: 'idle' | 'loading' | 'loaded' | 'error'
  messages: TimeCapsuleMessageRowDb[]
}

interface CapsuleTabProps {
  weddingDateISO: string
  state: CapsuleState
  onLoad: () => void
}

function CapsuleHeading() {
  return (
    <div>
      <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
        {copy.title}
      </h2>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft">{copy.description}</p>
    </div>
  )
}

export function CapsuleTab({ weddingDateISO, state, onLoad }: CapsuleTabProps) {
  const [now] = useState(() => Date.now())
  const weddingDate = new Date(weddingDateISO)
  const locked = now < weddingDate.getTime()

  if (locked) {
    return (
      <div className="space-y-5">
        <CapsuleHeading />
        <div className="card mx-auto flex max-w-xl flex-col items-center gap-3 p-7 text-center sm:p-9">
          <span className="flex size-14 items-center justify-center rounded-full bg-gold-soft text-gold">
            <LockKeyhole className="size-6" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink sm:text-3xl">
            {copy.lockedTitle}
          </h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            {formatTemplate(copy.lockedMessage, {
              fecha: formatLongDate(weddingDate, { capitalize: false }),
            })}
          </p>
        </div>
      </div>
    )
  }

  const count = state.messages.length
  const countLabel = `${count} ${count === 1 ? copy.countSingular : copy.countPlural}`
  const loading = state.status === 'idle' || state.status === 'loading'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <CapsuleHeading />
        <button
          type="button"
          className="btn btn-secondary min-h-10 text-xs"
          onClick={onLoad}
          disabled={loading}
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} aria-hidden />
          {admin.header.refreshLabel}
        </button>
      </div>

      {loading ? (
        <div
          role="status"
          className="card flex items-center justify-center gap-2.5 p-8 text-sm text-ink-soft"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {common.loading}
        </div>
      ) : state.status === 'error' ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <p role="alert" className="text-sm leading-relaxed text-ink-soft">
            {admin.states.loadError}
          </p>
          <button type="button" className="btn btn-secondary min-h-10 text-xs" onClick={onLoad}>
            {common.retry}
          </button>
        </div>
      ) : count === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <MailOpen className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-medium text-ink">{copy.emptyTitle}</h3>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">{copy.emptyMessage}</p>
        </div>
      ) : (
        <>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">
            {countLabel}
          </p>
          <ul aria-label={copy.messagesLabel} className="grid gap-4 md:grid-cols-2">
            {state.messages.map((message) => (
              <li key={message.id} className="card flex h-full flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-3">
                  <p className="font-display text-xl font-medium leading-tight text-ink">
                    {message.name}
                  </p>
                  <p className="shrink-0 text-[0.68rem] text-ink-faint">
                    {formatDateTime(message.created_at)}
                  </p>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">
                  {message.message}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
