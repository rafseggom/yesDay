# Brindis · Web de boda

Web de boda completa, elegante, minimalista y **mobile-first**, pensada para reutilizarse cambiando únicamente la configuración. Incluye web pública para los invitados y un panel privado instalable como PWA para los novios.

> **Estado:** Fases 1 a 6 completadas y ampliaciones de gestión: la web de boda está terminada (web pública, RSVP con teléfono + PIN, música y votos, cápsula del tiempo, Modo Día B, buscador de mesa, álbum colaborativo, panel `/admin` con invitados, menús, autobuses, mesas, PDFs, modos, aspecto, cápsula y Spotify, Edge Functions y automatizaciones).

---

## Stack

| Área | Tecnología |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite |
| Estilos | Tailwind CSS v4 con variables semánticas en `src/index.css` |
| Navegación | React Router (rutas con carga diferida para `/admin`) |
| Animación e iconos | `framer-motion` y `lucide-react` (sin emojis en la interfaz) |
| Backend | Supabase (PostgreSQL, Auth, Storage y Edge Functions) |
| PWA | `vite-plugin-pwa` (instalable en iOS y Android; abre la web pública y entra sola al panel si hay sesión de administración) |
| Panel privado | Supabase Auth (email + contraseña) y PDFs en cliente con `jspdf` + `jspdf-autotable` |
| Tipografías | Cormorant Garamond y Jost, autoalojadas con `@fontsource` |
| Despliegue | Cloudflare Workers con assets estáticos (`wrangler.jsonc` con fallback SPA) |

Librerías destacadas del panel y la Fase 6: `jspdf` + `jspdf-autotable` (PDFs), `@dnd-kit/core` (drag & drop de invitados en las mesas), `browser-image-compression` (compresión de fotos en el móvil) y `jszip` (descarga del álbum en ZIP desde el panel).

---

## Puesta en marcha

Requisitos: Node.js 22.12 o superior y npm.

```bash
npm install
cp .env.example .env   # rellena VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm run dev
```

La web estará disponible en `http://localhost:5173` y el panel privado en `http://localhost:5173/admin`.

### Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR. |
| `npm run build` | Comprueba tipos (`tsc -b`) y genera el build de producción junto con el service worker. |
| `npm run preview` | Sirve el build de producción en local. |
| `npm run lint` | Ejecuta `oxlint`. |
| `npm run typecheck` | Comprueba tipos sin generar archivos. |
| `npm run test:schema` | Pruebas locales del esquema y las políticas RLS con PGlite (no necesita Docker ni Supabase). |
| `npm run test:functions` | Pruebas de la lógica de RSVP: hash PBKDF2 del PIN, tokens HMAC, teléfonos y utilidades (Node). |
| `npm test` | Ejecuta `test:schema` y `test:functions`. |
| `npm run pwa:assets` | Regenera los iconos PWA a partir de `public/favicon.svg`. |

---

## Personalización

### 1. Textos, nombres, fechas y datos

Todo el contenido visible (nombres de los novios, fecha, lugares, enlaces de Google Maps, horarios, autobuses, IBAN, textos de formularios, FAQs, URLs de fotos...) está centralizado en:

```
src/config/weddingConfig.ts
```

- Los novios son **Isabel y Javi** (de momento solo los nombres, sin apellidos). La fecha es el **sábado 4 de septiembre de 2027**; la hora, los lugares, el IBAN y el resto de datos marcados como `PLACEHOLDER` son de ejemplo y deben sustituirse por los reales.
- El archivo está tipado (`satisfies WeddingConfig`), así que el editor avisa si falta algún campo o si un código de alérgeno no es válido. Los menús, sus platos y los alérgenos ya no son estáticos: se gestionan desde la pestaña **Menús** del panel y se guardan en `public.menus` y `public.dishes`. Los autobuses viven en `public.buses` y se gestionan desde **Autobuses**; el aspecto (paleta, fuentes y foto de portada) se guarda en `wedding_config.appearance` y se edita desde **Aspecto**.
- Las fechas se guardan en ISO 8601 con zona horaria (`2027-09-04T18:00:00+02:00`) y se formatean con `Intl` según `site.locale` y `site.timeZone`.
- La fecha límite de confirmación y el número de días para activar el Modo Día B también viven aquí.

### 2. Identidad visual

Colores, tipografías, radios, sombras y animaciones están definidos como variables CSS semánticas en el bloque `@theme` de:

```
src/index.css
```

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `--color-bg` | Fondo general | `#faf7f2` (crema) |
| `--color-surface` | Tarjetas y campos | `#fffdf9` |
| `--color-ink` | Texto principal | `#2b2a27` (carbón) |
| `--color-accent` | Acento principal | `#6f7f63` (verde oliva) |
| `--color-gold` | Detalles | `#b4955a` (dorado sutil) |
| `--font-display` | Títulos | Cormorant Garamond |
| `--font-sans` | Texto e interfaz | Jost |

Tailwind genera las utilidades a partir de esas variables (`bg-bg`, `text-ink`, `bg-accent`, `font-display`, `rounded-card`, `shadow-soft`...). Cambiar la paleta completa es editar ese bloque.

> Los colores del manifest PWA (`theme_color` y `background_color` en `vite.config.ts`) deben coincidir con `--color-bg`.
>
> Los iconos PWA (`public/pwa-*.png`, `public/maskable-icon-512x512.png`, `public/apple-touch-icon-180x180.png` y `public/favicon.ico`) se generan desde `public/favicon.svg`. Si cambias la paleta o el símbolo, edita ese SVG y ejecuta `npm run pwa:assets`.

### 3. Imágenes

Las imágenes públicas se sirven desde `public/images/`. La foto principal actual es una ilustración SVG de ejemplo (`public/images/hero-placeholder.svg`); sustituye `hero.image` en `weddingConfig.ts` por la fotografía real.

---

## Estructura del proyecto

```
.
├─ wrangler.jsonc                 # Config de Cloudflare Workers (assets + fallback SPA)
├─ public/
│  ├─ favicon.svg                # Marca de la web (dos anillos)
│  ├─ pwa-*.png, maskable-*.png  # Iconos PWA generados
│  └─ images/                    # Imágenes públicas (placeholder del hero)
├─ src/
│  ├─ components/
│  │  ├─ admin/                  # Login, AdminShell, Dashboard, Invitados, Menús/Platos, Autobuses, Mesas, Canciones/Spotify, Álbum, Cápsula, Modos, Aspecto, PDFs
│  │  ├─ layout/                 # RootLayout, SiteHeader, DayBHeader (Modo Día B), SiteFooter
│  │  ├─ music/                  # SongSearch, SongList y SongArt
│  │  ├─ rsvp/                   # RsvpAuthCard y RsvpForm
│  │  ├─ sections/               # Hero, Dónde y cuándo, Itinerario, Menú, RSVP, Música, Cápsula, Buscador de mesa, Álbum, FAQs
│  │  └─ ui/                     # Reveal (framer-motion) y SectionHeading
│  ├─ config/weddingConfig.ts    # Toda la configuración de la boda (pública y del panel)
│  ├─ hooks/                     # useCountdown, useDocumentMeta, useIsVisible, usePublicModes y useAdminEntry
│  ├─ lib/                       # dates, ics, clipboard, supabase, env, rsvp, spotify, music, gallery, photoArchive, spotifyPkce, spotifyAdmin, admin*, format, whatsapp, sections, database.types
│  ├─ pages/                     # HomePage, AdminPage (lazy), NotFoundPage
│  ├─ App.tsx                    # Router + MotionConfig/LazyMotion
│  ├─ index.css                  # Tailwind + tokens de diseño + componentes
│  └─ main.tsx                   # Entrada, fuentes y estilos
├─ supabase/
│  ├─ schema.sql                 # Tablas, RLS, funciones RPC, Storage y Realtime
│  ├─ functions/
│  │  ├─ _shared/                # rsvp.ts (PIN/tokens) y http.ts (CORS/respuestas)
│  │  ├─ rsvp-auth/              # Login con teléfono + PIN, leer y guardar RSVP
│  │  ├─ spotify-search/         # Proxy de búsqueda (Client Credentials)
│  │  ├─ spotify-playlist/       # OAuth PKCE, crear y sincronizar la playlist del panel
│  │  └─ reminder-email/         # Recordatorio por email con Resend (cron)
│  └─ tests/
│     ├─ schema.test.mjs         # Pruebas de esquema y RLS (PGlite)
│     └─ rsvp-logic.test.mjs     # Pruebas de PIN, tokens y teléfonos (Node)
├─ .github/workflows/
│  ├─ keep-alive.yml             # Ping a Supabase cada 3 días
│  └─ reminder-email.yml         # Invoca reminder-email a diario (7 días antes)
├─ .env.example                  # Variables de entorno documentadas
├─ vite.config.ts                # React, Tailwind, PWA y alias @/
└─ package.json
```

El alias `@/` apunta a `src/`.

---

## PWA

- El manifest usa `start_url: /` e `id: /admin` (el `id` se conserva para no invalidar las PWA ya instaladas): al abrir la app se muestra la **web pública**, sin pedir login a los invitados. El nombre y la descripción del manifest salen de la web pública (`Brindis · Isabel y Javi` y `site.seo.description`).
- **Sesión de administración (`useAdminEntry`):** al entrar en `/` se comprueba si el navegador tiene una sesión de Supabase Auth guardada de veces anteriores. Si no hay ninguna (invitados), no se carga `supabase-js` ni se muestra ningún login. Si existe y es válida, redirige automáticamente a `/admin`; así la administradora inicia sesión la primera vez desde «Acceso privado» y las siguientes abre la app directamente en el panel.
- **Ver la web sin cerrar sesión:** el botón «Ver la web» del panel abre `/?vista=web`; con esa marca no se redirige y aparece un enlace flotante «Volver al panel». «Cerrar sesión» cierra la sesión de verdad y vuelve a la web pública.
- `registerType: 'autoUpdate'` mantiene el service worker al día sin intervención.
- Solo se precachean recursos estáticos propios. Las peticiones a Supabase no se cachean nunca, de modo que no se sirven datos de invitados desde el almacenamiento offline.
- En desarrollo el service worker está desactivado; para probarlo usa `npm run build && npm run preview`.
- Tras un despliegue nuevo, la primera apertura de la app instalada puede seguir mostrando la versión antigua mientras el service worker se actualiza en segundo plano: recarga una vez o cierra y vuelve a abrir la app. Si acabas de desplegar y la app sigue mostrando una pantalla antigua, comprueba en Cloudflare que el último despliegue corresponde al último commit de `main`. Si una instalación anterior abría `/admin`, en cuanto cargue el manifest nuevo pasará a abrir `/`; si no, desinstálala y vuelve a instalarla desde la web.

---

## Variables de entorno

Consulta [`.env.example`](.env.example). Resumen:

- **Frontend (`VITE_*`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Son públicas y se incluyen en el bundle; nunca uses la clave `service_role` ni la secret key en el cliente. `VITE_SUPABASE_ANON_KEY` acepta tanto la clave legacy `anon` como la nueva *publishable* (`sb_publishable_...`). Las llamadas propias a Edge Functions envían la clave solo en la cabecera `apikey` (las claves nuevas no son JWT y fallarían en `Authorization`).
- **Edge Functions**: `RSVP_SESSION_SECRET`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REDIRECT_URI`, `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `CRON_SECRET` y, opcionalmente, `SITE_URL`, `RSVP_SESSION_TTL_SECONDS` y `ADMIN_EMAIL`. Se configuran como secretos en Supabase, nunca en el frontend. `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente en las funciones.
- **GitHub Actions**: secretos del repositorio para los workflows de keep-alive y recordatorio.

`.env` está ignorado por git; solo se versiona `.env.example` con valores vacíos o de ejemplo.

---

## Web pública (Fase 3)

La home (`/`) se compone de secciones independientes en `src/components/sections/`, en este orden:

| Sección | Ancla | Qué hace |
| --- | --- | --- |
| `HeroSection` | `#inicio` | Nombres, fecha, ciudad, ilustración en arco, cuenta atrás en vivo (`useCountdown`, se detiene al llegar a cero) y CTA que baja suavemente a la confirmación. |
| `LocationsSection` | `#donde-y-cuando` | Tarjetas de ceremonia y celebración con enlace a Google Maps y botón «Añadir al calendario» que abre `AddToCalendarDialog` con opciones para Google Calendar, Apple Calendar / iPhone y Outlook. |
| `TimelineSection` | `#itinerario` | Línea de tiempo vertical minimalista con iconos de `lucide-react`. |
| `MenuSection` | `#el-menu` | Menús y platos publicados desde el panel. Cada plato muestra iconos de alérgenos (catálogo EU-14) con burbuja accesible al pasar el ratón, enfocar o tocar («Contiene huevo»). Se carga al acercarse la sección con import dinámico de `supabase-js`; tiene estados de carga, error con reintento y menú vacío. |
| `RsvpSection` | `#confirmar` | Fecha límite, acceso con teléfono + PIN y formulario de confirmación (asistencia, acompañantes, menú dinámico desde `public.menus`, alérgenos marcables del menú elegido y del resto de alérgenos comunes, texto libre, autobuses dinámicos con plazas libres, email) con sesión recordada. |
| `MusicSection` | `#musica` | Buscador de Spotify con debounce, añadir canciones sin duplicados, lista ordenada por votos y un voto por dispositivo. |
| `TimeCapsuleSection` | `#capsula-del-tiempo` | Formulario de nombre + mensaje (máx. 1000) que inserta directamente en `time_capsule_messages` con la clave `anon`. La nota de que solo se leerá tras la boda es destacada. |
| `GiftSection` | `#regalos` | Sección propia y visible de regalos (también enlazada desde la cabecera y el pie con «Regalos»): tarjeta centrada con el IBAN, botón «Copiar IBAN» (copia sin espacios, con confirmación accesible) y titulares y concepto de la transferencia. |
| `FaqSection` | `#info-util` | Acordeón con código de vestimenta y, solo si hay autobuses publicados, horarios de autobús (ida y vuelta) con paradas y plazas libres. Si no hay autobuses, la pregunta del autobús no se muestra. |

Detalles técnicos:

- **Cabecera fija** (`SiteHeader`): en escritorio muestra los enlaces y un botón «Confirmar»; en móvil y tablet abre un menú desplegable con foco en el primer enlace, cierre con `Escape` (devolviendo el foco al botón) y cierre al pulsar cualquier enlace. Las anclas dejan hueco para la cabecera gracias a `scroll-margin-top`.
- **Música (`MusicSection`)**: el grid de búsqueda y lista usa `grid-cols-1` y `lg:grid-cols-[minmax(0,…)_minmax(0,…)]` con `min-w-0` en las tarjetas. Así los títulos/artistas largos de los resultados se truncan dentro de la tarjeta y no ensanchan la columna (eso hacía que la página permitiese zoom out en móvil al buscar o añadir canciones).
- **Añadir al calendario** (`src/lib/ics.ts` + `AddToCalendarDialog`): panel emergente accesible (foco atrapado, `Escape`, clic fuera y retorno del foco al botón) con tres opciones, sin consumir ninguna API de calendario ni pedir OAuth:
  - **Google Calendar**: enlace `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…&details=…&location=…` que abre el evento ya rellenado; el invitado solo pulsa Guardar. En Android se abre la app de Google Calendar si está instalada y en iOS el navegador.
  - **Apple Calendar / iPhone**: enlace `type="text/calendar"` (sin atributo `download`) a los `.ics` públicos `/calendar/boda-isabel-y-javi-<evento>.ics`, para que Safari en iOS los entregue a su hoja nativa de Calendario. El plugin `calendarIcsPlugin` de `vite.config.ts` emite esos archivos en `dist/calendar/` durante el build y los sirve con `Content-Type: text/calendar` desde el middleware de desarrollo.
  - **Outlook**: enlace `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=…&startdt=…&enddt=…&body=…&location=…` con el evento ya rellenado.
  - Los `.ics` usan fechas en UTC a partir de `dateISO` y de la hora local de cada lugar (`getEventDate`), texto escapado según RFC 5545, líneas plegadas a 75 octetos sin romper caracteres multibyte, alarma un día antes y nombre `boda-isabel-y-javi-<evento>.ics`. Los textos del panel viven en `weddingConfig.calendar.dialog`.
- **Cápsula del tiempo**: el formulario valida espacios en blanco, muestra estados de carga, error y éxito, y usa importación dinámica de `supabase-js` para que la web pública no cargue esa librería hasta que alguien envía un mensaje. No usa `.select()` porque `anon` solo tiene permiso `INSERT`.
- **Animaciones**: `LazyMotion` + `domAnimation` con `MotionConfig reducedMotion="user"`; `Reveal` y los paneles del acordeón respetan `prefers-reduced-motion`.
- **Sin emojis**: todos los iconos son SVG de `lucide-react` y todos los textos visibles salen de `weddingConfig.ts`.

---

## Backend: Supabase y automatizaciones (Fase 2)

Supabase se necesita ya en esta fase para aplicar el esquema y probar los workflows. Cloudflare puede conectarse en cualquier momento (ya funciona con la Fase 1) o como muy tarde al empezar la Fase 3.

### Puesta en marcha

1. Crea un proyecto en [Supabase](https://supabase.com) (el plan gratuito es suficiente).
2. Copia la URL del proyecto y la clave `anon` pública en `.env` (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`).
3. Abre **SQL Editor > New query**, pega el contenido completo de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo. Es idempotente: puedes volver a ejecutarlo cuando se actualice sin perder datos.
4. En **Authentication**, deshabilita el registro público (*Allow new users to sign up* / *Enable sign-ups*) para que solo existan las cuentas que crees tú.
5. Crea el usuario administrador (email + contraseña) desde **Authentication > Users > Add user**. Cualquier usuario autenticado se considera administrador porque el registro público está cerrado.
6. Configura los secretos de GitHub Actions en **Settings > Secrets and variables > Actions**:

| Secreto | Workflow | Valor |
| --- | --- | --- |
| `SUPABASE_URL` | `keep-alive.yml` | `https://tu-proyecto.supabase.co` |
| `SUPABASE_ANON_KEY` | `keep-alive.yml`, `reminder-email.yml` | Clave `anon` / publishable pública |
| `SUPABASE_FUNCTION_URL` | `reminder-email.yml` | `https://tu-proyecto.supabase.co/functions/v1` |
| `CRON_SECRET` | `reminder-email.yml` | Mismo valor que el secreto `CRON_SECRET` de Supabase |

7. Despliega las Edge Functions y configura sus secretos (ver [Edge Functions e integración](#edge-functions-e-integración-fase-4)).

Las fechas semilla de `wedding_config` (04/09/2027 y 31/07/2027) son placeholders: deben coincidir con `weddingConfig.ts`. Si ya habías ejecutado el esquema con las fechas antiguas, actualízalas en SQL Editor:

```sql
update public.wedding_config
set wedding_date = '2027-09-04T18:00:00+02:00',
    rsvp_deadline = '2027-07-31T23:59:59+02:00'
where id = 1;
```

### Esquema y seguridad

Todas las tablas tienen RLS activado y, además, privilegios revocados y concedidos de forma explícita:

| Tabla | `anon` (invitado) | `authenticated` (admin) |
| --- | --- | --- |
| `wedding_config` | `SELECT` | `SELECT` y `UPDATE` de fechas y modos |
| `tables` | sin acceso | todo |
| `guests` | sin acceso | todo |
| `song_suggestions` | `SELECT` | `SELECT`, moderar metadatos y `DELETE` |
| `song_votes` | sin acceso | `SELECT` |
| `time_capsule_messages` | `INSERT` solo de `name` y `message` | `SELECT` y `DELETE` solo cuando la boda ya pasó |
| `event_photos` | `SELECT` e `INSERT` solo con el álbum activo | `SELECT` y `DELETE` |
| `spotify_auth` | sin acceso | sin acceso (solo `service_role`) |

Funciones RPC públicas (`SECURITY DEFINER`, `search_path` vacío y validación de entradas):

- `find_guest_table(p_query)`: buscador de mesa. Devuelve hasta 5 coincidencias (`guest_name`, `table_name`, `table_shape`) solo si `table_finder_enabled` está activo, el invitado ha confirmado y tiene mesa. Exige 3 caracteres de nombre o 6 dígitos de teléfono y escapa los comodines de `ILIKE`.
- `add_song_suggestion(...)`: añade una canción sin duplicar `spotify_track_id`; devuelve `song_id` y `already_exists`.
- `vote_for_song(p_song_id, p_voter_token)`: un voto por canción y token de dispositivo; devuelve `votes_count` y `already_voted`.

Helpers usados por RLS y por el frontend: `is_admin()`, `wedding_date()`, `wedding_has_passed()`, `gallery_is_enabled()`, `table_finder_is_enabled()` y `day_b_is_active()` (Modo Día B automático 7 días antes o forzado con `day_b_override`).

Storage: bucket público `event-photos` (15 MB máximo por archivo, solo imágenes JPEG/PNG/WebP/HEIC). La subida anónima solo se permite con el álbum activo; la lectura es pública y el borrado queda para administradores. Las tablas `guests`, `song_suggestions`, `time_capsule_messages` y `event_photos` se añaden a la publicación `supabase_realtime` si existe, para los contadores en vivo del panel.

### Workflows

- **`keep-alive.yml`**: cron `0 6 */3 * *` (días 1, 4, 7... del mes) y ejecución manual. Hace un `GET` ligero a `rest/v1/wedding_config` con la clave `anon` y falla si la respuesta no es 2xx. Sin dependencias externas ni acciones de terceros.
- **`reminder-email.yml`**: cron diario `0 9 * * *` y ejecución manual con `force`. Llama a la Edge Function `reminder-email` con la cabecera `x-cron-secret`. La función decide si hoy toca el envío (7 días antes de la boda), envía con Resend solo a confirmados con email y marca `reminder_sent_at` para no repetir. El contrato está documentado en la cabecera del workflow.

### Pruebas locales del esquema

```bash
npm run test:schema
```

Ejecuta `supabase/schema.sql` sobre PGlite (PostgreSQL en WebAssembly) simulando los roles, `auth.uid()` y el esquema `storage` de Supabase. Comprueba 99 casos: acceso de `anon` y admin, alérgenos estructurados de invitados (`allergen_codes` válidos), menús y platos (CRUD admin, lectura pública, alérgenos válidos, cascada y `set null`), autobuses (CRUD admin, RPC público de plazas libres con coordenadas y paradas JSONB, aforo con acompañantes y bloqueo de sobreventa, protección de capacidad/trayecto y `set null` al borrar), aspecto (`appearance` legible por anon y editable solo por admin, bucket `site-assets`), cápsula del tiempo bloqueada hasta la boda, Modo Día B, canciones y votos, buscador de mesa (incluidos comodines y teléfonos), galería, `spotify_auth` y que el script es idempotente. No sustituye una prueba contra el Supabase real, pero evita regresiones de RLS sin Docker. Al ejecutar el esquema sobre una base existente, migra `guests.menu_type` a `guests.menu_id`, añade `allergen_codes`, convierte `buses.stops` de `text[]` a JSONB con coordenadas y migra los antiguos booleanos de autobús a `bus_outbound_id` / `bus_return_id` (descartando esas marcas antiguas porque no indicaban qué autobús concreto eligió el invitado).

---

## Panel de administración (Fase 5)

`/admin` se carga de forma diferida y no forma parte del bundle inicial de la web pública. Usa **Supabase Auth** (email + contraseña) con el registro público deshabilitado: cualquier usuario autenticado es administrador por RLS, así que crea la cuenta a mano desde el dashboard (ver [Puesta en marcha](#puesta-en-marcha)). La sesión se guarda en el navegador, se detecta al entrar en la web pública para ir directa al panel y se cierra con «Cerrar sesión» (que devuelve a la web pública). La cabecera del panel incluye «Ver la web», «Actualizar datos» y «Cerrar sesión».

### Cómo entrar al panel

- **Enlace en la web:** el pie de la web pública incluye un enlace discreto «Acceso privado» que lleva a `/admin`; es la vía para el primer acceso de la administradora.
- **App instalada (PWA):** el manifest usa `start_url: /`, así que al abrir el icono se muestra la web pública. Si el navegador ya tiene una sesión de administración guardada, `useAdminEntry` redirige automáticamente a `/admin`; si no (invitados o primera vez), se queda en la web pública sin pedir login de admin. Los invitados confirman en la sección «Confirmar asistencia» con su teléfono + PIN, como siempre; no hay un login mezclado.
- **Ver la web desde el panel:** el botón «Ver la web» abre `/?vista=web` con la sesión intacta y un enlace flotante «Volver al panel». Si el móvil muestra una versión antigua tras un despliegue, cierra y vuelve a abrir la app (se actualiza sola) o desinstálala y vuelve a instalarla desde la web.
- **Solo entran las cuentas de Supabase Auth:** el registro público está deshabilitado y las cuentas se crean a mano en **Authentication > Users > Add user** (marca «Auto Confirm User»). Cualquier cuenta que exista ahí es administradora; si solo creas la de ella, solo entra ella. Si algún día quieres dar acceso a Javi u otra persona, crea otra cuenta.
- **Ser invitada y administradora a la vez:** son dos identidades independientes y compatibles. Su confirmación como invitada es una fila de `guests` con su teléfono (entra en `/` con teléfono + PIN); el acceso al panel es su usuario de Supabase Auth (email + contraseña en `/admin`). El token de invitado (PIN) no sirve para entrar al panel: RLS solo considera administrador a un JWT válido de Supabase Auth.
- **Para dejarla como primera confirmada:** crea su cuenta de Auth, entra en `/admin`, añádela en **Invitados** con su teléfono y confirma desde la web pública con su teléfono + PIN. El orden no afecta a la base de datos; si quieres que sea la primera, añádela antes que al resto.
- **Si el login devuelve 422:** no es que la contraseña sea incorrecta (eso es un 400 `invalid_credentials`). Un 422 significa que Supabase Auth rechaza la petición antes de comprobar la contraseña. Lo más habitual es que el proveedor Email esté desactivado en **Authentication > Providers > Email**: deja activado *Enable Email provider* y desactiva solo *Allow new users to sign up*. Otras causas son un correo sin formato válido, un usuario sin confirmar (`email_not_confirmed`), contraseña débil o cuenta bloqueada; el panel muestra el motivo concreto. Si se creó el usuario con *Invite*, no tiene contraseña: créalo con *Add user > Create new user* y *Auto Confirm User*.

### Pestañas

| Pestaña | Qué ofrece |
| --- | --- |
| **Resumen** | Contadores en vivo: invitados totales, confirmados (y personas contando acompañantes), pendientes, no asisten, desglose de menús entre confirmados, alergias y plazas de autobús de ida y vuelta (invitado + acompañantes por cada reserva con bus). Incluye las cinco descargas PDF. |
| **Invitados** | Buscador por nombre, teléfono o correo y filtros por estado, menú y autobús. Alta, edición, borrado y restablecimiento del PIN. En móvil se muestran tarjetas y en escritorio una tabla. Cada invitado tiene su enlace de **recordatorio por WhatsApp** (`wa.me`, prefijo 34 automático para números de 9 dígitos) con el mensaje pre-rellenado. |
| **Menús** | Gestión completa de menús y platos sin tocar código: alta, edición, borrado con confirmación y reordenación (flechas arriba/abajo) de menús y de los platos de cada menú. Cada plato admite momento del menú (entrantes, principal, postre...), descripción y checkboxes de alérgenos comunes (EU-14). Los cambios se publican al instante en la web y en la selección de menú del RSVP; al borrar un menú se borran sus platos y los invitados que lo tenían quedan «Sin menú». |
| **Autobuses** | CRUD de autobuses de ida y vuelta: nombre, origen y destino con buscador de lugares (sugerencias de Photon/OpenStreetMap), paradas intermedias como lista de ubicaciones, hora de salida, capacidad y orden. Muestra ocupación y plazas libres por autobús (invitado + acompañantes). Si no hay autobuses, no aparecen en la web pública. No deja bajar la capacidad por debajo de lo ocupado ni cambiar el trayecto si tiene invitados; al borrar un autobús sus invitados quedan sin él. |
| **Canciones** | Ranking ordenado por votos, borrado con confirmación y descarga del PDF para el DJ. |
| **Cápsula** | Bloqueada visualmente y sin consultar la base de datos hasta que `wedding_date` ya pasó (además de la protección RLS). Cuando se desbloquea lista los mensajes del más reciente al más antiguo. |
| **Modos** | Modo Día B en tres estados (`auto` = 7 días antes, `on` forzado, `off` desactivado, con indicador de si está activo ahora mismo), interruptor del buscador de mesa y del álbum de fotos. Muestra la fecha de la boda configurada. |
| **Aspecto** | Paleta de colores (6 paletas preparadas + 13 colores personalizables), fuentes de títulos (Cormorant Garamond, Playfair Display, Libre Baskerville, Lora y caligráficas Great Vibes, Alex Brush, Allura y Parisienne) y de textos (Jost, Montserrat o Lato), y foto de portada con subida optimizada al bucket `site-assets`, encuadre interactivo (arrastrar la foto dentro del arco y zoom 1x–3x) y vuelta a la ilustración por defecto. Incluye vista previa en vivo y restablecer valores; los cambios se guardan en `wedding_config.appearance` y se aplican a la web pública. |

### Detalles técnicos

- **Actualización**: carga inicial, botón de actualizar, al recuperar el foco o la visibilidad de la pestaña y sondeo cada 15 s mientras la pestaña está visible. Cada alta, edición, borrado o cambio de modo refresca los datos. No usa websockets para mantener el panel sencillo y compatible con RLS.
- **Invitados**: el teléfono se guarda solo con dígitos (9 a 15) y el correo en minúsculas. Si el estado no es «Confirmado» se limpian acompañantes, menú, alérgenos marcados, texto libre de alergias y autobuses. El formulario del panel incluye checkboxes de los 14 alérgenos comunes y el texto libre; el teléfono duplicado (error `23505`) se muestra como mensaje junto al formulario. Restablecer PIN borra `pin_hash`, `pin_set_at` y los contadores de bloqueo para que el invitado elija uno nuevo en su siguiente acceso.
- **Menús y platos**: `public.menus` (nombre único sin distinguir mayúsculas, descripción y posición) y `public.dishes` (menú, nombre, descripción, momento del menú, posición y `allergens text[]` con `check` contra los 14 códigos EU-14). RLS permite lectura pública de ambas tablas y escritura solo a administradores; al borrar un menú, sus platos caen en cascada y `guests.menu_id` queda a `null`. Los cambios de orden se guardan como posiciones consecutivas. El formulario de invitados y el RSVP usan `guests.menu_id` (FK), no el antiguo `menu_type`.
- **Alérgenos de invitados**: `guests.allergen_codes text[]` guarda los códigos EU-14 marcados por el invitado (con `check` de códigos válidos) y `guests.allergies` conserva el texto libre de «otros». En el RSVP, al elegir un menú se muestran primero los alérgenos presentes en los platos de ese menú y, debajo, el resto de alérgenos comunes y el campo de texto libre; si no hay menú elegido se muestran todos los comunes. El panel, el dashboard y el PDF de catering combinan códigos y texto libre.
- **Autobuses**: `public.buses` (dirección `outbound`/`return`, nombre único por dirección, `origin`/`destination` con `origin_lat`/`origin_lng` y `destination_lat`/`destination_lng`, `stops jsonb` como array de `{ name, address, lat, lng }`, `departure_time` HH:MM, capacidad y posición) y `guests.bus_outbound_id` / `bus_return_id` (FK `on delete set null`). RLS permite lectura pública de `buses`; la escritura es solo de administradores. La RPC `list_public_buses()` devuelve los autobuses con coordenadas, paradas, `seats_used` y `seats_left` sin exponer datos de invitados. El trigger `enforce_bus_capacity` bloquea la fila del autobús y suma `1 + companions` de los confirmados para impedir sobreventa incluso con reservas simultáneas; `enforce_bus_limits` impide bajar la capacidad por debajo de lo ocupado o cambiar el trayecto con invitados asignados. El antiguo `bus_outbound`/`bus_return` booleano se migra y se elimina; si existían `stops text[]` de la versión anterior se convierten a `jsonb`. Las sugerencias de lugares usan Photon (`photon.komoot.io`, OpenStreetMap) desde el navegador del administrador: no requiere API key ni servicio de pago. No se envía `lang=es` porque Photon solo admite `default`, `de`, `en` y `fr` y devolvía 400 (por eso fallaba la búsqueda); sin ese parámetro devuelve los nombres locales. Si el administrador escribe a mano, se guarda el texto sin coordenadas.
- **Aspecto**: `wedding_config.appearance` (JSONB) guarda `palette` (13 tokens), `fonts` (`display` y `sans`), `heroImageUrl`, `heroImagePosition` (`{ x, y }` en porcentaje) y `heroImageZoom` (1–3). La web pública lee ese JSON con `fetch` ligero, aplica variables CSS (`--color-*`, `--font-display`, `--font-sans`) sobre `:root` y las limpia al salir de la portada, de modo que los colores y fuentes cambian sin recompilar. Las fuentes alternativas (incluidas las caligráficas) se sirven empaquetadas con `@fontsource`; con fuentes caligráficas los títulos usan peso normal y sin itálica sintética (`data-display-font="script"`). La foto de portada se comprime en el navegador, se sube al bucket público `site-assets` (lectura pública, escritura solo admin) y el encuadre se ajusta en el panel arrastrando la imagen y con zoom, guardándose como `object-position` + `scale`.
- **PDFs** (`src/lib/adminPdfs.ts`): se generan en el cliente con `jspdf` + `jspdf-autotable` cargados de forma dinámica al pulsar cada botón (no engordan el bundle inicial ni el precache PWA). Cabecera con los nombres y el nombre del proyecto, pie con fecha de generación y paginación, tablas en verde oliva y filas alternas crema:
  - `boda-isabel-y-javi-catering.pdf`: resumen de comensales y menús (con texto envuelto si ocupa varias líneas) + confirmados con personas, menú y alérgenos marcados/texto libre destacados en rojo.
  - `boda-isabel-y-javi-invitados.pdf`: todos los invitados con teléfono, correo, estado, acompañantes y el **nombre del autobús** asignado en ida y vuelta (o «No»).
  - `boda-isabel-y-javi-canciones.pdf`: ranking por votos para el DJ.
  - `boda-isabel-y-javi-autobuses.pdf`: por cada autobús (ida/vuelta, ordenados por posición y hora) muestra trayecto, paradas, plazas ocupadas/libres y la lista de pasajeros confirmados con acompañantes, personas y teléfono; si no hay autobuses configurados lo indica.
  - `boda-isabel-y-javi-mesas.pdf`: mesas con forma, ocupación y plazas, invitados por mesa y sección de confirmados sin mesa asignada (lista para la Fase 6).
- **WhatsApp**: `src/lib/whatsapp.ts` construye `https://wa.me/<telefono>?text=<mensaje>`; la plantilla está en `admin.guests.whatsappMessage` con el marcador `{nombre}`.
- **Build**: `vite.config.ts` separa `react-vendor` y `motion-vendor` en chunks propios y excluye del precache PWA los chunks de `jspdf`, `html2canvas`, `purify`, `index.es`, `jszip` y `supabase` (se descargan bajo demanda).

---

## Edge Functions e integración (Fase 4)

Cuatro funciones Deno en `supabase/functions/`. `rsvp-auth`, `spotify-search` y `reminder-email` se despliegan **sin verificación JWT de Supabase** (`--no-verify-jwt`) porque cada una valida su propia credencial. `spotify-playlist` se despliega **con la verificación JWT activada** y además valida el usuario contra Supabase Auth en cada petición:

| Función | Credencial | Responsabilidad |
| --- | --- | --- |
| `rsvp-auth` | Teléfono + PIN en `login`; token HMAC en cabecera `x-rsvp-token` para `get`/`update` | Autentica al invitado, guarda el hash del PIN, limita intentos y lee/edita solo su registro con `service_role`. |
| `spotify-search` | Pública (solo lectura) | Proxy `GET ?q=` con Client Credentials; el secreto de Spotify nunca sale del servidor. |
| `reminder-email` | Cabecera `x-cron-secret` | Envía con Resend el recordatorio de los 7 días previos a los confirmados con email; idempotente con `reminder_sent_at`. |
| `spotify-playlist` | `Authorization: Bearer <JWT del administrador>` + `apikey` | OAuth Authorization Code + PKCE, crea la playlist y la sincroniza con las canciones más votadas. Ver [Fase 6](#mesas-modo-día-b-álbum-y-spotify-fase-6). |

### Desplegar y configurar secretos

Requisitos: [Supabase CLI](https://supabase.com/docs/guides/cli) (`npx supabase ...`).

```bash
npx supabase login
npx supabase link --project-ref <tu-project-ref>

# Secretos de las Edge Functions (nunca en el frontend).
# Genera valores aleatorios largos para RSVP_SESSION_SECRET y CRON_SECRET.
npx supabase secrets set \
  RSVP_SESSION_SECRET="<aleatorio-de-32-o-mas-caracteres>" \
  CRON_SECRET="<aleatorio-de-32-o-mas-caracteres>" \
  SPOTIFY_CLIENT_ID="<client-id>" \
  SPOTIFY_CLIENT_SECRET="<client-secret>" \
  SPOTIFY_REDIRECT_URI="https://tu-web.example.com/admin" \
  RESEND_API_KEY="re_<api-key>" \
  REMINDER_FROM_EMAIL="Brindis <boda@tu-dominio.example>" \
  SITE_URL="https://tu-web.example.com"

# Opcionales: RSVP_SESSION_TTL_SECONDS (300 a 604800, por defecto 86400) y ADMIN_EMAIL.

# Desplegar SIN verificacion JWT (validan su propia credencial)
npx supabase functions deploy rsvp-auth --no-verify-jwt
npx supabase functions deploy spotify-search --no-verify-jwt
npx supabase functions deploy reminder-email --no-verify-jwt

# Desplegar CON verificacion JWT (la funcion ademas valida el usuario con auth.getUser)
npx supabase functions deploy spotify-playlist
```

- El `CRON_SECRET` debe coincidir con el secreto de GitHub Actions que usa `reminder-email.yml`.
- Si despliegas desde PowerShell, evita `$(...)`: genera los secretos antes y pega el valor literal.
- `SPOTIFY_REDIRECT_URI` debe coincidir **exactamente** con la Redirect URI registrada en el Spotify Developer Dashboard (por ejemplo `https://tu-web.example.com/admin`, sin barra final ni parametros). Si cambias de dominio, actualiza ambos sitios.

### `rsvp-auth`

`POST` con JSON; respuestas siempre en JSON y sin campos sensibles (`pin_hash`, intentos o bloqueos):

| Acción | Cuerpo | Respuesta correcta | Errores |
| --- | --- | --- | --- |
| `login` | `{ "action": "login", "phone": "600 111 222", "pin": "1234" }` | `{ token, expiresAt, guest }` | `400 invalid_format`, `401 invalid_credentials`, `429 locked` |
| `get` | `{ "action": "get" }` + `x-rsvp-token` | `{ guest }` | `401 session_expired` |
| `update` | `{ "action": "update", "rsvp": { fullName, email, attending, companions, menuId, allergenCodes, allergies, busOutboundId, busReturnId } }` + `x-rsvp-token` | `{ guest }` | `400 invalid_payload`, `400 invalid_menu`, `400 invalid_bus`, `409 bus_full`, `401 session_expired` |

Seguridad:

- **PIN:** PBKDF2-SHA256 con sal aleatoria de 16 bytes y 120 000 iteraciones; en `guests.pin_hash` queda `pbkdf2_sha256$<iteraciones>$<sal>$<hash>`, nunca el PIN.
- **Límite de intentos:** al quinto fallo se bloquea el acceso 15 minutos (`pin_locked_until`) y se responde `429 locked`. Un acierto reinicia el contador.
- **Primera vez:** si el invitado aún no tiene `pin_hash`, el PIN que elige queda registrado. Para resetearlo (olvido o incidencia), ejecuta en SQL Editor:
  `update public.guests set pin_hash = null, pin_failed_attempts = 0, pin_locked_until = null where phone = '34600111222';`
- **Token de sesión:** `base64url(payload).base64url(HMAC-SHA256)` firmado con `RSVP_SESSION_SECRET`; contiene solo `{ sub, iat, exp }` y caduca a las 24 h por defecto.
- **Teléfono:** se busca con y sin prefijo `34` para números de 9 dígitos, así funciona tanto si se guardó `600111222` como `34600111222`.
- **Reglas de `update`:** con `attending: false` se limpian acompañantes, menú, alérgenos, texto libre y autobuses; si asiste, `menuId` (UUID de `public.menus`) es obligatorio y se comprueba que el menú existe antes de escribir (`invalid_menu` si ya no está). `allergenCodes` es un array opcional de códigos EU-14 válidos (sin duplicados; `invalid_payload` si trae uno desconocido). `busOutboundId` y `busReturnId` son opcionales, pero si vienen deben ser UUID de autobuses del trayecto correcto (`invalid_bus`). Las plazas las valida el trigger de base de datos dentro de la misma transacción: si el autobús se llena entre la lectura y el guardado, la función responde `409 bus_full` sin modificar la fila. El invitado solo puede modificar la fila cuyo id viaja firmado en el token.

### `spotify-search`

- `GET ?q=<texto>` entre 3 y 100 caracteres; devuelve como máximo 6 pistas con `{ id, name, artists, albumName, albumImageUrl, externalUrl, durationMs }`.
- Obtiene el token con Client Credentials, lo cachea en memoria hasta poco antes de caducar y lo renueva una vez si Spotify responde 401. Errores: `400 invalid_query`, `429 spotify_rate_limited`, `502 spotify_unavailable`.

### `reminder-email`

- `POST` con `x-cron-secret` y cuerpo opcional `{ "force": boolean }`. Responde `{ sent, failed, skipped? }`; usa `502` si falla algún envío para que el workflow quede en rojo (los no marcados se reintentan al día siguiente).
- Solo envía cuando hoy cae en los 7 días anteriores a `wedding_config.wedding_date` (salvo `force: true`), a invitados con `attending = true`, email y `reminder_sent_at` nulo; tras cada envío correcto marca `reminder_sent_at`.
- Respeta el límite de 2 peticiones/segundo de Resend (pausa de 550 ms entre envíos).
- Los textos del email (asunto, párrafos y firma) son placeholders en la constante `EMAIL_CONTENT` de `supabase/functions/reminder-email/index.ts`: mantenlos alineados con `weddingConfig.ts`. El botón enlaza a `SITE_URL`.

### En el frontend

- **RSVP** (`src/lib/rsvp.ts`, `src/components/rsvp/` y `RsvpSection`): acceso con teléfono + PIN, sesión guardada en `localStorage` (`brindis:rsvp-session:v1`) y revalidada con `get` al recargar; errores traducidos desde `weddingConfig.rsvp.auth.errors`; si la sesión caduca mientras guarda, vuelve a la tarjeta de acceso con aviso y hace scroll a la sección. El formulario carga los menús disponibles con sus platos desde `public.menus`/`public.dishes` y los autobuses con plazas libres desde `list_public_buses`; envía `menuId`, `allergenCodes`, `allergies`, `busOutboundId` y `busReturnId`. Muestra acompañantes, menú, alérgenos y autobuses solo si asiste y bloquea el guardado mientras los menús no estén listos. Al elegir menú, `getAllergensInMenu` calcula los alérgenos presentes en sus platos y se muestran como checkboxes; el resto de alérgenos comunes quedan en «Otros alérgenos» y el texto libre sigue disponible. Si el menú elegido se borró, muestra un aviso y recarga la lista. En autobuses, cada opción indica plazas libres, «Completo» o «No hay plazas suficientes para vuestro grupo» y se deshabilita si no caben el invitado y sus acompañantes; si el servidor responde `bus_full` o `invalid_bus`, limpia la selección, muestra el aviso y recarga plazas. Si no hay autobuses publicados, la sección de autobuses no se muestra.
- **Menús y alérgenos** (`src/lib/menus.ts`, `src/lib/allergens.ts` y `src/components/menu/`): `fetchPublicMenus` agrupa platos por menú y `AllergenBadge` dibuja un icono de `lucide-react` por alérgeno con una burbuja (`role="tooltip"`) en un portal para que no la recorte ningún `overflow`; se activa con hover de ratón, foco de teclado o toque en móvil y se cierra con `Escape`, blur, scroll o pulsación fuera. El catálogo de 14 alérgenos y sus textos («Contiene huevo», etc.) viven en `weddingConfig.menu.allergens`; los códigos permitidos en PostgreSQL están en el `check` de `public.dishes.allergens`.
- **Aspecto** (`src/lib/appearance.ts`, `src/context/AppearanceProvider.tsx` y `AppearanceTab`): la portada envuelve la home en `AppearanceProvider`, que lee `wedding_config.appearance` con `fetch` directo y aplica las variables CSS al `documentElement`; al desmontar las restaura. El panel edita una copia local con vista previa (variables CSS aplicadas a un contenedor), presets, selectores de color, fuentes y subida de foto; al guardar actualiza `wedding_config.appearance` y la web lo toma al entrar. Los valores guardados se normalizan (hex válidos, fuentes conocidas, URL `https://` o ruta local) para evitar inyecciones o valores corruptos, y el color de texto sobre el botón principal se calcula por contraste.
- **Música** (`src/lib/spotify.ts`, `src/lib/music.ts` y `src/components/music/`): la playlist se carga al acercarse la sección (IntersectionObserver + import dinámico de `supabase-js`), la búsqueda tiene debounce de 350 ms y cancela peticiones anteriores; añadir usa `add_song_suggestion` y votar `vote_for_song`. El token de votante y las canciones votadas se guardan en `localStorage`.
- Las secciones provisionales de la Fase 3 se eliminaron.

### Pruebas locales

```bash
npm run test:functions   # 32 casos: teléfonos, PBKDF2, tokens HMAC, TTL y comparación segura
npm test                 # esquema/RLS + lógica de funciones
```

`_shared/rsvp.ts` usa solo APIs web estándar, por lo que se prueba directamente en Node; las tres funciones pasan `deno check` y `deno lint` con Deno 2.9.

---

## Mesas, Modo Día B, álbum y Spotify (Fase 6)

### Web pública: Modo Día B, buscador de mesa y álbum

- **Modo Día B** (`usePublicModes` + `DayBHeader`): la web lee las columnas públicas de `wedding_config` con un `fetch` ligero (sin cargar `supabase-js`) y sin caché. Se activa solo cuando `day_b_override = 'auto'` y faltan 7 días o menos para `wedding_date`, o cuando el panel lo fuerza (`on`/`off`). Mientras está activo sustituye la cabecera normal por una cabecera oliva con el aviso del evento y los accesos rápidos: **Cómo llegar** (Google Maps de la celebración, nueva pestaña), **Horarios de bus** (`#info-util`), **Buscador de mesa** y **Álbum de fotos**. Los dos últimos solo aparecen cuando su modo está activo; si la red falla se usan los valores por defecto de `weddingConfig.ts`.
- **Buscador de mesa** (`TableFinderSection`): solo se monta si `table_finder_enabled` está activo. Llama por RPC a `find_guest_table` (invitados confirmados con mesa, máximo 5 coincidencias). Muestra estados de búsqueda, resultado único destacado (invitado, mesa y forma), varias coincidencias con aviso, «no encontrado» y error.
- **Álbum colaborativo** (`GallerySection`): solo se monta si `gallery_enabled` está activo. Carga las fotos al acercarse la sección (12 por página, botón «Ver más fotos» y contador «Mostrando X de Y fotos») desde `event_photos` y las sirve desde el bucket público `event-photos`, con lightbox accesible (cierre con `Escape`, clic fuera o botón; bloqueo de scroll). La consulta pide `count: 'exact'` para conocer el total real: el botón «Ver más fotos» solo aparece si quedan fotos (desaparece al llegar al final, incluso con exactamente 12) y el contador se actualiza al cargar cada página; si el total no viniera en la respuesta se mantiene el comportamiento anterior (botón mientras la página venga completa).
  - **Descargas para invitados:** cada foto tiene un botón de descarga individual que enlaza a la URL pública de Storage con `?download=<nombre>` (`boda-isabel-y-javi-<id>.<ext>`, Content-Disposition desde Supabase) y el lightbox incluye «Descargar foto». Sobre la galería, «Descargar álbum (ZIP)» recupera todas las fotos paginando de 100 en 100 (tope 5000) y genera `boda-isabel-y-javi-fotos.zip` con `jszip` importado de forma dinámica: 4 descargas en paralelo, compresión `STORE`, nombres `foto-001.jpg`..., barra de progreso, aviso si alguna foto falla (`Se descargaron X de Y fotos...`) y error si fallan todas. La lógica de empaquetado es compartida con el panel en `src/lib/photoArchive.ts`.
  - **Subida**: dos botones, «Hacer una foto» (`accept="image/*"`, `capture="environment"`) y «Subir fotos» (selección múltiple). Se validan máximo 10 fotos por tanda y 20 MB de entrada; `browser-image-compression` (importado de forma dinámica) redimensiona a 1920 px y comprime a ~1,5 MB en un Web Worker. Las fotos de cámara (JPEG/HEIC) se convierten a JPEG y PNG/WebP conservan su formato.
  - Cada foto se sube a `event-photos/<AAAA-MM-DD>/<uuid>.<ext>` y se registra en `event_photos` con dimensiones, MIME y tamaño. Si falla el registro, se intenta borrar el objeto huérfano. La UI muestra progreso (foto X de Y), éxito, éxito parcial o error, y refresca la galería.

### Panel: gestor de mesas (`Mesas`)

- Nueva pestaña **Mesas** en `/admin`. Solo muestra invitados **confirmados**: bandeja «Sin asignar» y tarjetas de mesa con forma, barra de ocupación (`ocupadas / capacidad plazas`, donde cada invitado ocupa `1 + acompañantes`), aviso visual si se supera la capacidad y fichas de invitados con sus acompañantes (`+N`).
- **Drag & drop con `@dnd-kit/core`**: `MouseSensor` con 6 px de umbral para ratón y `TouchSensor` con 220 ms de pulsación para táctil (permite hacer scroll). Zonas de soltado: cada tarjeta de mesa y la bandeja (soltar en la bandeja quita la mesa). `pointerWithin` decide el destino y cada movimiento persiste `guests.table_id`.
- **Alternativa táctil y accesible**: tocar una ficha la selecciona (se muestra un aviso «Asignando a …»), aparecen los botones «Sentar aquí» en cada mesa y tocar una mesa la asigna; el botón «Cancelar» o volver a tocar la ficha cancela. Cada ficha sentada tiene una X para quitarla de la mesa. Funciona también con teclado (Enter/Espacio sobre las fichas y botones).
- **CRUD de mesas**: crear (nombre único de 1 a 60 caracteres, forma redonda/rectangular y capacidad de 1 a 40), editar y eliminar con confirmación. Al eliminar una mesa, la FK `on delete set null` deja a sus invitados sin asignar. Errores específicos para nombre duplicado (`23505`), validaciones y fallos de red.
- El PDF de Mesas del Resumen ya refleja estas asignaciones.

### Panel: álbum de fotos (`Álbum`)

- Nueva pestaña **Álbum** en `/admin` para gestionar las fotos subidas por los invitados. Lista las fotos de más reciente a más antigua con paginación de 24 (`Cargar más fotos`), contador total y lightbox accesible (cierre con `Escape`, clic fuera o botón). Las fotos se siguen pudiendo gestionar aunque el álbum esté oculto en la web pública; en ese caso se muestra un aviso que recuerda activarlo en **Modos**.
- **Selección**: casilla en cada foto, `Seleccionar todas las mostradas` (las cargadas en la página actual), `Quitar selección` y contador de seleccionadas. Las acciones de selección y borrado se deshabilitan mientras hay una descarga o borrado en curso.
- **Descargar en ZIP**: `Descargar todas (ZIP)` recupera todas las fotos del álbum (paginando de 100 en 100, con tope de seguridad de 5000) y `Descargar selección (ZIP)` empaqueta solo las seleccionadas. `src/lib/photoArchive.ts` descarga las imágenes con 4 peticiones en paralelo, las ordena de más antigua a más reciente y las mete en `boda-isabel-y-javi-fotos.zip` con nombres secuenciales `foto-001.jpg`, `foto-002.png`... (extensión según el fichero original). Se usa compresión `STORE` porque JPEG/PNG/WebP ya están comprimidos, así el ZIP se genera antes y ocupa casi lo mismo; `jszip` se importa de forma dinámica. Durante el proceso se muestra el progreso (`Preparando el ZIP... X de Y fotos`, `Comprimiendo el ZIP... N%`). Si alguna foto falla se descarga el ZIP con las disponibles y se avisa (`Se descargaron X de Y fotos; el resto no se pudo descargar.`); si fallan todas, se muestra un error sin descargar nada.
- **Eliminar**: botón de papelera en cada foto o `Eliminar selección`, siempre con confirmación explícita (`¿Eliminar esta foto del álbum?` / `¿Eliminar N fotos del álbum?`) que avisa de que también se borran del almacenamiento y no se pueden recuperar. El borrado va por lotes de 100: primero elimina los objetos del bucket `event-photos` y solo si se han borrado elimina las filas de `event_photos`; si un lote falla, conserva la fila para no dejar fotos huérfanas y muestra error. Al terminar recarga la primera página y muestra el éxito (`Foto eliminada del álbum.` / `N fotos eliminadas del álbum.`).
- **Permisos**: ya cubiertos por el esquema SQL de la Fase 2 (`event_photos_admin_delete` en `event_photos` y `event_photos_storage_admin_manage` en `storage.objects`, ambos solo para `authenticated` con `is_admin()`); no hace falta ejecutar SQL adicional. Los estados de carga, álbum vacío, error de carga con `Reintentar`, álbum oculto y errores de descarga/borrado tienen mensajes propios.

### Panel: Spotify (`Canciones` → `Playlist de Spotify`)

- **Conectar con Spotify** inicia Authorization Code + PKCE desde el navegador: genera `code_verifier` (64 caracteres), `state` (128 bits) y `code_challenge = BASE64URL(SHA-256(verifier))`; guarda verifier y state en `sessionStorage` (10 minutos) y pide a `spotify-playlist` la URL de autorización. Spotify devuelve el usuario a `SPOTIFY_REDIRECT_URI` (debe ser la URL de `/admin`).
- Al volver, el panel detecta `?code=…&state=…`, abre la pestaña **Canciones**, valida el `state` almacenado, limpia la URL y llama a la acción `exchange` con el código y el verifier. La Edge Function canjea el código en Spotify (con `SPOTIFY_CLIENT_SECRET`) y guarda `refresh_token`, `access_token` y caducidad en `spotify_auth` (tabla sin políticas RLS: solo `service_role`).
- **Crear playlist nueva**: `POST /v1/me/playlists` (privada, con el nombre y la descripción de `admin.spotify`) y después sustituye su contenido por las canciones propuestas ordenadas por votos.
- **Sincronizar canciones**: vuelve a sustituir el contenido de la playlist guardada (`PUT /v1/playlists/{id}/items` para el primer lote y `POST /v1/playlists/{id}/items` para los siguientes, en bloques de 100 URIs `spotify:track:…`, máximo 500 canciones). Se usa la API vigente de Spotify (febrero 2026), que renombró `/tracks` a `/items` y `POST /users/{id}/playlists` a `POST /me/playlists`.
- **Desconectar** borra `spotify_auth` (la playlist ya creada permanece en la cuenta de Spotify). Errores con mensaje propio: sesión caducada, cuenta no conectada, sin playlist, `403` de Spotify (cuenta fuera de la lista de usuarios autorizados o sin Premium), límite de peticiones, etc.
- La Edge Function valida en cada petición el JWT del administrador con `admin.auth.getUser(token)` además de la verificación JWT de la plataforma, así que aunque se despliegue por error con `--no-verify-jwt` sigue estando protegida.

**Configuración en Spotify Developer Dashboard:**

1. Crea una app en el [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) y copia su Client ID y Client Secret en los secretos de Supabase.
2. En *Redirect URIs* añade exactamente la misma URL que `SPOTIFY_REDIRECT_URI`, por ejemplo `https://tu-web.example.com/admin`.
3. En *User Management* añade el correo de la cuenta de Spotify de la administradora. En modo desarrollo Spotify exige que el dueño de la app tenga Premium y que cada persona que inicie sesión esté en esa lista (máximo 5 usuarios).
4. Despliega `spotify-playlist` sin `--no-verify-jwt` (ver [Desplegar y configurar secretos](#desplegar-y-configurar-secretos)).

---

## Despliegue en Cloudflare (Workers con assets estáticos)

| Ajuste | Valor |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` (lo aporta la integración de Cloudflare) |
| Output directory | `dist` |
| Variables de entorno | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22` |

El fallback SPA (rutas como `/admin` o `/cualquier-cosa` al recargar) se declara en `wrangler.jsonc`:

```jsonc
{
  "name": "yesday",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

**No añadas `/* /index.html 200` en `public/_redirects`**: Cloudflare lo rechaza al desplegar con el error `100324` («Infinite loop detected in this rule») porque normaliza `/index.html` a `/` y la regla se volvería a aplicar a sí misma. Con `not_found_handling: "single-page-application"` las rutas que no corresponden a un archivo reciben `index.html` con HTTP 200 sin ninguna regla.

Si el proyecto de Cloudflare se creó con otro nombre de Worker, cambia `name` en `wrangler.jsonc` para que coincida.

---

## Hoja de ruta

- [x] **Fase 1.** Scaffolding (Vite + React + TS + Tailwind + Router + PWA), configuración central, sistema de diseño y configuración de Cloudflare (`wrangler.jsonc`).
- [x] **Fase 2.** Esquema SQL con RLS (`supabase/schema.sql`), `.env.example` y workflows de GitHub Actions (keep-alive y recordatorio).
- [x] **Fase 3.** Web pública: Hero con cuenta atrás, Dónde y cuándo + `.ics`, Itinerario, FAQs y Cápsula del tiempo (RSVP y Música quedan como secciones provisionales hasta la Fase 4).
- [x] **Fase 4.** Edge Functions (`rsvp-auth`, `spotify-search` y `reminder-email`) e integración de RSVP (teléfono + PIN) y del buscador/votaciones de música.
- [x] **Fase 5.** Panel `/admin`: Supabase Auth, dashboard con contadores, gestión de invitados con WhatsApp, exportación de los 4 PDFs, controles de modo y cápsula del tiempo bloqueada hasta la boda.
- [x] **Fase 6.** Gestor de mesas con `@dnd-kit/core`, Modo Día B en la web pública, buscador de mesa público, álbum colaborativo y OAuth PKCE de Spotify para crear y sincronizar la playlist.

---

## Buenas prácticas del repositorio

- Sin emojis en la interfaz, mensajes ni comentarios: solo iconos SVG de `lucide-react`.
- Textos siempre desde `weddingConfig.ts`; estilos siempre desde los tokens de `index.css`.
- Convención de commits: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`...).
- Antes de cada commit: `npm run lint`, `npm run build` y, si se toca el esquema, `npm run test:schema`.
- Los secretos viven fuera del repositorio (`.env`, secretos de Supabase y de GitHub Actions).
