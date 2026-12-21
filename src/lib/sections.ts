import { weddingConfig } from '@/config/weddingConfig'

/** Identificadores de las secciones de la web publica (usados como anclas). */
export const SECTION_IDS = {
  home: 'inicio',
  location: 'donde-y-cuando',
  timeline: 'itinerario',
  menu: 'el-menu',
  rsvp: 'confirmar',
  music: 'musica',
  timeCapsule: 'capsula-del-tiempo',
  gifts: 'regalos',
  tableFinder: 'buscador-de-mesa',
  gallery: 'album-de-fotos',
  faqs: 'info-util',
} as const

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS]

export interface NavItem {
  id: string
  label: string
  href: string
}

/** Enlaces de navegacion a las secciones, en el mismo orden que la pagina. */
export const NAV_ITEMS: NavItem[] = [
  { id: 'location', label: weddingConfig.nav.location, href: `#${SECTION_IDS.location}` },
  { id: 'timeline', label: weddingConfig.nav.timeline, href: `#${SECTION_IDS.timeline}` },
  { id: 'menu', label: weddingConfig.nav.menu, href: `#${SECTION_IDS.menu}` },
  { id: 'rsvp', label: weddingConfig.nav.rsvp, href: `#${SECTION_IDS.rsvp}` },
  { id: 'music', label: weddingConfig.nav.music, href: `#${SECTION_IDS.music}` },
  { id: 'timeCapsule', label: weddingConfig.nav.timeCapsule, href: `#${SECTION_IDS.timeCapsule}` },
  { id: 'gifts', label: weddingConfig.nav.gifts, href: `#${SECTION_IDS.gifts}` },
  { id: 'faqs', label: weddingConfig.nav.faqs, href: `#${SECTION_IDS.faqs}` },
]
