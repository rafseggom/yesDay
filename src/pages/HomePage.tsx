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
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { usePublicModes } from '@/hooks/usePublicModes'

const { site } = weddingConfig

export function HomePage() {
  useDocumentMeta({ title: site.seo.title, description: site.seo.description })

  const { dayBActive, tableFinderEnabled, galleryEnabled } = usePublicModes()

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
    </>
  )
}
