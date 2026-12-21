import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { weddingConfig } from './src/config/weddingConfig.ts'
import {
  buildLocationIcs,
  getCalendarLocations,
  getLocationIcsFilename,
} from './src/lib/ics.ts'

/**
 * Genera los .ics publicos de ceremonia y celebracion en dist/calendar y los
 * sirve en desarrollo. Asi el enlace de Apple Calendar apunta a una URL real
 * que iOS entrega a su hoja nativa de Calendario, sin descargas manuales.
 */
function calendarIcsPlugin(): Plugin {
  function calendarFiles() {
    return getCalendarLocations().map((location) => {
      const filename = getLocationIcsFilename(location)
      return {
        url: `/calendar/${encodeURIComponent(filename)}`,
        fileName: `calendar/${filename}`,
        source: buildLocationIcs(location),
      }
    })
  }

  return {
    name: 'wedding-calendar-ics',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          next()
          return
        }

        const pathname = (request.url ?? '').split('?')[0]
        const file = calendarFiles().find((entry) => entry.url === pathname)
        if (!file) {
          next()
          return
        }

        response.statusCode = 200
        response.setHeader('Content-Type', 'text/calendar; charset=utf-8')
        response.setHeader('Cache-Control', 'no-cache')
        response.end(request.method === 'HEAD' ? undefined : file.source)
      })
    },
    generateBundle() {
      for (const file of calendarFiles()) {
        this.emitFile({
          type: 'asset',
          fileName: file.fileName,
          source: file.source,
        })
      }
    },
  }
}

// PWA de la web de boda: se instala desde la web publica y al abrirla muestra
// la web; si hay sesion de administracion guardada, useAdminEntry redirige al
// panel /admin automaticamente. El manifest toma los nombres de weddingConfig
// y los colores deben coincidir con --color-bg de src/index.css.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    calendarIcsPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        // Se conserva id '/admin' para no invalidar las PWA ya instaladas.
        id: '/admin',
        name: `${weddingConfig.site.name} · ${weddingConfig.couple.bride.firstName} y ${weddingConfig.couple.groom.firstName}`,
        short_name: weddingConfig.site.name,
        description: weddingConfig.site.seo.description,
        lang: weddingConfig.site.locale,
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#faf7f2',
        background_color: '#faf7f2',
        categories: ['lifestyle', 'productivity'],
        icons: [
          {
            src: '/pwa-64x64.png',
            sizes: '64x64',
            type: 'image/png',
          },
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Solo se precachean los recursos estaticos de la aplicacion.
        // Las peticiones a Supabase siempre van a la red: nunca se sirven
        // datos de invitados desde la cache.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
        // Fuera del precache los chunks pesados que solo usa el panel (/admin)
        // o que se cargan bajo demanda (PDFs, ZIP y supabase-js).
        globIgnores: [
          '**/supabase-*.js',
          '**/jspdf*.js',
          '**/html2canvas-*.js',
          '**/purify*.js',
          '**/index.es-*.js',
          '**/jszip*.js',
        ],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Separa las librerias grandes para mejorar el cache entre despliegues
        // y mantener el chunk principal de la web publica por debajo de 500 kB.
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 20,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
})
