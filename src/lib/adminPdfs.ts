import type { jsPDF } from 'jspdf'
import type { UserOptions } from 'jspdf-autotable'
import { weddingConfig } from '@/config/weddingConfig'
import { guestAllergenSummary } from '@/lib/adminGuests'
import { computeGuestStats, getMenuLabel } from '@/lib/adminStats'
import { formatDateTime } from '@/lib/dates'
import { formatTemplate } from '@/lib/format'
import { normalizeLocation } from '@/lib/places'
import type {
  BusRowDb,
  GuestRowDb,
  MenuRowDb,
  SongSuggestionRowDb,
  TableRowDb,
} from '@/lib/database.types'

const { admin, couple, site, calendar } = weddingConfig

type Rgb = [number, number, number]

const OLIVE: Rgb = [111, 127, 99]
const INK: Rgb = [43, 42, 39]
const SOFT: Rgb = [108, 103, 95]
const LINE: Rgb = [229, 222, 210]
const CREAM: Rgb = [250, 247, 242]
const DANGER: Rgb = [162, 78, 61]
const WHITE: Rgb = [255, 255, 255]

const MARGIN = 14
const CONTENT_WIDTH = 210 - MARGIN * 2

type AutoTableFn = (doc: jsPDF, options: UserOptions) => void

async function createPdfDocument(title: string, subtitle: string) {
  const [{ jsPDF: JsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  doc.setProperties({
    title: `${title} · ${couple.bride.firstName} y ${couple.groom.firstName}`,
    subject: subtitle,
    author: `${couple.bride.firstName} y ${couple.groom.firstName}`,
    creator: `${site.name} · ${admin.appName}`,
  })

  return { doc, autoTable: autoTableModule.default as unknown as AutoTableFn }
}

/** Cabecera de la primera pagina. Devuelve la Y donde continuar el contenido. */
function drawHeader(doc: jsPDF, title: string, subtitle: string): number {
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...OLIVE)
  doc.text(
    `${couple.bride.firstName.toUpperCase()} & ${couple.groom.firstName.toUpperCase()}`,
    MARGIN,
    17,
  )

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...SOFT)
  doc.text(site.name, pageWidth - MARGIN, 17, { align: 'right' })

  doc.setFont('times', 'bold')
  doc.setFontSize(24)
  doc.setTextColor(...INK)
  doc.text(title, MARGIN, 30)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...SOFT)
  doc.text(subtitle, MARGIN, 36.5, { maxWidth: CONTENT_WIDTH })

  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.3)
  doc.line(MARGIN, 41, pageWidth - MARGIN, 41)

  return 48.5
}

function drawFooters(doc: jsPDF): void {
  const generatedAt = formatDateTime(new Date())
  const pageCount = doc.getNumberOfPages()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...SOFT)
    doc.text(`${admin.pdf.generatedOn} ${generatedAt}`, MARGIN, pageHeight - 8)
    doc.text(
      `${admin.pdf.pageLabel} ${page} ${admin.pdf.ofLabel} ${pageCount}`,
      pageWidth - MARGIN,
      pageHeight - 8,
      { align: 'right' },
    )
  }
}

function drawSummaryLine(doc: jsPDF, text: string, y: number): void {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...SOFT)
  doc.text(text, MARGIN, y, { maxWidth: CONTENT_WIDTH })
}

/** Dibuja un texto envuelto al ancho util y devuelve la Y siguiente libre. */
function drawWrappedSummary(doc: jsPDF, text: string, y: number): number {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...SOFT)
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH) as string[]
  doc.text(lines, MARGIN, y)
  return y + lines.length * 4.3
}

function drawEmptyMessage(doc: jsPDF, text: string, y: number): void {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...INK)
  doc.text(text, MARGIN, y)
}

function getFinalY(doc: jsPDF): number {
  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY
  return typeof finalY === 'number' ? finalY : MARGIN
}

function buildTableOptions(
  startY: number,
  head: string[][],
  body: string[][],
  columnStyles: NonNullable<UserOptions['columnStyles']>,
  extra: Partial<UserOptions> = {},
): UserOptions {
  return {
    startY,
    head,
    body,
    theme: 'grid',
    margin: { left: MARGIN, right: MARGIN, top: 20, bottom: 16 },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 2.6,
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.1,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: OLIVE,
      textColor: WHITE,
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 2.8,
    },
    alternateRowStyles: { fillColor: CREAM },
    columnStyles,
    ...extra,
  }
}

function saveDocument(doc: jsPDF, suffix: string): void {
  doc.save(`${calendar.filenamePrefix}-${suffix}.pdf`)
}

function sortByName(a: GuestRowDb, b: GuestRowDb): number {
  return a.full_name.localeCompare(b.full_name, 'es')
}

function guestStatusLabel(guest: GuestRowDb): string {
  if (guest.attending === true) return admin.status.attending
  if (guest.attending === false) return admin.status.notAttending
  return admin.status.pending
}

/** PDF 1: confirmados, menus y alergias destacadas para catering. */
export async function downloadCateringPdf(guests: GuestRowDb[], menus: MenuRowDb[]): Promise<void> {
  const { doc, autoTable } = await createPdfDocument(
    admin.pdf.cateringTitle,
    admin.pdf.cateringDescription,
  )
  const stats = computeGuestStats(guests, menus)
  const confirmed = guests.filter((guest) => guest.attending === true).sort(sortByName)

  let y = drawHeader(doc, admin.pdf.cateringTitle, admin.pdf.cateringDescription)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(...OLIVE)
  doc.text(`${admin.pdf.cateringSummaryPeople}: ${stats.confirmedPeople}`, MARGIN, y)

  const menuSummary = menus
    .map((menu) => `${menu.name}: ${stats.menuCounts[menu.id] ?? 0}`)
    .join('   ·   ')
  y += 5.2
  if (menuSummary.length > 0) y = drawWrappedSummary(doc, menuSummary, y)
  else y += 4.3
  y += 5.5

  if (confirmed.length === 0) {
    drawEmptyMessage(doc, admin.pdf.noConfirmedGuests, y + 4)
  } else {
    const allergenTexts = confirmed.map((guest) => guestAllergenSummary(guest))
    const body = confirmed.map((guest, index) => [
      guest.full_name,
      String(1 + guest.companions),
      getMenuLabel(guest.menu_id, menus),
      allergenTexts[index] || admin.pdf.noAllergies,
    ])

    autoTable(
      doc,
      buildTableOptions(
        y,
        [
          [
            admin.pdf.tableGuestColumn,
            admin.pdf.tablePeopleColumn,
            admin.pdf.tableMenuColumn,
            admin.pdf.tableAllergiesColumn,
          ],
        ],
        body,
        {
          0: { cellWidth: 54, fontStyle: 'bold' },
          1: { cellWidth: 20, halign: 'center' },
          2: { cellWidth: 38 },
          3: { cellWidth: 70 },
        },
        {
          didParseCell: (data) => {
            if (data.section !== 'body' || data.column.index !== 3) return
            const hasAllergies = Boolean(allergenTexts[data.row.index])
            if (hasAllergies) {
              data.cell.styles.textColor = DANGER
              data.cell.styles.fontStyle = 'bold'
            } else {
              data.cell.styles.textColor = SOFT
            }
          },
        },
      ),
    )
  }

  drawFooters(doc)
  saveDocument(doc, 'catering')
}

/** Nombre visible de un autobús por id (o null si no hay asignación). */
function assignedBusLabel(busId: string | null, buses: BusRowDb[]): string | null {
  if (!busId) return null
  const bus = buses.find((item) => item.id === busId)
  return bus ? bus.name : admin.pdf.yes
}

function sortBuses(buses: BusRowDb[]): BusRowDb[] {
  return [...buses].sort((a, b) => {
    if (a.direction !== b.direction) return a.direction === 'outbound' ? -1 : 1
    return (
      a.position - b.position ||
      a.departure_time.localeCompare(b.departure_time) ||
      a.name.localeCompare(b.name, 'es')
    )
  })
}

/** PDF 2: estado, acompanantes, telefonos, correo y autobuses de todos. */
export async function downloadGuestsPdf(
  guests: GuestRowDb[],
  buses: BusRowDb[],
): Promise<void> {
  const { doc, autoTable } = await createPdfDocument(
    admin.pdf.guestsTitle,
    admin.pdf.guestsDescription,
  )
  const stats = computeGuestStats(guests, [])
  const sorted = [...guests].sort(sortByName)

  const headerY = drawHeader(doc, admin.pdf.guestsTitle, admin.pdf.guestsDescription)
  drawSummaryLine(
    doc,
    `${admin.dashboard.totalLabel}: ${stats.total}   ·   ${admin.status.attending}: ${stats.confirmed}   ·   ${admin.status.pending}: ${stats.pending}   ·   ${admin.status.notAttending}: ${stats.declined}`,
    headerY,
  )

  if (sorted.length === 0) {
    drawEmptyMessage(doc, admin.pdf.noGuests, headerY + 10)
  } else {
    const body = sorted.map((guest) => {
      const going = guest.attending === true
      const outbound = assignedBusLabel(guest.bus_outbound_id, buses)
      const busReturn = assignedBusLabel(guest.bus_return_id, buses)
      return [
        guest.full_name,
        guest.phone,
        guest.email ?? admin.pdf.none,
        guestStatusLabel(guest),
        going ? String(guest.companions) : admin.pdf.none,
        going ? (outbound ?? admin.pdf.no) : admin.pdf.none,
        going ? (busReturn ?? admin.pdf.no) : admin.pdf.none,
      ]
    })

    autoTable(
      doc,
      buildTableOptions(
        headerY + 4.5,
        [
          [
            admin.pdf.tableGuestColumn,
            admin.pdf.tablePhoneColumn,
            admin.pdf.tableEmailColumn,
            admin.pdf.tableStatusColumn,
            admin.pdf.tableCompanionsColumn,
            admin.pdf.tableBusOutboundColumn,
            admin.pdf.tableBusReturnColumn,
          ],
        ],
        body,
        {
          0: { cellWidth: 38, fontStyle: 'bold' },
          1: { cellWidth: 22 },
          2: { cellWidth: 34, fontSize: 7.8 },
          3: { cellWidth: 18, fontSize: 8.2 },
          4: { cellWidth: 12, halign: 'center' },
          5: { cellWidth: 29, fontSize: 7.8 },
          6: { cellWidth: 29, fontSize: 7.8 },
        },
      ),
    )
  }

  drawFooters(doc)
  saveDocument(doc, 'invitados')
}

/** PDF 3: canciones ordenadas por votos para el DJ. */
export async function downloadSongsPdf(songs: SongSuggestionRowDb[]): Promise<void> {
  const { doc, autoTable } = await createPdfDocument(
    admin.pdf.songsTitle,
    admin.pdf.songsDescription,
  )
  const sorted = [...songs].sort(
    (a, b) => b.votes_count - a.votes_count || a.created_at.localeCompare(b.created_at),
  )
  const totalVotes = sorted.reduce((sum, song) => sum + song.votes_count, 0)

  const headerY = drawHeader(doc, admin.pdf.songsTitle, admin.pdf.songsDescription)
  const votesLabel = totalVotes === 1 ? admin.songs.votesSingular : admin.songs.votesPlural
  drawSummaryLine(
    doc,
    `${formatTemplate(admin.songs.countLabel, { shown: sorted.length })}   ·   ${totalVotes} ${votesLabel}`,
    headerY,
  )

  if (sorted.length === 0) {
    drawEmptyMessage(doc, admin.pdf.songsEmpty, headerY + 10)
  } else {
    const body = sorted.map((song, index) => [
      String(index + 1),
      song.track_name,
      song.artist_names,
      String(song.votes_count),
    ])

    autoTable(
      doc,
      buildTableOptions(
        headerY + 4.5,
        [
          [
            admin.pdf.songsRankColumn,
            admin.pdf.songsTitleColumn,
            admin.pdf.songsArtistColumn,
            admin.pdf.songsVotesColumn,
          ],
        ],
        body,
        {
          0: { cellWidth: 10, halign: 'center', textColor: SOFT },
          1: { cellWidth: 80, fontStyle: 'bold' },
          2: { cellWidth: 72 },
          3: { cellWidth: 20, halign: 'center', fontStyle: 'bold', textColor: OLIVE },
        },
      ),
    )
  }

  drawFooters(doc)
  saveDocument(doc, 'canciones')
}

/** PDF 4: invitados confirmados agrupados por mesa y pendientes de asignar. */
export async function downloadTablesPdf(
  guests: GuestRowDb[],
  tables: TableRowDb[],
): Promise<void> {
  const { doc, autoTable } = await createPdfDocument(
    admin.pdf.tablesTitle,
    admin.pdf.tablesDescription,
  )

  const confirmed = guests.filter((guest) => guest.attending === true).sort(sortByName)
  const sortedTables = [...tables].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name, 'es'),
  )
  const tableIds = new Set(sortedTables.map((table) => table.id))
  const unassigned = confirmed.filter(
    (guest) => !guest.table_id || !tableIds.has(guest.table_id),
  )

  let y = drawHeader(doc, admin.pdf.tablesTitle, admin.pdf.tablesDescription)

  if (confirmed.length === 0) {
    drawEmptyMessage(doc, admin.pdf.noConfirmedGuests, y + 2)
    drawFooters(doc)
    saveDocument(doc, 'mesas')
    return
  }

  if (sortedTables.length === 0) {
    drawSummaryLine(doc, admin.pdf.tablesEmpty, y)
    y += 8
  }

  for (const table of sortedTables) {
    const members = confirmed
      .filter((guest) => guest.table_id === table.id)
      .sort(sortByName)
    const seats = members.reduce((sum, guest) => sum + 1 + guest.companions, 0)

    if (y > 248) {
      doc.addPage()
      y = 22
    }

    doc.setFont('times', 'bold')
    doc.setFontSize(14)
    doc.setTextColor(...INK)
    doc.text(`${admin.pdf.tableLabel} ${table.name}`, MARGIN, y)

    const shapeLabel =
      table.shape === 'round' ? admin.pdf.tableShapeRound : admin.pdf.tableShapeRectangular
    drawSummaryLine(
      doc,
      `${shapeLabel}   ·   ${seats} / ${table.capacity} ${admin.pdf.tableSeatsLabel}`,
      y + 5,
    )
    y += 9

    if (members.length === 0) {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(9)
      doc.setTextColor(...SOFT)
      doc.text(admin.pdf.tableNoGuests, MARGIN, y + 2)
      y += 11
    } else {
      const body = members.map((guest) => [
        guest.full_name,
        String(guest.companions),
        String(1 + guest.companions),
      ])
      autoTable(
        doc,
        buildTableOptions(
          y,
          [
            [
              admin.pdf.tableGuestColumn,
              admin.pdf.tableCompanionsColumn,
              admin.pdf.tablePeopleColumn,
            ],
          ],
          body,
          {
            0: { cellWidth: 112, fontStyle: 'bold' },
            1: { cellWidth: 35, halign: 'center' },
            2: { cellWidth: 35, halign: 'center' },
          },
        ),
      )
      y = getFinalY(doc) + 11
    }
  }

  if (y > 245) {
    doc.addPage()
    y = 22
  }

  doc.setFont('times', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(...INK)
  doc.text(admin.pdf.unassignedTitle, MARGIN, y)
  drawSummaryLine(doc, admin.pdf.unassignedNote, y + 5)
  y += 9

  if (unassigned.length === 0) {
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    doc.setTextColor(...SOFT)
    doc.text(admin.pdf.unassignedEmpty, MARGIN, y + 2)
  } else {
    const body = unassigned.map((guest) => [
      guest.full_name,
      String(guest.companions),
      guest.phone,
    ])
    autoTable(
      doc,
      buildTableOptions(
        y,
        [
          [
            admin.pdf.tableGuestColumn,
            admin.pdf.tableCompanionsColumn,
            admin.pdf.tablePhoneColumn,
          ],
        ],
        body,
        {
          0: { cellWidth: 92, fontStyle: 'bold' },
          1: { cellWidth: 34, halign: 'center' },
          2: { cellWidth: 56 },
        },
      ),
    )
  }

  drawFooters(doc)
  saveDocument(doc, 'mesas')
}

/** PDF 5: pasajeros, plazas y ocupación de cada autobús de ida y vuelta. */
export async function downloadBusesPdf(
  guests: GuestRowDb[],
  buses: BusRowDb[],
): Promise<void> {
  const { doc, autoTable } = await createPdfDocument(
    admin.pdf.busesTitle,
    admin.pdf.busesDescription,
  )

  const headerY = drawHeader(doc, admin.pdf.busesTitle, admin.pdf.busesDescription)
  const sortedBuses = sortBuses(buses)
  const confirmed = guests.filter((guest) => guest.attending === true).sort(sortByName)

  if (sortedBuses.length === 0) {
    drawEmptyMessage(doc, admin.pdf.busesEmpty, headerY + 2)
    drawFooters(doc)
    saveDocument(doc, 'autobuses')
    return
  }

  let y = headerY + 2

  for (const [index, bus] of sortedBuses.entries()) {
    if (index > 0 && y > 228) {
      doc.addPage()
      y = 22
    }

    const passengers = confirmed.filter((guest) =>
      bus.direction === 'outbound'
        ? guest.bus_outbound_id === bus.id
        : guest.bus_return_id === bus.id,
    )
    const usedSeats = passengers.reduce((sum, guest) => sum + 1 + guest.companions, 0)
    const seatsLeft = Math.max(0, bus.capacity - usedSeats)
    const directionLabel =
      bus.direction === 'outbound'
        ? admin.pdf.busDirectionOutbound
        : admin.pdf.busDirectionReturn
    const stops = Array.isArray(bus.stops)
      ? bus.stops
          .map((stop) => normalizeLocation(stop).name)
          .filter((name) => name.length > 0)
      : []

    doc.setFont('times', 'bold')
    doc.setFontSize(14)
    doc.setTextColor(...INK)
    doc.text(`${directionLabel} · ${bus.name} · ${bus.departure_time}`, MARGIN, y)

    let metaY = drawWrappedSummary(
      doc,
      `${admin.pdf.busRouteLabel}: ${bus.origin} → ${bus.destination}`,
      y + 5.2,
    )
    if (stops.length > 0) {
      metaY = drawWrappedSummary(
        doc,
        `${admin.pdf.busStopsLabel}: ${stops.join(' · ')}`,
        metaY,
      )
    }
    metaY = drawWrappedSummary(
      doc,
      `${formatTemplate(admin.pdf.busOccupancyLabel, {
        used: usedSeats,
        capacity: bus.capacity,
      })}   ·   ${formatTemplate(admin.pdf.busSeatsLeftLabel, { left: seatsLeft })}`,
      metaY,
    )

    if (passengers.length === 0) {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(9)
      doc.setTextColor(...SOFT)
      doc.text(admin.pdf.busPassengersEmpty, MARGIN, metaY + 3)
      y = metaY + 14
      continue
    }

    const body = passengers.map((guest) => [
      guest.full_name,
      String(guest.companions),
      String(1 + guest.companions),
      guest.phone,
    ])

    autoTable(
      doc,
      buildTableOptions(
        metaY + 2,
        [
          [
            admin.pdf.tableGuestColumn,
            admin.pdf.tableCompanionsColumn,
            admin.pdf.tablePeopleColumn,
            admin.pdf.tablePhoneColumn,
          ],
        ],
        body,
        {
          0: { cellWidth: 80, fontStyle: 'bold' },
          1: { cellWidth: 30, halign: 'center' },
          2: { cellWidth: 30, halign: 'center' },
          3: { cellWidth: 42 },
        },
      ),
    )
    y = getFinalY(doc) + 12
  }

  drawFooters(doc)
  saveDocument(doc, 'autobuses')
}
