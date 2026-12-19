import { weddingConfig } from '@/config/weddingConfig'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatDotDate, formatLongDate, getWeddingDate } from '@/lib/dates'

const { site, couple, wedding, hero, footer } = weddingConfig

export function HomePage() {
  useDocumentMeta({ title: site.seo.title, description: site.seo.description })

  const weddingDate = getWeddingDate()

  return (
    <>
      <header className="container-page flex items-center justify-between py-5 sm:py-6">
        <a
          href="/"
          className="flex items-center gap-3"
          aria-label={`${site.name} · ${site.tagline}`}
        >
          <img
            src="/favicon.svg"
            alt=""
            width={36}
            height={36}
            className="size-9 rounded-[0.7rem] shadow-soft"
          />
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.3em] text-ink-soft">
            {site.name}
          </span>
        </a>
        <span className="text-[0.65rem] uppercase tracking-[0.24em] text-ink-faint sm:text-[0.7rem]">
          {site.tagline}
        </span>
      </header>

      <main className="relative isolate flex flex-1 items-center overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 top-10 size-72 rounded-full bg-accent-soft/70 blur-3xl" />
          <div className="absolute -right-20 bottom-0 size-80 rounded-full bg-gold-soft/60 blur-3xl" />
        </div>

        <section className="container-page grid w-full items-center gap-12 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
          <div className="text-center lg:text-left">
            <p className="eyebrow animate-fade-up justify-center lg:justify-start">
              {hero.eyebrow}
            </p>

            <h1 className="mt-5 animate-fade-up font-display text-[3.1rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink [animation-delay:80ms] sm:text-7xl lg:text-[5rem]">
              {couple.bride.firstName}{' '}
              <span className="font-normal italic text-gold">&</span>{' '}
              {couple.groom.firstName}
            </h1>

            <p className="mt-5 animate-fade-up font-display text-2xl leading-snug text-ink-soft italic [animation-delay:160ms] sm:text-3xl">
              {formatLongDate(weddingDate)}
            </p>

            <p className="mt-3 animate-fade-up text-[0.7rem] font-medium uppercase tracking-[0.32em] text-gold [animation-delay:200ms]">
              {wedding.city}
            </p>

            <p className="lead mx-auto mt-7 max-w-md animate-fade-up [animation-delay:260ms] lg:mx-0">
              {hero.lead}
            </p>
          </div>

          <div className="relative isolate mx-auto w-full max-w-[19rem] animate-fade-up [animation-delay:140ms] sm:max-w-sm">
            <div
              aria-hidden
              className="absolute -inset-3 -z-10 rounded-t-full rounded-b-[2rem] border border-gold/35"
            />
            <div className="overflow-hidden rounded-t-full rounded-b-card border border-line bg-surface-muted shadow-card">
              <img
                src={hero.image}
                alt={hero.imageAlt}
                width={800}
                height={1000}
                fetchPriority="high"
                className="aspect-[4/5] h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70">
        <div className="container-page flex flex-col items-center gap-1.5 py-6 text-center">
          <p className="font-display text-lg italic text-ink-soft">{footer.thanks}</p>
          <p className="text-[0.65rem] uppercase tracking-[0.24em] text-ink-faint">
            {couple.monogram} · {formatDotDate(weddingDate)}
          </p>
        </div>
      </footer>
    </>
  )
}
