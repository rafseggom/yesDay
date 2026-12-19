import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { FaqSection } from '@/components/sections/FaqSection'
import { HeroSection } from '@/components/sections/HeroSection'
import { LocationsSection } from '@/components/sections/LocationsSection'
import { MusicSection } from '@/components/sections/MusicSection'
import { RsvpSection } from '@/components/sections/RsvpSection'
import { TimeCapsuleSection } from '@/components/sections/TimeCapsuleSection'
import { TimelineSection } from '@/components/sections/TimelineSection'
import { weddingConfig } from '@/config/weddingConfig'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const { site } = weddingConfig

export function HomePage() {
  useDocumentMeta({ title: site.seo.title, description: site.seo.description })

  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <HeroSection />
        <LocationsSection />
        <TimelineSection />
        <RsvpSection />
        <MusicSection />
        <TimeCapsuleSection />
        <FaqSection />
      </main>

      <SiteFooter />
    </>
  )
}
