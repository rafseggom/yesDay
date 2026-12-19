import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { FaqSection } from '@/components/sections/FaqSection'
import { HeroSection } from '@/components/sections/HeroSection'
import { LocationsSection } from '@/components/sections/LocationsSection'
import { MusicPlaceholderSection } from '@/components/sections/MusicPlaceholderSection'
import { RsvpPlaceholderSection } from '@/components/sections/RsvpPlaceholderSection'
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
        <RsvpPlaceholderSection />
        <MusicPlaceholderSection />
        <TimeCapsuleSection />
        <FaqSection />
      </main>

      <SiteFooter />
    </>
  )
}
