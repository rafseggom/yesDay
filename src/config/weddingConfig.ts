/**
 * Configuracion central de la web de boda.
 *
 * Todos los textos, nombres, fechas, lugares, enlaces, horarios, datos
 * bancarios y URLs de imagenes viven aqui. Los componentes no deberian
 * contener texto visible propio: si necesitas cambiar algo de la web,
 * cambialo en este archivo.
 *
 * Los valores marcados con "PLACEHOLDER" son de ejemplo y deben
 * sustituirse por los datos reales antes de publicar.
 */

export type MenuId = 'adult' | 'child' | 'vegan' | 'glutenFree'

export type ScheduleIcon =
  | 'ceremony'
  | 'cocktail'
  | 'dinner'
  | 'toast'
  | 'music'
  | 'bus'

export type QuickLinkId = 'directions' | 'bus' | 'tableFinder' | 'gallery'

export interface SectionCopy {
  eyebrow: string
  title: string
  description: string
}

export interface Person {
  firstName: string
}

export interface LocationInfo {
  id: 'ceremony' | 'celebration'
  label: string
  name: string
  address: string
  /** Hora local en formato 24h, por ejemplo "18:00". */
  time: string
  /** Duracion del evento en minutos para generar el archivo .ics. */
  durationMinutes: number
  notes: string
  mapsUrl: string
  mapCtaLabel: string
  calendarCtaLabel: string
}

export interface TimelineItem {
  id: string
  time: string
  title: string
  description: string
  icon: ScheduleIcon
}

export interface MenuOption {
  id: MenuId
  label: string
  description: string
}

export interface BusRoute {
  id: string
  label: string
  time: string
  from: string
  to: string
}

export type FaqItem =
  | { id: string; kind: 'text'; question: string; answer: string }
  | { id: string; kind: 'bus'; question: string }

export interface QuickLink {
  id: QuickLinkId
  label: string
  description: string
}

export interface WeddingConfig {
  site: {
    /** Nombre del proyecto o marca de la web. */
    name: string
    tagline: string
    /** URL publica de la web (PLACEHOLDER). */
    url: string
    locale: string
    timeZone: string
    seo: {
      title: string
      description: string
    }
  }
  couple: {
    bride: Person
    groom: Person
    monogram: string
    hashtag: string
  }
  wedding: {
    /** Fecha y hora de inicio de la ceremonia en ISO 8601 con zona horaria (PLACEHOLDER). */
    dateISO: string
    city: string
    /** Fecha limite para confirmar o modificar la asistencia (PLACEHOLDER). */
    rsvpDeadlineISO: string
    /** Dias antes de la boda en los que se activa el Modo Dia B. */
    dayBDaysBefore: number
  }
  nav: {
    /** Etiqueta accesible de los menus de navegacion. */
    menuLabel: string
    home: string
    location: string
    timeline: string
    rsvp: string
    music: string
    timeCapsule: string
    gifts: string
    faqs: string
  }
  hero: {
    eyebrow: string
    lead: string
    /** URL de la fotografia principal (PLACEHOLDER local). */
    image: string
    imageAlt: string
    ctaLabel: string
    secondaryCtaLabel: string
    countdown: {
      label: string
      units: {
        days: string
        hours: string
        minutes: string
        seconds: string
      }
      finished: string
    }
  }
  locations: {
    section: SectionCopy
    ceremony: LocationInfo
    celebration: LocationInfo
  }
  calendar: {
    /** Dominio usado para construir el UID de los eventos .ics. */
    uidDomain: string
    /** Prefijo del nombre de archivo .ics generado. */
    filenamePrefix: string
    /** Textos del panel para anadir un evento al calendario. */
    dialog: {
      title: string
      description: string
      closeLabel: string
      googleLabel: string
      googleHint: string
      appleLabel: string
      appleHint: string
      outlookLabel: string
      outlookHint: string
      footnote: string
    }
  }
  timeline: {
    section: SectionCopy
    items: TimelineItem[]
  }
  rsvp: {
    section: SectionCopy
    deadlinePrefix: string
    deadlineNote: string
    auth: {
      title: string
      description: string
      phoneLabel: string
      phonePlaceholder: string
      pinLabel: string
      pinPlaceholder: string
      submitLabel: string
      submittingLabel: string
      greeting: string
      logoutLabel: string
      errors: {
        invalidCredentials: string
        invalidFormat: string
        locked: string
        sessionExpired: string
        generic: string
      }
    }
    form: {
      title: string
      nameLabel: string
      namePlaceholder: string
      nameRequiredError: string
      attendanceLabel: string
      attendanceYes: string
      attendanceNo: string
      companionsLabel: string
      companionsHint: string
      companionsNone: string
      menuLabel: string
      menuHint: string
      menuOptions: MenuOption[]
      allergiesLabel: string
      allergiesPlaceholder: string
      busLabel: string
      busHint: string
      busOutboundLabel: string
      busOutboundHint: string
      busReturnLabel: string
      busReturnHint: string
      emailLabel: string
      emailOptionalTag: string
      emailPlaceholder: string
      emailHint: string
      submitLabel: string
      submittingLabel: string
      successTitle: string
      successMessage: string
      errorMessage: string
    }
  }
  music: {
    section: SectionCopy
    searchLabel: string
    searchPlaceholder: string
    searchHint: string
    clearSearchLabel: string
    searchResultsLabel: string
    searchingLabel: string
    noResults: string
    searchError: string
    addLabel: string
    addingLabel: string
    alreadyAddedLabel: string
    addedMessage: string
    addError: string
    duplicateHint: string
    playlistTitle: string
    playlistLoading: string
    playlistError: string
    playlistEmpty: string
    voteLabel: string
    votedLabel: string
    voteError: string
    votesSingular: string
    votesPlural: string
  }
  timeCapsule: {
    section: SectionCopy
    noticeTitle: string
    noticeText: string
    nameLabel: string
    namePlaceholder: string
    messageLabel: string
    messagePlaceholder: string
    messageHint: string
    maxLength: number
    submitLabel: string
    submittingLabel: string
    successTitle: string
    successMessage: string
    validationError: string
    errorMessage: string
    anotherLabel: string
    lockedMessage: string
  }
  faqs: {
    section: SectionCopy
    items: FaqItem[]
  }
  bus: {
    intro: string
    outboundTitle: string
    returnTitle: string
    outbound: BusRoute[]
    return: BusRoute[]
    note: string
  }
  bank: {
    section: SectionCopy
    ibanLabel: string
    /** PLACEHOLDER: IBAN de ejemplo, no valido para transferencias reales. */
    iban: string
    holderLabel: string
    holder: string
    conceptLabel: string
    concept: string
    copyLabel: string
    copiedLabel: string
    copyError: string
  }
  dayB: {
    banner: {
      eyebrow: string
      title: string
      message: string
    }
    quickLinksTitle: string
    quickLinks: QuickLink[]
  }
  tableFinder: {
    section: SectionCopy
    inputLabel: string
    inputPlaceholder: string
    hint: string
    submitLabel: string
    searchingLabel: string
    foundLabel: string
    tableLabel: string
    companionsNote: string
    multipleHint: string
    shapeRound: string
    shapeRectangular: string
    notFoundTitle: string
    notFoundMessage: string
    errorMessage: string
    disabledMessage: string
  }
  gallery: {
    section: SectionCopy
    takePhotoLabel: string
    uploadLabel: string
    uploadHint: string
    emptyLabel: string
    loadingLabel: string
    uploadingLabel: string
    successLabel: string
    partialErrorLabel: string
    errorLabel: string
    disabledMessage: string
    loadMoreLabel: string
    photoCountLabel: string
    photoCountSingularLabel: string
    photoAlt: string
    photosLabel: string
    uploadingProgressLabel: string
    tooManyFilesLabel: string
    viewPhotoLabel: string
    closePhotoLabel: string
    downloadPhotoLabel: string
    downloadAlbumLabel: string
    downloadAlbumHint: string
    zipPreparingLabel: string
    zipFetchingLabel: string
    zipCompressingLabel: string
    zipReadyMessage: string
    zipPartialMessage: string
    zipError: string
    maxFilesPerUpload: number
    maxSizeMB: number
    acceptedTypes: string
    captureMode: 'environment' | 'user'
  }
  admin: {
    appName: string
    manifestDescription: string
    confirmLabel: string
    cancelLabel: string
    header: {
      badge: string
      logoutLabel: string
      refreshLabel: string
      refreshingLabel: string
      viewSiteLabel: string
    }
    backToPanelLabel: string
    login: {
      title: string
      description: string
      emailLabel: string
      emailPlaceholder: string
      passwordLabel: string
      passwordPlaceholder: string
      showPasswordLabel: string
      hidePasswordLabel: string
      submitLabel: string
      submittingLabel: string
      backToSiteLabel: string
      errors: {
        invalidCredentials: string
        emailProviderDisabled: string
        emailNotConfirmed: string
        invalidEmail: string
        unprocessable: string
        rateLimited: string
        userBanned: string
        weakPassword: string
        notConfigured: string
        generic: string
      }
    }
    nav: {
      label: string
      dashboard: string
      guests: string
      tables: string
      songs: string
      capsule: string
      gallery: string
      settings: string
    }
    states: {
      loading: string
      loadError: string
      saveError: string
    }
    status: {
      attending: string
      pending: string
      notAttending: string
    }
    dashboard: {
      title: string
      description: string
      totalLabel: string
      totalHint: string
      confirmedLabel: string
      confirmedHint: string
      pendingLabel: string
      pendingHint: string
      declinedLabel: string
      declinedHint: string
      menusLabel: string
      menusHint: string
      menuUnsetLabel: string
      allergiesLabel: string
      allergiesHint: string
      busLabel: string
      busOutboundLabel: string
      busReturnLabel: string
      busHint: string
      pdfTitle: string
      pdfDescription: string
    }
    pdf: {
      downloadLabel: string
      generatingLabel: string
      error: string
      cateringTitle: string
      cateringDescription: string
      guestsTitle: string
      guestsDescription: string
      songsTitle: string
      songsDescription: string
      tablesTitle: string
      tablesDescription: string
      generatedOn: string
      pageLabel: string
      ofLabel: string
      cateringSummaryPeople: string
      noAllergies: string
      noMenu: string
      noGuests: string
      noConfirmedGuests: string
      tableGuestColumn: string
      tablePhoneColumn: string
      tableEmailColumn: string
      tableStatusColumn: string
      tableCompanionsColumn: string
      tablePeopleColumn: string
      tableBusOutboundColumn: string
      tableBusReturnColumn: string
      tableMenuColumn: string
      tableAllergiesColumn: string
      songsRankColumn: string
      songsTitleColumn: string
      songsArtistColumn: string
      songsVotesColumn: string
      songsEmpty: string
      tablesEmpty: string
      tableLabel: string
      tableSeatsLabel: string
      tableNoGuests: string
      tableShapeRound: string
      tableShapeRectangular: string
      unassignedTitle: string
      unassignedEmpty: string
      unassignedNote: string
      yes: string
      no: string
      none: string
    }
    guests: {
      title: string
      description: string
      countLabel: string
      searchLabel: string
      searchPlaceholder: string
      filterStatusLabel: string
      filterStatusAll: string
      filterMenuLabel: string
      filterMenuAll: string
      filterMenuNone: string
      filterBusLabel: string
      filterBusAll: string
      filterBusOutbound: string
      filterBusReturn: string
      clearFiltersLabel: string
      emptyListTitle: string
      emptyListMessage: string
      emptyFilterTitle: string
      emptyFilterMessage: string
      addLabel: string
      newTitle: string
      editTitle: string
      whatsappLabel: string
      whatsappMessage: string
      whatsappActionLabel: string
      editActionLabel: string
      deleteActionLabel: string
      pinResetActionLabel: string
      pinSetLabel: string
      pinMissingLabel: string
      resetPinConfirm: string
      deleteConfirm: string
      createdMessage: string
      updatedMessage: string
      deletedMessage: string
      pinResetMessage: string
      actionError: string
      busOutboundShort: string
      busReturnShort: string
      actionsColumn: string
      form: {
        nameLabel: string
        namePlaceholder: string
        phoneLabel: string
        phonePlaceholder: string
        phoneHint: string
        emailLabel: string
        emailPlaceholder: string
        statusLabel: string
        statusPending: string
        statusAttending: string
        statusNotAttending: string
        companionsLabel: string
        companionsHint: string
        companionsNone: string
        menuLabel: string
        menuNone: string
        allergiesLabel: string
        allergiesPlaceholder: string
        busLabel: string
        busOutboundLabel: string
        busReturnLabel: string
        saveLabel: string
        savingLabel: string
        errors: {
          nameRequired: string
          phoneInvalid: string
          emailInvalid: string
          duplicatePhone: string
          generic: string
        }
      }
    }
    songs: {
      title: string
      description: string
      countLabel: string
      emptyTitle: string
      emptyMessage: string
      votesSingular: string
      votesPlural: string
      deleteLabel: string
      deleteConfirm: string
      deleteError: string
      deletedMessage: string
      downloadPdfLabel: string
    }
    capsule: {
      title: string
      description: string
      lockedTitle: string
      lockedMessage: string
      emptyTitle: string
      emptyMessage: string
      countSingular: string
      countPlural: string
      messagesLabel: string
    }
    settings: {
      title: string
      description: string
      dayBTitle: string
      dayBDescription: string
      dayBAuto: string
      dayBAutoHint: string
      dayBEnabledHint: string
      dayBDisabledHint: string
      dayBOn: string
      dayBOff: string
      dayBStatusActive: string
      dayBStatusInactive: string
      tableFinderTitle: string
      tableFinderDescription: string
      galleryTitle: string
      galleryDescription: string
      enabledLabel: string
      disabledLabel: string
      savedMessage: string
      errorMessage: string
      weddingDateLabel: string
      weddingDateHint: string
    }
    tableManager: {
      title: string
      description: string
      confirmedOnlyNote: string
      addTableLabel: string
      newTableTitle: string
      editTableTitle: string
      unassignedTitle: string
      unassignedHint: string
      unassignedEmpty: string
      noConfirmedGuests: string
      tablesEmptyTitle: string
      tablesEmptyMessage: string
      tableEmpty: string
      seatsLabel: string
      overCapacityLabel: string
      shapeRound: string
      shapeRectangular: string
      shapeLabel: string
      editActionLabel: string
      deleteActionLabel: string
      deleteConfirm: string
      createdMessage: string
      updatedMessage: string
      deletedMessage: string
      assignedMessage: string
      unassignedMessage: string
      selectedBanner: string
      cancelSelectionLabel: string
      unassignLabel: string
      assignHereLabel: string
      actionError: string
      dragHint: string
      listLabel: string
      form: {
        nameLabel: string
        namePlaceholder: string
        capacityLabel: string
        capacityHint: string
        saveLabel: string
        savingLabel: string
        errors: {
          nameRequired: string
          capacityInvalid: string
          duplicateName: string
          generic: string
        }
      }
    }
    spotify: {
      title: string
      description: string
      notConnectedLabel: string
      connectedLabel: string
      connectLabel: string
      connectingLabel: string
      disconnectLabel: string
      disconnectConfirm: string
      disconnectedMessage: string
      createPlaylistLabel: string
      creatingPlaylistLabel: string
      createPlaylistSuccess: string
      syncLabel: string
      syncingLabel: string
      syncSuccess: string
      openPlaylistLabel: string
      playlistHint: string
      playlistName: string
      playlistDescription: string
      callbackSuccessMessage: string
      errors: {
        callbackState: string
        callbackMissing: string
        notConfigured: string
        unauthorized: string
        notConnected: string
        noPlaylist: string
        forbidden: string
        rateLimited: string
        syncFailed: string
        generic: string
      }
    }
    gallery: {
      title: string
      description: string
      countLabel: string
      hiddenNotice: string
      emptyTitle: string
      emptyMessage: string
      loadError: string
      loadMoreLabel: string
      selectPhotoLabel: string
      deletePhotoLabel: string
      zipAllLabel: string
      zipSelectedLabel: string
      selectedCountLabel: string
      selectAllLabel: string
      clearSelectionLabel: string
      deleteSelectedLabel: string
      refreshLabel: string
      deletingLabel: string
      zipFetchingLabel: string
      zipCompressingLabel: string
      zipReadyMessage: string
      zipPartialMessage: string
      zipError: string
      deleteOneConfirm: string
      deleteManyConfirm: string
      deletedOneMessage: string
      deletedManyMessage: string
      deleteError: string
    }
  }
  footer: {
    thanks: string
    note: string
    navLabel: string
    adminLinkLabel: string
  }
  common: {
    skipToContent: string
    loading: string
    error: string
    retry: string
    close: string
    back: string
    backToHome: string
    openMenu: string
    closeMenu: string
    notFoundTitle: string
    notFoundMessage: string
    goHome: string
  }
}

export const weddingConfig = {
  site: {
    name: 'Brindis',
    tagline: 'Nuestra boda',
    url: 'https://brindis.example.com',
    locale: 'es-ES',
    timeZone: 'Europe/Madrid',
    seo: {
      title: 'Isabel y Javi · Nuestra boda',
      description:
        'El 4 de septiembre de 2027 Isabel y Javi se casan. Consulta los detalles, confirma tu asistencia, propón música y déjales un mensaje para el futuro.',
    },
  },
  couple: {
    // Nombres reales de los novios (de momento solo los nombres, sin apellidos).
    bride: { firstName: 'Isabel' },
    groom: { firstName: 'Javi' },
    monogram: 'I & J',
    hashtag: '#IsabelYJavi',
  },
  wedding: {
    // Sabado 4 de septiembre de 2027. La hora (18:00, hora peninsular) es PLACEHOLDER.
    dateISO: '2027-09-04T18:00:00+02:00',
    city: 'Sevilla',
    // PLACEHOLDER: fecha limite orientativa para confirmar.
    rsvpDeadlineISO: '2027-07-31T23:59:59+02:00',
    dayBDaysBefore: 7,
  },
  nav: {
    menuLabel: 'Menú principal',
    home: 'Inicio',
    location: 'Dónde y cuándo',
    timeline: 'Itinerario',
    rsvp: 'Confirmar',
    music: 'Música',
    timeCapsule: 'Cápsula',
    gifts: 'Regalos',
    faqs: 'Info útil',
  },
  hero: {
    eyebrow: 'Nos casamos',
    lead: 'Hay días que se recuerdan toda la vida. Nos encantaría que este fuera uno de ellos, a tu lado.',
    image: '/images/hero-placeholder.svg',
    imageAlt:
      'Ilustración de un paisaje entre colinas que ocupa el lugar de la fotografía de los novios',
    ctaLabel: 'Confirmar asistencia',
    secondaryCtaLabel: 'Descubrir el día',
    countdown: {
      label: 'Falta muy poco para decir sí',
      units: {
        days: 'Días',
        hours: 'Horas',
        minutes: 'Minutos',
        seconds: 'Segundos',
      },
      finished: 'Hoy es el gran día',
    },
  },
  locations: {
    section: {
      eyebrow: 'Dónde y cuándo',
      title: 'El gran día',
      description:
        'Estos son los dos lugares de celebración. Guarda la ubicación y añade el evento a tu calendario.',
    },
    // PLACEHOLDER: ubicaciones de ejemplo.
    ceremony: {
      id: 'ceremony',
      label: 'Ceremonia',
      name: 'Parroquia de San Miguel',
      address: 'Plaza del Salvador, 5, 41004 Sevilla',
      time: '18:00',
      durationMinutes: 60,
      notes: 'Te esperamos en la puerta principal quince minutos antes.',
      mapsUrl: 'https://maps.google.com/?q=Plaza+del+Salvador+Sevilla',
      mapCtaLabel: 'Cómo llegar',
      calendarCtaLabel: 'Añadir al calendario',
    },
    celebration: {
      id: 'celebration',
      label: 'Celebración',
      name: 'Finca El Olivar',
      address: 'Carretera de la Sierra, km 12, 41000 Sevilla',
      time: '20:00',
      durationMinutes: 480,
      notes: 'Cóctel de bienvenida en los jardines y cena bajo las estrellas.',
      mapsUrl: 'https://maps.google.com/?q=Finca+El+Olivar+Sevilla',
      mapCtaLabel: 'Cómo llegar',
      calendarCtaLabel: 'Añadir al calendario',
    },
  },
  calendar: {
    uidDomain: 'brindis.example.com',
    filenamePrefix: 'boda-isabel-y-javi',
    dialog: {
      title: 'Añadir a tu calendario',
      description:
        'Elige tu calendario. El evento se abrirá ya rellenado con la fecha, la hora y el lugar; solo tienes que comprobarlo y guardarlo.',
      closeLabel: 'Cerrar',
      googleLabel: 'Google Calendar',
      googleHint:
        'Se abre con el evento listo para guardar. En Android se abre la app si la tienes instalada.',
      appleLabel: 'Apple Calendar / iPhone',
      appleHint:
        'En iPhone y iPad se abre la opción nativa para añadir el evento a tu calendario. En Mac y ordenador descarga el archivo .ics.',
      outlookLabel: 'Outlook',
      outlookHint: 'Se abre con el evento listo para guardar.',
      footnote:
        '¿Usas otro calendario? El archivo .ics de Apple Calendar también funciona en la mayoría de apps.',
    },
  },
  timeline: {
    section: {
      eyebrow: 'Itinerario',
      title: 'Cómo será el día',
      description:
        'Un plan sencillo para que sepas qué esperar en cada momento. Los horarios son orientativos.',
    },
    items: [
      {
        id: 'ceremony',
        time: '18:00',
        title: 'Ceremonia',
        description: 'Nos daremos el sí quiero rodeados de las personas que más queremos.',
        icon: 'ceremony',
      },
      {
        id: 'cocktail',
        time: '19:15',
        title: 'Cóctel de bienvenida',
        description: 'Un brindis en los jardines mientras llega el resto de los invitados.',
        icon: 'cocktail',
      },
      {
        id: 'dinner',
        time: '20:30',
        title: 'Cena',
        description: 'Menú servido en las mesas. Consulta las opciones disponibles al confirmar.',
        icon: 'dinner',
      },
      {
        id: 'toast',
        time: '22:00',
        title: 'Brindis y tarta',
        description: 'El momento de las palabras bonitas y de compartir el postre.',
        icon: 'toast',
      },
      {
        id: 'party',
        time: '22:30',
        title: 'Fiesta',
        description: 'Música, baile y barra libre hasta que el cuerpo aguante.',
        icon: 'music',
      },
      {
        id: 'bus',
        time: '03:00',
        title: 'Vuelta en autobús',
        description: 'Último autobús de vuelta al centro. Consulta todos los horarios en Info útil.',
        icon: 'bus',
      },
    ],
  },
  rsvp: {
    section: {
      eyebrow: 'Confirmación',
      title: '¿Nos acompañas?',
      description:
        'Nos encantaría contar contigo. Confirma tu asistencia y, si tus planes cambian, vuelve a entrar para actualizarla.',
    },
    deadlinePrefix: 'Confirma antes del',
    deadlineNote:
      'Podrás volver a entrar con tu teléfono y tu PIN para modificar tu respuesta cuando lo necesites.',
    auth: {
      title: 'Accede a tu confirmación',
      description:
        'Introduce tu teléfono y un PIN de 4 dígitos. Si es tu primera vez, el PIN que elijas quedará guardado para que puedas volver cuando quieras.',
      phoneLabel: 'Número de teléfono',
      phonePlaceholder: '600 000 000',
      pinLabel: 'PIN de 4 dígitos',
      pinPlaceholder: '0000',
      submitLabel: 'Entrar',
      submittingLabel: 'Comprobando...',
      greeting: 'Hola de nuevo',
      logoutLabel: 'Cerrar sesión',
      errors: {
        invalidCredentials:
          'El teléfono o el PIN no coinciden. Revísalos e inténtalo de nuevo.',
        invalidFormat: 'Introduce un teléfono válido y un PIN de 4 dígitos.',
        locked: 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
        sessionExpired: 'Tu sesión ha caducado. Vuelve a entrar con tu teléfono y tu PIN.',
        generic: 'No hemos podido comprobar tus datos. Inténtalo de nuevo en unos instantes.',
      },
    },
    form: {
      title: 'Tus datos',
      nameLabel: 'Nombre y apellidos',
      namePlaceholder: 'Tu nombre completo',
      nameRequiredError: 'Escribe tu nombre y apellidos.',
      attendanceLabel: '¿Podrás acompañarnos?',
      attendanceYes: 'Sí, allí estaré',
      attendanceNo: 'No podré ir',
      companionsLabel: 'Acompañantes',
      companionsHint: 'Personas que vienen contigo, sin incluirte a ti.',
      companionsNone: 'Sin acompañantes',
      menuLabel: 'Menú',
      menuHint: 'Elige la opción que mejor se adapte a ti.',
      menuOptions: [
        {
          id: 'adult',
          label: 'Menú adulto',
          description: 'Entrantes, plato principal y postre.',
        },
        {
          id: 'child',
          label: 'Menú infantil',
          description: 'Para los más pequeños.',
        },
        {
          id: 'vegan',
          label: 'Menú vegano',
          description: 'Sin ingredientes de origen animal.',
        },
        {
          id: 'glutenFree',
          label: 'Menú sin gluten',
          description: 'Apto para celíacos.',
        },
      ],
      allergiesLabel: 'Alergias o intolerancias',
      allergiesPlaceholder: 'Cuéntanos si hay algo que debamos saber (opcional)',
      busLabel: 'Autobús',
      busHint: 'Habrá autobuses entre el centro y la finca. Marca lo que necesites.',
      busOutboundLabel: 'Autobús de ida',
      busOutboundHint: 'Ida a la celebración.',
      busReturnLabel: 'Autobús de vuelta',
      busReturnHint: 'Vuelta al centro al terminar la fiesta.',
      emailLabel: 'Correo electrónico',
      emailOptionalTag: 'opcional',
      emailPlaceholder: 'tucorreo@ejemplo.com',
      emailHint: 'Solo lo usaremos para enviarte un recordatorio una semana antes.',
      submitLabel: 'Guardar confirmación',
      submittingLabel: 'Guardando...',
      successTitle: 'Confirmación guardada',
      successMessage:
        'Gracias por responder. Puedes volver a entrar cuando quieras para cambiar tus datos.',
      errorMessage: 'No hemos podido guardar tu confirmación. Inténtalo de nuevo.',
    },
  },
  music: {
    section: {
      eyebrow: 'Música',
      title: 'La banda sonora',
      description:
        'Ayúdanos a elegir la música que sonará en la fiesta. Busca tus canciones favoritas, añádelas y vota por las que más te gusten.',
    },
    searchLabel: 'Buscar canciones o artistas',
    searchPlaceholder: 'Canción o artista',
    searchHint: 'Escribe al menos 3 caracteres para buscar.',
    clearSearchLabel: 'Borrar búsqueda',
    searchResultsLabel: 'Resultados de la búsqueda',
    searchingLabel: 'Buscando...',
    noResults: 'No encontramos resultados para esa búsqueda.',
    searchError: 'El buscador no está disponible ahora mismo. Inténtalo de nuevo en unos instantes.',
    addLabel: 'Añadir',
    addingLabel: 'Añadiendo...',
    alreadyAddedLabel: 'En la lista',
    addedMessage: 'Canción añadida a la lista.',
    addError: 'No se pudo añadir la canción. Inténtalo de nuevo.',
    duplicateHint: 'Si una canción ya está en la lista, puedes votarla para que suene.',
    playlistTitle: 'Canciones propuestas',
    playlistLoading: 'Cargando la lista de canciones...',
    playlistError: 'No se pudo cargar la lista de canciones.',
    playlistEmpty:
      'Todavía no hay canciones propuestas. Busca arriba y sé el primero en añadir una.',
    voteLabel: 'Votar',
    votedLabel: 'Votada',
    voteError: 'No se pudo registrar tu voto. Inténtalo de nuevo.',
    votesSingular: 'voto',
    votesPlural: 'votos',
  },
  timeCapsule: {
    section: {
      eyebrow: 'Cápsula del tiempo',
      title: 'Un mensaje para el futuro',
      description:
        'Déjanos unas palabras, un consejo o una anécdota. Lo guardaremos a buen recaudo y lo abriremos cuando pase la boda.',
    },
    noticeTitle: 'Solo se leerá después de la boda',
    noticeText:
      'Tu mensaje quedará sellado hasta que pase el gran día. Los novios no podrán leerlo antes.',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'Cómo quieres que te recordemos',
    messageLabel: 'Tu mensaje',
    messagePlaceholder: 'Escribe aquí tus palabras para los novios...',
    messageHint: 'Máximo 1000 caracteres.',
    maxLength: 1000,
    submitLabel: 'Sellar mensaje',
    submittingLabel: 'Sellando...',
    successTitle: 'Mensaje sellado',
    successMessage: 'Gracias por dejarnos tus palabras. Las abriremos cuando pase la boda.',
    validationError: 'Escribe tu nombre y tu mensaje antes de sellarlo.',
    errorMessage: 'No se pudo guardar tu mensaje. Inténtalo de nuevo.',
    anotherLabel: 'Escribir otro mensaje',
    lockedMessage: 'La cápsula se abrirá después de la boda.',
  },
  faqs: {
    section: {
      eyebrow: 'Info útil',
      title: 'Todo lo que necesitas saber',
      description: 'Los detalles prácticos para que solo tengas que disfrutar.',
    },
    items: [
      {
        id: 'dress-code',
        kind: 'text',
        question: '¿Cuál es el código de vestimenta?',
        answer:
          'Etiqueta relajada: trajes ligeros y vestidos de cóctel o midi en tonos suaves. La celebración es en el jardín, así que te recomendamos evitar los tacones muy finos.',
      },
      {
        id: 'bus',
        kind: 'bus',
        question: '¿Cómo funciona el autobús?',
      },
    ],
  },
  // PLACEHOLDER: horarios y paradas de autobús de ejemplo.
  bus: {
    intro:
      'Habrá servicio de autobús gratuito entre el centro de la ciudad y la finca. Al confirmar tu asistencia podrás elegir la ida y la vuelta por separado.',
    outboundTitle: 'Ida',
    returnTitle: 'Vuelta',
    outbound: [
      {
        id: 'outbound-1',
        label: 'Primer autobús',
        time: '17:00',
        from: 'Plaza de España (parada principal)',
        to: 'Finca El Olivar',
      },
      {
        id: 'outbound-2',
        label: 'Segundo autobús',
        time: '19:00',
        from: 'Plaza de España (parada principal)',
        to: 'Finca El Olivar',
      },
    ],
    return: [
      {
        id: 'return-1',
        label: 'Primer autobús',
        time: '01:00',
        from: 'Finca El Olivar',
        to: 'Plaza de España (parada principal)',
      },
      {
        id: 'return-2',
        label: 'Último autobús',
        time: '03:00',
        from: 'Finca El Olivar',
        to: 'Plaza de España (parada principal)',
      },
    ],
    note: 'Los autobuses saldrán puntuales. Los horarios son orientativos y pueden ajustarse.',
  },
  // PLACEHOLDER: datos bancarios de ejemplo. El IBAN no es real.
  bank: {
    section: {
      eyebrow: 'Regalos',
      title: 'Un detalle para nosotros',
      description:
        'Tu presencia es nuestro mejor regalo. Si aun así quieres ayudarnos a empezar esta nueva etapa, puedes hacerlo en esta cuenta:',
    },
    ibanLabel: 'IBAN',
    iban: 'ES00 0000 0000 0000 0000 0000',
    holderLabel: 'Titulares',
    holder: 'Isabel y Javi',
    conceptLabel: 'Concepto',
    concept: 'Regalo de boda Isabel y Javi',
    copyLabel: 'Copiar IBAN',
    copiedLabel: 'IBAN copiado',
    copyError: 'No se pudo copiar. Mantén pulsado el IBAN para seleccionarlo.',
  },
  dayB: {
    banner: {
      eyebrow: 'Hoy es el día',
      title: 'Ya está aquí',
      message:
        'Ha llegado el momento de celebrar. Aquí tienes todo lo que necesitas para el gran día.',
    },
    quickLinksTitle: 'Accesos rápidos',
    quickLinks: [
      {
        id: 'directions',
        label: 'Cómo llegar',
        description: 'Ceremonia y celebración',
      },
      {
        id: 'bus',
        label: 'Horarios de bus',
        description: 'Ida y vuelta',
      },
      {
        id: 'tableFinder',
        label: 'Buscador de mesa',
        description: 'Encuentra tu sitio',
      },
      {
        id: 'gallery',
        label: 'Álbum de fotos',
        description: 'Comparte tus fotos',
      },
    ],
  },
  tableFinder: {
    section: {
      eyebrow: 'Buscador de mesa',
      title: '¿Dónde te sientas?',
      description:
        'Escribe tu nombre o el teléfono con el que confirmaste y te diremos en qué mesa estás.',
    },
    inputLabel: 'Nombre o teléfono',
    inputPlaceholder: 'Ej. Lucía o 600 000 000',
    hint: 'Escribe al menos 3 letras de tu nombre o 6 dígitos del teléfono.',
    submitLabel: 'Buscar mi mesa',
    searchingLabel: 'Buscando...',
    foundLabel: 'Te hemos encontrado',
    tableLabel: 'Tu mesa es',
    companionsNote: 'Si vienes con acompañantes, compartiréis mesa.',
    multipleHint: 'Hay varias coincidencias. Busca tu nombre completo o elige la tuya.',
    shapeRound: 'Mesa redonda',
    shapeRectangular: 'Mesa rectangular',
    notFoundTitle: 'No encontramos tu mesa',
    notFoundMessage:
      'Revisa que el nombre o el teléfono coincidan con los de tu confirmación o pregunta al equipo de la boda.',
    errorMessage: 'No se pudo completar la búsqueda. Inténtalo de nuevo.',
    disabledMessage: 'El buscador de mesa se activará el día de la boda.',
  },
  gallery: {
    section: {
      eyebrow: 'Álbum colaborativo',
      title: 'Comparte tus fotos',
      description:
        'Haz fotos desde el móvil o sube las que ya tengas. Entre todos construiremos el recuerdo de este día.',
    },
    takePhotoLabel: 'Hacer una foto',
    uploadLabel: 'Subir fotos',
    uploadHint:
      'Puedes seleccionar varias fotos. Se optimizan en tu móvil antes de subirse.',
    emptyLabel: 'Todavía no hay fotos. Sé el primero en compartir una.',
    loadingLabel: 'Cargando fotos...',
    uploadingLabel: 'Optimizando y subiendo fotos...',
    successLabel: 'Fotos añadidas al álbum. Gracias.',
    partialErrorLabel: 'Algunas fotos no se pudieron subir. Prueba de nuevo con esas.',
    errorLabel: 'No se pudieron subir las fotos. Comprueba tu conexión e inténtalo de nuevo.',
    disabledMessage: 'El álbum de fotos se abrirá el día de la boda.',
    loadMoreLabel: 'Ver más fotos',
    photoCountLabel: 'Mostrando {shown} de {total} fotos',
    photoCountSingularLabel: 'Mostrando 1 foto',
    photoAlt: 'Foto del álbum colaborativo de la boda',
    photosLabel: 'Fotos del álbum colaborativo',
    uploadingProgressLabel: 'Optimizando y subiendo fotos... {done} de {total}',
    tooManyFilesLabel: 'Puedes subir hasta {max} fotos a la vez.',
    viewPhotoLabel: 'Ampliar foto',
    closePhotoLabel: 'Cerrar foto',
    downloadPhotoLabel: 'Descargar foto',
    downloadAlbumLabel: 'Descargar álbum (ZIP)',
    downloadAlbumHint:
      'Puedes guardar cualquier foto o todo el álbum en un archivo ZIP.',
    zipPreparingLabel: 'Preparando el ZIP...',
    zipFetchingLabel: 'Preparando el ZIP... {done} de {total} fotos',
    zipCompressingLabel: 'Comprimiendo el ZIP... {percent}%',
    zipReadyMessage: 'ZIP listo con {count} fotos.',
    zipPartialMessage:
      'Se descargaron {done} de {total} fotos; el resto no se pudo descargar.',
    zipError: 'No se pudo descargar ninguna foto. Inténtalo de nuevo.',
    maxFilesPerUpload: 10,
    maxSizeMB: 20,
    acceptedTypes: 'image/*',
    captureMode: 'environment',
  },
  admin: {
    appName: 'Panel de novios',
    manifestDescription:
      'Panel privado para organizar la boda: invitados, mesas, música y álbum.',
    confirmLabel: 'Sí, continuar',
    cancelLabel: 'Cancelar',
    header: {
      badge: 'Panel privado',
      logoutLabel: 'Cerrar sesión',
      refreshLabel: 'Actualizar datos',
      refreshingLabel: 'Actualizando...',
      viewSiteLabel: 'Ver la web',
    },
    backToPanelLabel: 'Volver al panel',
    login: {
      title: 'Acceso privado',
      description: 'Entra con tu correo y contraseña de administración.',
      emailLabel: 'Correo electrónico',
      emailPlaceholder: 'tunombre@ejemplo.com',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Tu contraseña',
      showPasswordLabel: 'Mostrar contraseña',
      hidePasswordLabel: 'Ocultar contraseña',
      submitLabel: 'Entrar',
      submittingLabel: 'Entrando...',
      backToSiteLabel: 'Volver a la web',
      errors: {
        invalidCredentials: 'Correo o contraseña incorrectos.',
        emailProviderDisabled:
          'El acceso con correo está desactivado en Supabase. En Authentication > Providers > Email, activa «Enable Email provider» y deja desactivado solo el registro de nuevos usuarios.',
        emailNotConfirmed:
          'Tu correo aún no está confirmado en Supabase. Créalo con «Auto Confirm User» o confírmalo desde Authentication > Users.',
        invalidEmail:
          'El correo no tiene un formato válido. Usa una dirección completa, por ejemplo nombre@dominio.com.',
        unprocessable:
          'Supabase ha rechazado la solicitud (422). Comprueba que el proveedor Email está activo, que el usuario existe y que el correo es válido.',
        rateLimited:
          'Demasiados intentos seguidos. Espera unos minutos antes de volver a intentarlo.',
        userBanned: 'Esta cuenta está bloqueada en Supabase Auth.',
        weakPassword:
          'Supabase rechaza esta contraseña por débil. Créala de nuevo con más longitud y variedad.',
        notConfigured: 'Falta configurar las variables de Supabase en este entorno.',
        generic: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      },
    },
    nav: {
      label: 'Secciones del panel',
      dashboard: 'Resumen',
      guests: 'Invitados',
      tables: 'Mesas',
      songs: 'Canciones',
      capsule: 'Cápsula',
      gallery: 'Álbum',
      settings: 'Modos',
    },
    states: {
      loading: 'Cargando el panel...',
      loadError: 'No se pudieron cargar los datos del panel. Inténtalo de nuevo.',
      saveError: 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
    },
    status: {
      attending: 'Confirmado',
      pending: 'Pendiente',
      notAttending: 'No asiste',
    },
    dashboard: {
      title: 'Resumen',
      description: 'Los datos de la boda, de un vistazo.',
      totalLabel: 'Invitados',
      totalHint: 'registros en la lista',
      confirmedLabel: 'Confirmados',
      confirmedHint: 'personas en total',
      pendingLabel: 'Pendientes',
      pendingHint: 'sin responder',
      declinedLabel: 'No asisten',
      declinedHint: 'han dicho que no',
      menusLabel: 'Menús',
      menusHint: 'entre los confirmados',
      menuUnsetLabel: 'Sin menú',
      allergiesLabel: 'Alergias',
      allergiesHint: 'confirmados con alergias',
      busLabel: 'Autobús',
      busOutboundLabel: 'Plazas de ida',
      busReturnLabel: 'Plazas de vuelta',
      busHint: 'por reserva (invitado y acompañantes)',
      pdfTitle: 'Descargas en PDF',
      pdfDescription: 'Documentos listos para imprimir o compartir.',
    },
    pdf: {
      downloadLabel: 'Descargar PDF',
      generatingLabel: 'Generando PDF...',
      error: 'No se pudo generar el PDF. Inténtalo de nuevo.',
      cateringTitle: 'Catering',
      cateringDescription: 'Confirmados, menús y alergias destacadas.',
      guestsTitle: 'Invitados',
      guestsDescription: 'Estado, acompañantes, teléfonos, correo y autobuses.',
      songsTitle: 'Canciones',
      songsDescription: 'Lista ordenada por votos para el DJ.',
      tablesTitle: 'Mesas',
      tablesDescription: 'Invitados agrupados por mesa.',
      generatedOn: 'Generado el',
      pageLabel: 'Página',
      ofLabel: 'de',
      cateringSummaryPeople: 'Comensales confirmados',
      noAllergies: 'Sin alergias',
      noMenu: 'Sin menú',
      noGuests: 'No hay invitados registrados.',
      noConfirmedGuests: 'No hay invitados confirmados.',
      tableGuestColumn: 'Invitado',
      tablePhoneColumn: 'Teléfono',
      tableEmailColumn: 'Correo',
      tableStatusColumn: 'Estado',
      tableCompanionsColumn: 'Acompañantes',
      tablePeopleColumn: 'Personas',
      tableBusOutboundColumn: 'Bus ida',
      tableBusReturnColumn: 'Bus vuelta',
      tableMenuColumn: 'Menú',
      tableAllergiesColumn: 'Alergias / intolerancias',
      songsRankColumn: '#',
      songsTitleColumn: 'Canción',
      songsArtistColumn: 'Artista(s)',
      songsVotesColumn: 'Votos',
      songsEmpty: 'Todavía no hay canciones propuestas.',
      tablesEmpty: 'No hay mesas creadas todavía.',
      tableLabel: 'Mesa',
      tableSeatsLabel: 'plazas',
      tableNoGuests: 'Sin invitados asignados todavía.',
      tableShapeRound: 'Redonda',
      tableShapeRectangular: 'Rectangular',
      unassignedTitle: 'Sin mesa asignada',
      unassignedEmpty: 'Todos los invitados confirmados tienen mesa.',
      unassignedNote: 'Invitados confirmados pendientes de asignar.',
      yes: 'Sí',
      no: 'No',
      none: '-',
    },
    guests: {
      title: 'Invitados',
      description: 'Añade, edita y acompaña a cada invitado.',
      countLabel: 'Mostrando {shown} de {total} invitados.',
      searchLabel: 'Buscar invitado',
      searchPlaceholder: 'Nombre, teléfono o correo',
      filterStatusLabel: 'Estado',
      filterStatusAll: 'Todos',
      filterMenuLabel: 'Menú',
      filterMenuAll: 'Todos los menús',
      filterMenuNone: 'Sin menú',
      filterBusLabel: 'Autobús',
      filterBusAll: 'Todos',
      filterBusOutbound: 'Con bus de ida',
      filterBusReturn: 'Con bus de vuelta',
      clearFiltersLabel: 'Limpiar filtros',
      emptyListTitle: 'Todavía no hay invitados',
      emptyListMessage:
        'Añade el primero con su nombre y teléfono para que pueda confirmar por la web.',
      emptyFilterTitle: 'No hay invitados que coincidan',
      emptyFilterMessage: 'Prueba con otros filtros o añade un invitado nuevo.',
      addLabel: 'Añadir invitado',
      newTitle: 'Nuevo invitado',
      editTitle: 'Editar invitado',
      whatsappLabel: 'Enviar recordatorio por WhatsApp',
      whatsappMessage:
        'Hola {nombre}, somos Isabel y Javi. Nos encantaría que nos confirmaras tu asistencia a la boda desde nuestra web. ¡Gracias!',
      whatsappActionLabel: 'WhatsApp',
      editActionLabel: 'Editar',
      deleteActionLabel: 'Eliminar',
      pinResetActionLabel: 'Restablecer PIN',
      pinSetLabel: 'PIN activo',
      pinMissingLabel: 'Sin PIN',
      resetPinConfirm:
        '¿Restablecer el PIN de {nombre}? La próxima vez que entre podrá elegir uno nuevo.',
      deleteConfirm: '¿Eliminar a {nombre}? Esta acción no se puede deshacer.',
      createdMessage: 'Invitado añadido.',
      updatedMessage: 'Invitado actualizado.',
      deletedMessage: 'Invitado eliminado.',
      pinResetMessage: 'PIN de {nombre} restablecido.',
      actionError: 'No se pudo completar la acción. Inténtalo de nuevo.',
      busOutboundShort: 'Ida',
      busReturnShort: 'Vuelta',
      actionsColumn: 'Acciones',
      form: {
        nameLabel: 'Nombre y apellidos',
        namePlaceholder: 'Nombre del invitado',
        phoneLabel: 'Teléfono',
        phonePlaceholder: '600 000 000',
        phoneHint: 'Solo dígitos; si es español puedes escribirlo sin prefijo.',
        emailLabel: 'Correo electrónico',
        emailPlaceholder: 'invitado@ejemplo.com',
        statusLabel: 'Estado',
        statusPending: 'Pendiente',
        statusAttending: 'Confirmado',
        statusNotAttending: 'No asiste',
        companionsLabel: 'Acompañantes',
        companionsHint: 'Sin incluir al invitado.',
        companionsNone: 'Sin acompañantes',
        menuLabel: 'Menú',
        menuNone: 'Sin menú asignado',
        allergiesLabel: 'Alergias o intolerancias',
        allergiesPlaceholder: 'Opcional',
        busLabel: 'Autobús',
        busOutboundLabel: 'Bus de ida',
        busReturnLabel: 'Bus de vuelta',
        saveLabel: 'Guardar invitado',
        savingLabel: 'Guardando...',
        errors: {
          nameRequired: 'Escribe el nombre del invitado.',
          phoneInvalid: 'Introduce un teléfono válido (de 9 a 15 dígitos).',
          emailInvalid: 'El correo electrónico no es válido.',
          duplicatePhone: 'Ya existe un invitado con ese teléfono.',
          generic: 'No se pudo guardar el invitado. Inténtalo de nuevo.',
        },
      },
    },
    songs: {
      title: 'Canciones',
      description: 'Lista propuesta por los invitados, ordenada por votos.',
      countLabel: '{shown} canciones propuestas.',
      emptyTitle: 'Todavía no hay canciones',
      emptyMessage: 'Cuando los invitados propongan canciones aparecerán aquí.',
      votesSingular: 'voto',
      votesPlural: 'votos',
      deleteLabel: 'Quitar canción',
      deleteConfirm: '¿Quitar "{cancion}" de la lista? También se borrarán sus votos.',
      deleteError: 'No se pudo quitar la canción. Inténtalo de nuevo.',
      deletedMessage: 'Canción eliminada de la lista.',
      downloadPdfLabel: 'Descargar PDF para el DJ',
    },
    capsule: {
      title: 'Cápsula del tiempo',
      description: 'Mensajes que los invitados han dejado para el futuro.',
      lockedTitle: 'Todavía está sellada',
      lockedMessage:
        'Los mensajes se desbloquearán el {fecha}, cuando la boda ya haya pasado.',
      emptyTitle: 'Todavía no hay mensajes',
      emptyMessage: 'Cuando los invitados escriban sus mensajes aparecerán aquí.',
      countSingular: 'mensaje',
      countPlural: 'mensajes',
      messagesLabel: 'Mensajes de la cápsula',
    },
    settings: {
      title: 'Modos de la web',
      description: 'Activa o desactiva funciones de la web pública en tiempo real.',
      dayBTitle: 'Modo Día B',
      dayBDescription:
        'Sustituye la cabecera por accesos rápidos al día del evento: cómo llegar, buses, mesa y álbum.',
      dayBAuto: 'Automático',
      dayBAutoHint: 'Se activa {dias} días antes de la boda.',
      dayBEnabledHint: 'Se muestra siempre en la web hasta que lo desactives.',
      dayBDisabledHint: 'Se oculta siempre, aunque llegue la fecha.',
      dayBOn: 'Activado',
      dayBOff: 'Desactivado',
      dayBStatusActive: 'Ahora mismo está activo en la web.',
      dayBStatusInactive: 'Ahora mismo está inactivo en la web.',
      tableFinderTitle: 'Buscador de mesa',
      tableFinderDescription:
        'Permite a los invitados encontrar su mesa con su nombre o teléfono.',
      galleryTitle: 'Álbum de fotos',
      galleryDescription:
        'Abre la subida de fotos del álbum colaborativo en la web pública.',
      enabledLabel: 'Activado',
      disabledLabel: 'Desactivado',
      savedMessage: 'Modo actualizado.',
      errorMessage: 'No se pudo actualizar el modo. Inténtalo de nuevo.',
      weddingDateLabel: 'Fecha de la boda',
      weddingDateHint:
        'Se configura en weddingConfig.ts y en wedding_config; aquí solo se muestra.',
    },
    tableManager: {
      title: 'Mesas y asientos',
      description:
        'Organiza a los invitados confirmados: crea las mesas y arrastra o toca para sentarlos.',
      confirmedOnlyNote: 'Solo se muestran los invitados que ya han confirmado su asistencia.',
      addTableLabel: 'Añadir mesa',
      newTableTitle: 'Nueva mesa',
      editTableTitle: 'Editar mesa',
      unassignedTitle: 'Sin asignar',
      unassignedHint:
        'Arrastra un invitado a una mesa o tócalo y luego toca la mesa donde quieras sentarlo.',
      unassignedEmpty: 'Todos los invitados confirmados tienen mesa.',
      noConfirmedGuests:
        'Todavía no hay invitados confirmados. Cuando confirmen aparecerán aquí para asignarlos.',
      tablesEmptyTitle: 'Todavía no hay mesas',
      tablesEmptyMessage: 'Crea la primera mesa para empezar a colocar a tus invitados.',
      tableEmpty: 'Arrastra invitados aquí o toca esta mesa después de seleccionar a alguien.',
      seatsLabel: '{used} / {capacity} plazas',
      overCapacityLabel: 'Esta mesa supera su capacidad.',
      shapeRound: 'Redonda',
      shapeRectangular: 'Rectangular',
      shapeLabel: 'Forma',
      editActionLabel: 'Editar mesa',
      deleteActionLabel: 'Eliminar mesa',
      deleteConfirm:
        '¿Eliminar «{mesa}»? Los invitados que estén sentados en ella quedarán sin asignar.',
      createdMessage: 'Mesa añadida.',
      updatedMessage: 'Mesa actualizada.',
      deletedMessage: 'Mesa eliminada.',
      assignedMessage: '{nombre} se ha sentado en {mesa}.',
      unassignedMessage: '{nombre} se ha quedado sin mesa.',
      selectedBanner: 'Asignando a {nombre}. Toca una mesa para sentarlo.',
      cancelSelectionLabel: 'Cancelar',
      unassignLabel: 'Quitar de la mesa',
      assignHereLabel: 'Sentar aquí',
      actionError: 'No se pudo mover al invitado. Inténtalo de nuevo.',
      dragHint: 'Con ratón puedes arrastrar; en el móvil mantén pulsado o toca y luego elige mesa.',
      listLabel: 'Invitados sin mesa asignada',
      form: {
        nameLabel: 'Nombre de la mesa',
        namePlaceholder: 'Por ejemplo, Mesa 1 o Mesa de los primos',
        capacityLabel: 'Capacidad máxima',
        capacityHint: 'Número de plazas entre 1 y 40.',
        saveLabel: 'Guardar mesa',
        savingLabel: 'Guardando...',
        errors: {
          nameRequired: 'Escribe un nombre para la mesa.',
          capacityInvalid: 'La capacidad debe ser un número entre 1 y 40.',
          duplicateName: 'Ya existe una mesa con ese nombre.',
          generic: 'No se pudo guardar la mesa. Inténtalo de nuevo.',
        },
      },
    },
    spotify: {
      title: 'Playlist de Spotify',
      description:
        'Conecta tu cuenta para crear una playlist con las canciones más votadas o actualizarla cuando quieras.',
      notConnectedLabel: 'Sin conectar',
      connectedLabel: 'Conectado',
      connectLabel: 'Conectar con Spotify',
      connectingLabel: 'Conectando...',
      disconnectLabel: 'Desconectar',
      disconnectConfirm:
        '¿Desconectar tu cuenta de Spotify? La playlist que ya hayas creado se conservará en tu cuenta.',
      disconnectedMessage: 'Cuenta de Spotify desconectada.',
      createPlaylistLabel: 'Crear playlist nueva',
      creatingPlaylistLabel: 'Creando playlist...',
      createPlaylistSuccess: 'Playlist creada con {count} canciones.',
      syncLabel: 'Sincronizar canciones',
      syncingLabel: 'Sincronizando...',
      syncSuccess: 'Playlist actualizada con {count} canciones.',
      openPlaylistLabel: 'Abrir playlist en Spotify',
      playlistHint:
        'Al crear o sincronizar, la playlist se actualiza con las canciones propuestas ordenadas por votos.',
      playlistName: 'Boda de Isabel y Javi',
      playlistDescription: 'Canciones propuestas por nuestros invitados.',
      callbackSuccessMessage: 'Spotify conectado correctamente.',
      errors: {
        callbackState: 'No se pudo verificar la conexión con Spotify. Vuelve a intentarlo.',
        callbackMissing: 'La conexión con Spotify ha caducado. Pulsa «Conectar con Spotify» de nuevo.',
        notConfigured:
          'No se pudo contactar con la función de Spotify. Comprueba que spotify-playlist está desplegada y que sus secretos están configurados.',
        unauthorized: 'Tu sesión ha caducado. Vuelve a iniciar sesión en el panel.',
        notConnected: 'Conecta primero tu cuenta de Spotify.',
        noPlaylist: 'Crea primero una playlist nueva.',
        forbidden:
          'Spotify ha rechazado la acción. Comprueba que tu cuenta está en la lista de usuarios autorizados de la app y que tienes Spotify Premium.',
        rateLimited: 'Spotify ha limitado las peticiones. Espera unos minutos e inténtalo de nuevo.',
        syncFailed: 'No se pudo actualizar la playlist. Inténtalo de nuevo.',
        generic: 'No se pudo completar la conexión con Spotify. Inténtalo de nuevo.',
      },
    },
    gallery: {
      title: 'Álbum de fotos',
      description:
        'Gestiona las fotos que han subido los invitados: descárgalas en un ZIP o elimina las que quieras.',
      countLabel: 'Fotos en el álbum: {count}',
      hiddenNotice: 'El álbum está oculto en la web pública. Puedes activarlo en la pestaña Modos.',
      emptyTitle: 'Todavía no hay fotos',
      emptyMessage:
        'Cuando los invitados suban fotos aparecerán aquí para que puedas verlas, descargarlas o eliminarlas.',
      loadError: 'No se pudieron cargar las fotos del álbum.',
      loadMoreLabel: 'Cargar más fotos',
      selectPhotoLabel: 'Seleccionar foto',
      deletePhotoLabel: 'Eliminar foto',
      zipAllLabel: 'Descargar todas (ZIP)',
      zipSelectedLabel: 'Descargar selección (ZIP)',
      selectedCountLabel: '{count} seleccionadas',
      selectAllLabel: 'Seleccionar todas las mostradas',
      clearSelectionLabel: 'Quitar selección',
      deleteSelectedLabel: 'Eliminar selección',
      refreshLabel: 'Actualizar',
      deletingLabel: 'Eliminando fotos...',
      zipFetchingLabel: 'Preparando el ZIP... {done} de {total} fotos',
      zipCompressingLabel: 'Comprimiendo el ZIP... {percent}%',
      zipReadyMessage: 'ZIP listo con {count} fotos.',
      zipPartialMessage:
        'Se descargaron {done} de {total} fotos; el resto no se pudo descargar.',
      zipError: 'No se pudo descargar ninguna foto. Inténtalo de nuevo.',
      deleteOneConfirm:
        '¿Eliminar esta foto del álbum? También se borrará del almacenamiento y no se podrá recuperar.',
      deleteManyConfirm:
        '¿Eliminar {count} fotos del álbum? También se borrarán del almacenamiento y no se podrá recuperar.',
      deletedOneMessage: 'Foto eliminada del álbum.',
      deletedManyMessage: '{count} fotos eliminadas del álbum.',
      deleteError: 'No se pudieron eliminar las fotos. Inténtalo de nuevo.',
    },
  },
  footer: {
    thanks: 'Gracias por formar parte de nuestra historia.',
    note: 'Hecho con cariño para nuestro gran día.',
    navLabel: 'Secciones',
    adminLinkLabel: 'Acceso privado',
  },
  common: {
    skipToContent: 'Saltar al contenido',
    loading: 'Cargando...',
    error: 'Ha ocurrido un error. Inténtalo de nuevo.',
    retry: 'Reintentar',
    close: 'Cerrar',
    back: 'Volver',
    backToHome: 'Volver al inicio',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    notFoundTitle: 'Página no encontrada',
    notFoundMessage: 'La página que buscas no existe o ha cambiado de dirección.',
    goHome: 'Ir al inicio',
  },
} satisfies WeddingConfig
