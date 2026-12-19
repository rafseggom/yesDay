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
  fullName: string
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
  | { id: string; kind: 'bank'; question: string }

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
    intro: string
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
    photoAlt: string
    maxFilesPerUpload: number
    maxSizeMB: number
    acceptedTypes: string
    captureMode: 'environment' | 'user'
  }
  admin: {
    appName: string
    manifestDescription: string
    comingSoon: {
      title: string
      message: string
    }
  }
  footer: {
    thanks: string
    note: string
    navLabel: string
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
        'El 12 de junio de 2027 Isabel y Javi se casan. Consulta los detalles, confirma tu asistencia, propón música y déjales un mensaje para el futuro.',
    },
  },
  couple: {
    // Nombres reales de los novios. Los apellidos son PLACEHOLDER.
    bride: { firstName: 'Isabel', fullName: 'Isabel García López' },
    groom: { firstName: 'Javi', fullName: 'Javier Ruiz Navarro' },
    monogram: 'I & J',
    hashtag: '#IsabelYJavi',
  },
  wedding: {
    // PLACEHOLDER: sabado 12 de junio de 2027 a las 18:00 (hora peninsular).
    dateISO: '2027-06-12T18:00:00+02:00',
    city: 'Sevilla',
    // PLACEHOLDER: limite de confirmacion.
    rsvpDeadlineISO: '2027-05-15T23:59:59+02:00',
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
        'Estos son los dos lugares que nos verán celebrar. Guarda la ubicación y añade el evento a tu calendario.',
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
      {
        id: 'bank',
        kind: 'bank',
        question: '¿Dónde puedo hacer un regalo?',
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
    intro:
      'Tu presencia es nuestro mejor regalo. Si aun así quieres ayudarnos a empezar esta nueva etapa, puedes hacerlo en esta cuenta:',
    ibanLabel: 'IBAN',
    iban: 'ES00 0000 0000 0000 0000 0000',
    holderLabel: 'Titulares',
    holder: 'Isabel García López y Javier Ruiz Navarro',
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
    inputPlaceholder: 'Ej. Elena o 600 000 000',
    hint: 'También puedes buscar solo con una parte de tu nombre.',
    submitLabel: 'Buscar mi mesa',
    searchingLabel: 'Buscando...',
    foundLabel: 'Te hemos encontrado',
    tableLabel: 'Tu mesa es',
    companionsNote: 'Si vienes con acompañantes, compartiréis mesa.',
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
    photoAlt: 'Foto del álbum colaborativo de la boda',
    maxFilesPerUpload: 10,
    maxSizeMB: 20,
    acceptedTypes: 'image/*',
    captureMode: 'environment',
  },
  admin: {
    appName: 'Panel de novios',
    manifestDescription:
      'Panel privado para organizar la boda: invitados, mesas, música y álbum.',
    comingSoon: {
      title: 'Panel privado',
      message: 'El acceso para los novios estará disponible muy pronto.',
    },
  },
  footer: {
    thanks: 'Gracias por formar parte de nuestra historia.',
    note: 'Hecho con cariño para nuestro gran día.',
    navLabel: 'Secciones',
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
