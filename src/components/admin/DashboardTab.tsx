import {
  Armchair,
  Bus,
  Clock,
  Download,
  FileText,
  LoaderCircle,
  TriangleAlert,
  UserCheck,
  Users,
  UserX,
  UtensilsCrossed,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { computeGuestStats } from '@/lib/adminStats'
import {
  downloadBusesPdf,
  downloadCateringPdf,
  downloadGuestsPdf,
  downloadSongsPdf,
  downloadTablesPdf,
} from '@/lib/adminPdfs'
import { cn } from '@/lib/cn'
import { sortMenus } from '@/lib/menus'
import type {
  BusRowDb,
  GuestRowDb,
  MenuRowDb,
  SongSuggestionRowDb,
  TableRowDb,
} from '@/lib/database.types'

const { admin } = weddingConfig
const copy = admin.dashboard

type PdfKind = 'catering' | 'guests' | 'songs' | 'buses' | 'tables'
type Tone = 'neutral' | 'success' | 'gold' | 'muted' | 'accent'

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-ink-soft',
  success: 'bg-success-soft text-success',
  gold: 'bg-gold-soft text-gold',
  muted: 'bg-surface-muted text-ink-faint',
  accent: 'bg-accent-soft text-accent-strong',
}

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: number | string
  hint: string
  tone?: Tone
}

function StatCard({ icon: Icon, label, value, hint, tone = 'neutral' }: StatCardProps) {
  return (
    <div className="card flex h-full flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.68rem] font-medium uppercase leading-relaxed tracking-[0.16em] text-ink-soft">
          {label}
        </p>
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-full',
            TONE_CLASSES[tone],
          )}
        >
          <Icon className="size-4" strokeWidth={1.7} aria-hidden />
        </span>
      </div>
      <p className="mt-3 font-display text-4xl font-medium leading-none tabular-nums text-ink">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">{hint}</p>
    </div>
  )
}

interface DashboardTabProps {
  guests: GuestRowDb[]
  menus: MenuRowDb[]
  buses: BusRowDb[]
  songs: SongSuggestionRowDb[]
  tables: TableRowDb[]
}

export function DashboardTab({ guests, menus, buses, songs, tables }: DashboardTabProps) {
  const stats = useMemo(() => computeGuestStats(guests, menus), [guests, menus])
  const [busyPdf, setBusyPdf] = useState<PdfKind | null>(null)
  const [pdfError, setPdfError] = useState(false)

  const menuItems = sortMenus(menus).map((menu) => ({
    id: menu.id,
    label: menu.name,
    value: stats.menuCounts[menu.id] ?? 0,
  }))

  const pdfCards: Array<{
    kind: PdfKind
    title: string
    description: string
    icon: LucideIcon
  }> = [
    {
      kind: 'catering',
      title: admin.pdf.cateringTitle,
      description: admin.pdf.cateringDescription,
      icon: UtensilsCrossed,
    },
    {
      kind: 'guests',
      title: admin.pdf.guestsTitle,
      description: admin.pdf.guestsDescription,
      icon: Users,
    },
    {
      kind: 'buses',
      title: admin.pdf.busesTitle,
      description: admin.pdf.busesDescription,
      icon: Bus,
    },
    {
      kind: 'songs',
      title: admin.pdf.songsTitle,
      description: admin.pdf.songsDescription,
      icon: FileText,
    },
    {
      kind: 'tables',
      title: admin.pdf.tablesTitle,
      description: admin.pdf.tablesDescription,
      icon: Armchair,
    },
  ]

  async function handlePdf(kind: PdfKind) {
    if (busyPdf) return
    setPdfError(false)
    setBusyPdf(kind)
    try {
      if (kind === 'catering') await downloadCateringPdf(guests, menus)
      else if (kind === 'guests') await downloadGuestsPdf(guests, buses)
      else if (kind === 'buses') await downloadBusesPdf(guests, buses)
      else if (kind === 'songs') await downloadSongsPdf(songs)
      else await downloadTablesPdf(guests, tables)
    } catch {
      setPdfError(true)
    } finally {
      setBusyPdf(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{copy.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label={copy.totalLabel}
          value={stats.total}
          hint={copy.totalHint}
          tone="neutral"
        />
        <StatCard
          icon={UserCheck}
          label={copy.confirmedLabel}
          value={stats.confirmed}
          hint={`${stats.confirmedPeople} ${copy.confirmedHint}`}
          tone="success"
        />
        <StatCard
          icon={Clock}
          label={copy.pendingLabel}
          value={stats.pending}
          hint={copy.pendingHint}
          tone="gold"
        />
        <StatCard
          icon={UserX}
          label={copy.declinedLabel}
          value={stats.declined}
          hint={copy.declinedHint}
          tone="muted"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="card col-span-2 flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[0.68rem] font-medium uppercase tracking-[0.16em] text-ink-soft">
                {copy.menusLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{copy.menusHint}</p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <UtensilsCrossed className="size-4" strokeWidth={1.7} aria-hidden />
            </span>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {menuItems.map((item) => (
              <li
                key={item.id}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/70 px-3 py-1.5 text-xs text-ink-soft"
              >
                <span>{item.label}</span>
                <span className="font-display text-lg font-medium leading-none tabular-nums text-ink">
                  {item.value}
                </span>
              </li>
            ))}
            {stats.menuUnset > 0 ? (
              <li className="inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong px-3 py-1.5 text-xs text-ink-faint">
                <span>{copy.menuUnsetLabel}</span>
                <span className="font-display text-lg font-medium leading-none tabular-nums text-ink-soft">
                  {stats.menuUnset}
                </span>
              </li>
            ) : null}
          </ul>
        </div>

        <StatCard
          icon={TriangleAlert}
          label={copy.allergiesLabel}
          value={stats.allergiesCount}
          hint={copy.allergiesHint}
          tone="gold"
        />

        <div className="card flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[0.68rem] font-medium uppercase leading-relaxed tracking-[0.16em] text-ink-soft">
              {copy.busLabel}
            </p>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <Bus className="size-4" strokeWidth={1.7} aria-hidden />
            </span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-3">
            <div>
              <p className="font-display text-3xl font-medium leading-none tabular-nums text-ink sm:text-4xl">
                {stats.busOutboundSeats}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink-soft sm:text-ink">
                {copy.busOutboundLabel}
              </p>
            </div>
            <div className="border-t border-line pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
              <p className="font-display text-3xl font-medium leading-none tabular-nums text-ink sm:text-4xl">
                {stats.busReturnSeats}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink-soft sm:text-ink">
                {copy.busReturnLabel}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">{copy.busHint}</p>
        </div>
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="admin-pdf-title">
        <h3
          id="admin-pdf-title"
          className="font-display text-2xl font-medium leading-tight text-ink"
        >
          {copy.pdfTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{copy.pdfDescription}</p>

        {pdfError ? (
          <p
            role="alert"
            className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
          >
            {admin.pdf.error}
          </p>
        ) : null}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {pdfCards.map((card) => {
            const Icon = card.icon
            const busy = busyPdf === card.kind

            return (
              <button
                key={card.kind}
                type="button"
                className="group flex flex-col items-start rounded-field border border-line bg-bg/60 p-4 text-left transition-colors hover:border-accent/60 hover:bg-surface disabled:cursor-wait disabled:opacity-70"
                onClick={() => void handlePdf(card.kind)}
                disabled={busyPdf !== null}
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                    <Icon className="size-4 shrink-0 text-accent-strong" aria-hidden />
                    {card.title}
                  </span>
                  {busy ? (
                    <LoaderCircle className="size-4 shrink-0 animate-spin text-ink-soft" aria-hidden />
                  ) : (
                    <Download
                      className="size-4 shrink-0 text-ink-faint transition-colors group-hover:text-accent-strong"
                      aria-hidden
                    />
                  )}
                </span>
                <span className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                  {card.description}
                </span>
                <span className="mt-3 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-accent-strong">
                  {busy ? admin.pdf.generatingLabel : admin.pdf.downloadLabel}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
