import { KeyRound, MessageCircle, Pencil, Trash2 } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import type { GuestRowDb } from '@/lib/database.types'
import { formatTemplate } from '@/lib/format'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

const { admin } = weddingConfig

interface GuestActionsProps {
  guest: GuestRowDb
  variant: 'icons' | 'labels'
  onEdit: () => void
  onResetPin: () => void
  onDelete: () => void
}

const iconButtonClass =
  'flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-accent hover:text-accent-strong'

const labelButtonClass =
  'btn btn-ghost min-h-9 gap-1.5 px-2.5 py-1.5 text-xs text-ink-soft hover:text-ink'

export function GuestActions({ guest, variant, onEdit, onResetPin, onDelete }: GuestActionsProps) {
  const name = guest.full_name
  const message = formatTemplate(admin.guests.whatsappMessage, { nombre: name })
  const whatsappUrl = buildWhatsAppUrl(guest.phone, message)

  if (variant === 'labels') {
    return (
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary min-h-9 gap-1.5 px-3 py-1.5 text-xs"
          aria-label={`${admin.guests.whatsappLabel}: ${name}`}
        >
          <MessageCircle className="size-3.5 text-accent-strong" aria-hidden />
          {admin.guests.whatsappActionLabel}
        </a>
        <button type="button" className={labelButtonClass} onClick={onEdit}>
          <Pencil className="size-3.5" aria-hidden />
          {admin.guests.editActionLabel}
        </button>
        <button
          type="button"
          className={labelButtonClass}
          onClick={onResetPin}
          aria-label={`${admin.guests.pinResetActionLabel}: ${name}`}
        >
          <KeyRound className="size-3.5" aria-hidden />
          {admin.guests.pinResetActionLabel}
        </button>
        <button
          type="button"
          className={cn(labelButtonClass, 'hover:text-danger')}
          onClick={onDelete}
          aria-label={`${admin.guests.deleteActionLabel}: ${name}`}
        >
          <Trash2 className="size-3.5" aria-hidden />
          {admin.guests.deleteActionLabel}
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-end gap-1.5">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(iconButtonClass, 'text-accent-strong hover:bg-accent-soft')}
        aria-label={`${admin.guests.whatsappLabel}: ${name}`}
        title={admin.guests.whatsappLabel}
      >
        <MessageCircle className="size-4" aria-hidden />
      </a>
      <button
        type="button"
        className={iconButtonClass}
        onClick={onEdit}
        aria-label={`${admin.guests.editActionLabel}: ${name}`}
        title={admin.guests.editActionLabel}
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        className={iconButtonClass}
        onClick={onResetPin}
        aria-label={`${admin.guests.pinResetActionLabel}: ${name}`}
        title={admin.guests.pinResetActionLabel}
      >
        <KeyRound className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        className={cn(iconButtonClass, 'hover:border-danger hover:text-danger')}
        onClick={onDelete}
        aria-label={`${admin.guests.deleteActionLabel}: ${name}`}
        title={admin.guests.deleteActionLabel}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )
}
