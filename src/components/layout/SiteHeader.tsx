import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { ChevronRight, Menu, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { weddingConfig } from '@/config/weddingConfig'
import { cn } from '@/lib/cn'
import { NAV_ITEMS, SECTION_IDS } from '@/lib/sections'

const { couple, nav, common } = weddingConfig

const RSVP_ITEM = NAV_ITEMS.find((item) => item.id === 'rsvp')
const SECTION_LINKS = NAV_ITEMS.filter((item) => item.id !== 'rsvp')

const MOBILE_MENU_ID = 'menu-movil'

interface MobileMenuProps {
  onClose: () => void
  buttonRef: RefObject<HTMLButtonElement | null>
}

function MobileMenu({ onClose, buttonRef }: MobileMenuProps) {
  const reduceMotion = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [buttonRef, onClose])

  const content = (
    <nav aria-label={nav.menuLabel} className="container-page flex flex-col py-2">
      {NAV_ITEMS.map((item, index) => (
        <a
          key={item.id}
          href={item.href}
          onClick={onClose}
          className={cn(
            'flex items-center justify-between gap-4 border-b border-line/70 py-3.5 font-display text-2xl font-medium leading-none text-ink transition-colors hover:text-accent-strong',
            index === NAV_ITEMS.length - 1 && 'border-b-0',
          )}
        >
          {item.label}
          <ChevronRight
            className={cn('size-4', item.id === 'rsvp' ? 'text-accent' : 'text-gold')}
            aria-hidden
          />
        </a>
      ))}
    </nav>
  )

  const panelClassName =
    'absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-line bg-bg shadow-card lg:hidden'

  if (reduceMotion) {
    return (
      <div id={MOBILE_MENU_ID} ref={panelRef} className={panelClassName}>
        {content}
      </div>
    )
  }

  return (
    <m.div
      id={MOBILE_MENU_ID}
      ref={panelRef}
      className={panelClassName}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {content}
    </m.div>
  )
}

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const solid = scrolled || menuOpen

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300',
        solid
          ? 'border-line/80 bg-bg/90 shadow-soft backdrop-blur-md'
          : 'border-transparent bg-bg/60 backdrop-blur-sm',
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <a
          href={`#${SECTION_IDS.home}`}
          className="flex shrink-0 items-center gap-3 rounded-full"
          aria-label={`${couple.bride.firstName} y ${couple.groom.firstName} · ${nav.home}`}
          onClick={closeMenu}
        >
          <img
            src="/favicon.svg"
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-[0.7rem] shadow-soft"
          />
          <span className="font-display text-2xl font-medium leading-none tracking-[-0.01em] text-ink sm:text-[1.65rem]">
            {couple.bride.firstName}{' '}
            <span className="font-normal italic text-gold">&</span>{' '}
            {couple.groom.firstName}
          </span>
        </a>

        <nav aria-label={nav.menuLabel} className="hidden items-center gap-6 lg:flex xl:gap-7">
          {SECTION_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="text-[0.8rem] font-medium tracking-[0.04em] text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </a>
          ))}
          {RSVP_ITEM ? (
            <a href={RSVP_ITEM.href} className="btn btn-primary min-h-9 px-5 py-2 text-xs">
              {RSVP_ITEM.label}
            </a>
          ) : null}
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-accent hover:text-accent-strong lg:hidden"
          aria-expanded={menuOpen}
          aria-controls={MOBILE_MENU_ID}
          aria-label={menuOpen ? common.closeMenu : common.openMenu}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X className="size-5" aria-hidden />
          ) : (
            <Menu className="size-5" aria-hidden />
          )}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen ? <MobileMenu onClose={closeMenu} buttonRef={menuButtonRef} /> : null}
      </AnimatePresence>
    </header>
  )
}
