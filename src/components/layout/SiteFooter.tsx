import { LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { formatDotDate, getWeddingDate } from '@/lib/dates'
import { NAV_ITEMS, SECTION_IDS } from '@/lib/sections'

const { couple, footer, site } = weddingConfig

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page flex flex-col items-center gap-6 py-12 text-center sm:py-14">
        <a
          href={`#${SECTION_IDS.home}`}
          aria-label={`${site.name} · ${weddingConfig.nav.home}`}
          className="rounded-full"
        >
          <img
            src="/favicon.svg"
            alt=""
            width={44}
            height={44}
            className="size-11 rounded-[0.85rem] shadow-soft"
          />
        </a>

        <div>
          <p className="font-display text-3xl font-medium leading-none text-ink">
            {couple.bride.firstName}{' '}
            <span className="font-normal italic text-gold">&</span>{' '}
            {couple.groom.firstName}
          </p>
          <p className="mt-3 font-display text-lg italic text-ink-soft">{footer.thanks}</p>
        </div>

        <nav
          aria-label={footer.navLabel}
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="text-xs font-medium tracking-[0.08em] text-ink-soft transition-colors hover:text-accent-strong"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="space-y-1.5 text-[0.65rem] uppercase tracking-[0.24em] text-ink-faint">
          <p>
            {couple.monogram} · {formatDotDate(getWeddingDate())}
          </p>
          <p>
            {couple.hashtag} · {site.name}
          </p>
        </div>

        {/* Acceso discreto al panel privado. Solo pueden entrar las cuentas
            creadas a mano en Supabase Auth (registro publico deshabilitado). */}
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.7rem] font-medium tracking-[0.06em] text-ink-faint underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent-strong hover:decoration-accent"
        >
          <LockKeyhole className="size-3.5" aria-hidden />
          {footer.adminLinkLabel}
        </Link>
      </div>
    </footer>
  )
}
