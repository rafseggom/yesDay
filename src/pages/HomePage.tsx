import { LayoutDashboard } from 'lucide-react'
import { AppearanceProvider } from '@/context/AppearanceProvider'
import { DayBHeader } from '@/components/layout/DayBHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { FaqSection } from '@/components/sections/FaqSection'
import { GallerySection } from '@/components/sections/GallerySection'
import { GiftSection } from '@/components/sections/GiftSection'
import { HeroSection } from '@/components/sections/HeroSection'
import { LocationsSection } from '@/components/sections/LocationsSection'
import { MenuSection } from '@/components/sections/MenuSection'
import { MusicSection } from '@/components/sections/MusicSection'
import { RsvpSection } from '@/components/sections/RsvpSection'
import { TableFinderSection } from '@/components/sections/TableFinderSection'
import { TimeCapsuleSection } from '@/components/sections/TimeCapsuleSection'
import { TimelineSection } from '@/components/sections/TimelineSection'
import { weddingConfig } from '@/config/weddingConfig'
import { usePublicBuses } from '@/hooks/usePublicBuses'
import { useAdminEntry } from '@/hooks/useAdminEntry'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { usePublicModes } from '@/hooks/usePublicModes'

const { admin, site } = weddingConfig

export function HomePage() {
  useDocumentMeta({ title: site.seo.title, description: site.seo.description })

  const { dayBActive, tableFinderEnabled, galleryEnabled } = usePublicModes()
  const { buses, status: busesStatus, reload: reloadBuses } = usePublicBuses()
  const { isAdminViewingPublic } = useAdminEntry()

  return (
    <AppearanceProvider>
      {dayBActive ? (
        <DayBHeader
          tableFinderEnabled={tableFinderEnabled}
          galleryEnabled={galleryEnabled}
          hasBuses={buses.length > 0}
        />
      ) : (
        <SiteHeader />
      )}

      <main className="flex-1">
        <HeroSection />
        <LocationsSection />
        <TimelineSection />
        <MenuSection />
        <RsvpSection buses={buses} busesStatus={busesStatus} onReloadBuses={reloadBuses} />
        <MusicSection />
        <TimeCapsuleSection />
        {tableFinderEnabled ? <TableFinderSection /> : null}
        {galleryEnabled ? <GallerySection /> : null}
        <GiftSection />
        <FaqSection buses={buses} />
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
    </AppearanceProvider>
  )
}
