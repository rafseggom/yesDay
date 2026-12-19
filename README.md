# Brindis · Web de boda

Web de boda completa, elegante, minimalista y **mobile-first**, pensada para reutilizarse cambiando únicamente la configuración. Incluye web pública para los invitados y un panel privado instalable como PWA para los novios.

> **Estado:** Fase 1 completada (scaffolding, sistema de diseño, configuración central, PWA y despliegue base). El resto de fases se detallan en la [hoja de ruta](#hoja-de-ruta).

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
| Despliegue | Cloudflare Pages (`public/_redirects` con fallback SPA) |

Dependencias que se incorporan en fases posteriores: `@dnd-kit/core`, `jspdf`, `jspdf-autotable` y `browser-image-compression`.

---

## Puesta en marcha

Requisitos: Node.js 22.12 o superior y npm.

```bash
npm install
cp .env.example .env   # rellena las variables cuando lleguen las fases de backend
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
| `npm run pwa:assets` | Regenera los iconos PWA a partir de `public/favicon.svg`. |

---

## Personalización

### 1. Textos, nombres, fechas y datos

Todo el contenido visible (nombres de los novios, fecha, lugares, enlaces de Google Maps, horarios, autobuses, IBAN, textos de formularios, FAQs, URLs de fotos...) está centralizado en:

```
src/config/weddingConfig.ts
```

- Los valores marcados como `PLACEHOLDER` son datos de ejemplo: sustitúyelos por los reales.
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
├─ public/
│  ├─ _redirects                 # Fallback SPA para Cloudflare Pages
│  ├─ favicon.svg                # Marca de la web (dos anillos)
│  ├─ pwa-*.png, maskable-*.png  # Iconos PWA generados
│  └─ images/                    # Imágenes públicas (placeholder del hero)
├─ src/
│  ├─ components/layout/         # RootLayout: skip link, outlet, scroll
│  ├─ config/weddingConfig.ts    # Toda la configuración de la boda
│  ├─ hooks/useDocumentTitle.ts  # Título y meta descripción por página
│  ├─ lib/                       # Utilidades (fechas, clases)
│  ├─ pages/                     # HomePage, AdminPage (lazy), NotFoundPage
│  ├─ App.tsx                    # Router
│  ├─ index.css                  # Tailwind + tokens de diseño + componentes
│  └─ main.tsx                   # Entrada, fuentes y estilos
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

## Despliegue en Cloudflare Pages

| Ajuste | Valor |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Variables de entorno | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

`public/_redirects` incluye `/* /index.html 200` para que rutas como `/admin` funcionen al recargar.

---

## Hoja de ruta

- [x] **Fase 1.** Scaffolding (Vite + React + TS + Tailwind + Router + PWA), configuración central, sistema de diseño y `public/_redirects`.
- [ ] **Fase 2.** Esquema SQL con RLS, `.env.example` y workflows de GitHub Actions (keep-alive y recordatorio).
- [ ] **Fase 3.** Web pública: Hero con cuenta atrás, Dónde y cuándo + `.ics`, Itinerario, FAQs y Cápsula del tiempo.
- [ ] **Fase 4.** Edge Functions (RSVP con teléfono + PIN y proxy de Spotify) e integración de formularios y buscador de música.
- [ ] **Fase 5.** Panel `/admin`: Supabase Auth, dashboard, invitados, exportación de PDFs, controles de modo y cápsula del tiempo.
- [ ] **Fase 6.** Gestor de mesas con `@dnd-kit/core`, buscador de mesa público, álbum colaborativo y OAuth PKCE de Spotify.

---

## Buenas prácticas del repositorio

- Sin emojis en la interfaz, mensajes ni comentarios: solo iconos SVG de `lucide-react`.
- Textos siempre desde `weddingConfig.ts`; estilos siempre desde los tokens de `index.css`.
- Convención de commits: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, `docs:`...).
- Antes de cada commit: `npm run lint` y `npm run build`.
- Los secretos viven fuera del repositorio (`.env`, secretos de Supabase y de GitHub Actions).
