# Brindis · Web de boda

Web de boda completa, elegante, minimalista y **mobile-first**, pensada para reutilizarse cambiando únicamente la configuración. Incluye web pública para los invitados y un panel privado instalable como PWA para los novios.

> **Estado:** Fases 1, 2 y 3 completadas (base del frontend, sistema de diseño, PWA, esquema SQL con RLS, workflows de automatización y web pública completa salvo RSVP y Música, que llegan en la Fase 4). El resto de fases se detallan en la [hoja de ruta](#hoja-de-ruta).

---

## Stack

| Área | Tecnología |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite |
| Estilos | Tailwind CSS v4 con variables semánticas en `src/index.css` |
| Navegación | React Router (rutas con carga diferida para `/admin`) |
| Animación e iconos | `framer-motion` y `lucide-react` (sin emojis en la interfaz) |
| Backend | Supabase (PostgreSQL, Auth, Storage y Edge Functions) |
| PWA | `vite-plugin-pwa` (instalable en iOS y Android, orientada a `/admin`) |
| Tipografías | Cormorant Garamond y Jost, autoalojadas con `@fontsource` |
| Despliegue | Cloudflare Workers con assets estáticos (`wrangler.jsonc` con fallback SPA) |

Dependencias que se incorporan en fases posteriores: `@dnd-kit/core`, `jspdf`, `jspdf-autotable` y `browser-image-compression`.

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
| `npm run pwa:assets` | Regenera los iconos PWA a partir de `public/favicon.svg`. |

---

## Personalización

### 1. Textos, nombres, fechas y datos

Todo el contenido visible (nombres de los novios, fecha, lugares, enlaces de Google Maps, horarios, autobuses, IBAN, textos de formularios, FAQs, URLs de fotos...) está centralizado en:

```
src/config/weddingConfig.ts
```

- Los novios son **Isabel y Javi**; los apellidos, la fecha, los lugares, el IBAN y el resto de datos marcados como `PLACEHOLDER` son de ejemplo y deben sustituirse por los reales.
- El archivo está tipado (`satisfies WeddingConfig`), así que el editor avisa si falta algún campo o si un identificador de menú no es válido.
- Las fechas se guardan en ISO 8601 con zona horaria (`2027-06-12T18:00:00+02:00`) y se formatean con `Intl` según `site.locale` y `site.timeZone`.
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
│  │  ├─ layout/                 # RootLayout, SiteHeader (menú móvil), SiteFooter
│  │  ├─ sections/               # Hero, Dónde y cuándo, Itinerario, RSVP, Música, Cápsula, FAQs
│  │  └─ ui/                     # Reveal (framer-motion) y SectionHeading
│  ├─ config/weddingConfig.ts    # Toda la configuración de la boda
│  ├─ hooks/                     # useCountdown y useDocumentMeta
│  ├─ lib/                       # dates, ics, clipboard, supabase, sections, cn, database.types
│  ├─ pages/                     # HomePage, AdminPage (lazy), NotFoundPage
│  ├─ App.tsx                    # Router + MotionConfig/LazyMotion
│  ├─ index.css                  # Tailwind + tokens de diseño + componentes
│  └─ main.tsx                   # Entrada, fuentes y estilos
├─ supabase/
│  ├─ schema.sql                 # Tablas, RLS, funciones RPC, Storage y Realtime
│  └─ tests/schema.test.mjs      # Pruebas locales de esquema y RLS (PGlite)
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

- El manifest usa `start_url: /admin` e `id: /admin`: al instalar la web en el móvil se abre directamente el panel privado.
- `registerType: 'autoUpdate'` mantiene el service worker al día sin intervención.
- Solo se precachean recursos estáticos propios. Las peticiones a Supabase no se cachean nunca, de modo que no se sirven datos de invitados desde el almacenamiento offline.
- En desarrollo el service worker está desactivado; para probarlo usa `npm run build && npm run preview`.

---

## Variables de entorno

Consulta [`.env.example`](.env.example). Resumen:

- **Frontend (`VITE_*`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Son públicas y se incluyen en el bundle; nunca uses la clave `service_role` en el cliente.
- **Edge Functions**: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REDIRECT_URI`, `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `ADMIN_EMAIL`, `CRON_SECRET`, `RSVP_SESSION_SECRET`. Se configuran como secretos en Supabase, nunca en el frontend.
- **GitHub Actions**: secretos del repositorio para los workflows de keep-alive y recordatorio.

`.env` está ignorado por git; solo se versiona `.env.example` con valores vacíos o de ejemplo.

---

## Web pública (Fase 3)

La home (`/`) se compone de secciones independientes en `src/components/sections/`, en este orden:

| Sección | Ancla | Qué hace |
| --- | --- | --- |
| `HeroSection` | `#inicio` | Nombres, fecha, ciudad, ilustración en arco, cuenta atrás en vivo (`useCountdown`, se detiene al llegar a cero) y CTA que baja suavemente a la confirmación. |
| `LocationsSection` | `#donde-y-cuando` | Tarjetas de ceremonia y celebración con enlace a Google Maps y botón que genera y descarga un `.ics` al vuelo (`src/lib/ics.ts`). |
| `TimelineSection` | `#itinerario` | Línea de tiempo vertical minimalista con iconos de `lucide-react`. |
| `RsvpPlaceholderSection` | `#confirmar` | Provisional: muestra la fecha límite y un aviso. Se sustituye en la Fase 4 por el acceso con teléfono + PIN. |
| `MusicPlaceholderSection` | `#musica` | Provisional: se sustituye en la Fase 4 por el buscador y las votaciones. |
| `TimeCapsuleSection` | `#capsula-del-tiempo` | Formulario de nombre + mensaje (máx. 1000) que inserta directamente en `time_capsule_messages` con la clave `anon`. La nota de que solo se leerá tras la boda es destacada. |
| `FaqSection` | `#info-util` | Acordeón con código de vestimenta, horarios de autobús (ida y vuelta) y datos bancarios con botón «Copiar IBAN» (copia sin espacios) y confirmación accesible. |

Detalles técnicos:

- **Cabecera fija** (`SiteHeader`): en escritorio muestra los enlaces y un botón «Confirmar»; en móvil y tablet abre un menú desplegable con foco en el primer enlace, cierre con `Escape` (devolviendo el foco al botón) y cierre al pulsar cualquier enlace. Las anclas dejan hueco para la cabecera gracias a `scroll-margin-top`.
- **`.ics`**: fechas en UTC a partir de `dateISO` y de la hora local de cada lugar (`getEventDate`), texto escapado según RFC 5545, líneas plegadas a 75 octetos sin romper caracteres multibyte, alarma un día antes y nombre `boda-isabel-y-javi-<evento>.ics`.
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
| `SUPABASE_ANON_KEY` | `keep-alive.yml` | Clave `anon` pública |
| `SUPABASE_FUNCTION_URL` | `reminder-email.yml` | `https://tu-proyecto.supabase.co/functions/v1` |
| `CRON_SECRET` | `reminder-email.yml` | Mismo valor que el secreto `CRON_SECRET` de Supabase |

Las fechas semilla de `wedding_config` (12/06/2027 y 15/05/2027) son placeholders: deben coincidir con `weddingConfig.ts` o actualizarse después desde el panel.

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
- **`reminder-email.yml`**: cron diario `0 9 * * *` y ejecución manual con `force`. Llama a la Edge Function `reminder-email` (se implementa en la Fase 4) con la cabecera `x-cron-secret`. La función decide si hoy toca el envío (7 días antes de la boda), envía con Resend solo a confirmados con email y marca `reminder_sent_at` para no repetir. El contrato está documentado en la cabecera del workflow.

### Pruebas locales del esquema

```bash
npm run test:schema
```

Ejecuta `supabase/schema.sql` sobre PGlite (PostgreSQL en WebAssembly) simulando los roles, `auth.uid()` y el esquema `storage` de Supabase. Comprueba 57 casos: acceso de `anon` y admin, cápsula del tiempo bloqueada hasta la boda, Modo Día B, canciones y votos, buscador de mesa (incluidos comodines y teléfonos), galería, `spotify_auth` y que el script es idempotente. No sustituye una prueba contra el Supabase real, pero evita regresiones de RLS sin Docker.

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
- [ ] **Fase 4.** Edge Functions (RSVP con teléfono + PIN y proxy de Spotify) e integración de formularios y buscador de música.
- [ ] **Fase 5.** Panel `/admin`: Supabase Auth, dashboard, invitados, exportación de PDFs, controles de modo y cápsula del tiempo.
- [ ] **Fase 6.** Gestor de mesas con `@dnd-kit/core`, buscador de mesa público, álbum colaborativo y OAuth PKCE de Spotify.

---

## Buenas prácticas del repositorio

- Sin emojis en la interfaz, mensajes ni comentarios: solo iconos SVG de `lucide-react`.
- Textos siempre desde `weddingConfig.ts`; estilos siempre desde los tokens de `index.css`.
- Convención de commits: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`...).
- Antes de cada commit: `npm run lint`, `npm run build` y, si se toca el esquema, `npm run test:schema`.
- Los secretos viven fuera del repositorio (`.env`, secretos de Supabase y de GitHub Actions).
