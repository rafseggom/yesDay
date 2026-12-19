import { Disc3 } from 'lucide-react'
import { weddingConfig } from '@/config/weddingConfig'
import { SECTION_IDS } from '@/lib/sections'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/ui/SectionHeading'

const { music } = weddingConfig

/**
 * Fase 3: seccion provisional. En la Fase 4 se sustituye por el buscador de
 * Spotify y la lista de canciones votadas.
 */
export function MusicPlaceholderSection() {
  return (
    <section
      id={SECTION_IDS.music}
      aria-labelledby="music-title"
      className="section border-y border-line bg-surface"
    >
      <div className="container-page">
        <SectionHeading
          titleId="music-title"
          eyebrow={music.section.eyebrow}
          title={music.section.title}
          description={music.section.description}
        />

        <Reveal className="mx-auto mt-9 max-w-xl">
          <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-line-strong bg-bg/60 p-7 text-center sm:p-9">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <Disc3 className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
            <p className="text-sm leading-relaxed text-ink-soft">{music.comingSoon}</p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
