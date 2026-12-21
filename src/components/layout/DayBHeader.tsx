import { Armchair, Bus, Images, MapPin } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'

const { couple, dayB, locations, site, nav } = weddingConfig

interface DayBHeaderProps {
  tableFinderEnabled: boolean
  galleryEnabled: boolean
  hasBuses: boolean
}

interface QuickLinkItem {
  id: string
  label: string
  description: string
  href: string
  icon: LucideIcon
  external?: boolean
}

/**
 * Cabecera del Modo Dia B: sustituye a la navegacion habitual por un aviso
 * del evento y accesos rapidos a lo que mas se usa el dia de la boda.
 */
export function DayBHeader({ tableFinderEnabled, galleryEnabled, hasBuses }: DayBHeaderProps) {
  const items: QuickLinkItem[] = []

  for (const link of dayB.quickLinks) {
    if (link.id === 'directions') {
      items.push({
        ...link,
        href: locations.celebration.mapsUrl,
        icon: MapPin,
        external: true,
      })
    } else if (link.id === 'bus' && hasBuses) {
      items.push({ ...link, href: `#${SECTION_IDS.faqs}`, icon: Bus })
    } else if (link.id === 'tableFinder' && tableFinderEnabled) {
      items.push({ ...link, href: `#${SECTION_IDS.tableFinder}`, icon: Armchair })
    } else if (link.id === 'gallery' && galleryEnabled) {
      items.push({ ...link, href: `#${SECTION_IDS.gallery}`, icon: Images })
    }
  }

  const linkClass =
    'flex min-h-12 items-center gap-2.5 rounded-field border border-on-accent/20 bg-on-accent/10 px-3.5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-gold-soft/60 hover:bg-on-accent/15'

  return (
    <header className="relative isolate overflow-hidden bg-accent-strong text-on-accent">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-20 size-72 rounded-full bg-bg/10 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-72 rounded-full bg-gold/20 blur-3xl" />
      </div>

      <div className="container-page py-6 sm:py-8">
        <a
          href={`#${SECTION_IDS.home}`}
          className="inline-flex items-center gap-3 rounded-full"
          aria-label={`${site.name} · ${nav.home}`}
        >
          <img
            src="/favicon.svg"
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-[0.7rem] shadow-soft"
          />
          <span className="font-display text-2xl font-medium leading-none text-on-accent">
            {couple.bride.firstName}{' '}
            <span className="font-normal italic text-gold-soft">&</span>{' '}
            {couple.groom.firstName}
          </span>
          <span className="hidden text-[0.6rem] font-medium uppercase tracking-[0.2em] text-gold-soft/80 sm:inline">
            {site.name}
          </span>
        </a>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="max-w-xl">
            <p className="eyebrow justify-start text-gold-soft">{dayB.banner.eyebrow}</p>
            <p className="mt-2.5 font-display text-3xl font-medium leading-[1.05] text-on-accent sm:text-4xl">
              {dayB.banner.title}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-on-accent/85 sm:text-[0.95rem]">
              {dayB.banner.message}
            </p>
          </div>

          <nav
            aria-label={dayB.quickLinksTitle}
            className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:w-full lg:max-w-2xl"
          >
            {items.map((item) => {
              const Icon = item.icon
              const content = (
                <>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-on-accent/10 text-gold-soft">
                    <Icon className="size-4" strokeWidth={1.7} aria-hidden />
                  </span>
                  <span className="leading-tight">{item.label}</span>
                </>
              )

              return item.external ? (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                  title={item.description}
                >
                  {content}
                </a>
              ) : (
                <a key={item.id} href={item.href} className={linkClass} title={item.description}>
                  {content}
                </a>
              )
            })}
          </nav>
        </div>
      </div>
    </header>
  )
}
