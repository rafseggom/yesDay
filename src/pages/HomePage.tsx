import { LayoutDashboard } from 'lucide-react'
import { DayBHeader } from '@/components/layout/DayBHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { FaqSection } from '@/components/sections/FaqSection'
import { GallerySection } from '@/components/sections/GallerySection'
import { GiftSection } from '@/components/sections/GiftSection'
import { HeroSection } from '@/components/sections/HeroSection'
import { LocationsSection } from '@/components/sections/LocationsSection'
import { MusicSection } from '@/components/sections/MusicSection'
import { RsvpSection } from '@/components/sections/RsvpSection'
import { TableFinderSection } from '@/components/sections/TableFinderSection'
import { TimeCapsuleSection } from '@/components/sections/TimeCapsuleSection'
import { TimelineSection } from '@/components/sections/TimelineSection'
import { weddingConfig } from '@/config/weddingConfig'
import { useAdminEntry } from '@/hooks/useAdminEntry'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { usePublicModes } from '@/hooks/usePublicModes'

const { admin, site } = weddingConfig

export function HomePage() {
  useDocumentMeta({ title: site.seo.title, description: site.seo.description })

  const { dayBActive, tableFinderEnabled, galleryEnabled } = usePublicModes()
  const { isAdminViewingPublic } = useAdminEntry()

  return (
    <>
      {dayBActive ? (
        <DayBHeader
          tableFinderEnabled={tableFinderEnabled}
          galleryEnabled={galleryEnabled}
        />
      ) : (
        <SiteHeader />
      )}

      <main className="flex-1">
        <HeroSection />
        <LocationsSection />
        <TimelineSection />
        <RsvpSection />
        <MusicSection />
        <TimeCapsuleSection />
        {tableFinderEnabled ? <TableFinderSection /> : null}
        {galleryEnabled ? <GallerySection /> : null}
        <GiftSection />
        <FaqSection />
      </main>

      <SiteFooter />

      {isAdminViewingPublic ? (
        <a
          href="/admin"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface/95 px-4 text-xs font-medium text-ink shadow-card backdrop-blur transition-colors hover:border-accent hover:text-accent-strong"
        >
          <LayoutDashboard className="size-4" aria-hidden />
          {admin.backToPanelLabel}
        </a>
      ) : null}
    </>
  )
}
