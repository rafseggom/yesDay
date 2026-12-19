import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { weddingConfig } from './src/config/weddingConfig.ts'

// PWA pensada principalmente para instalar el panel privado (/admin) en el
// movil de los novios. El manifest toma los nombres de weddingConfig y los
// colores deben coincidir con --color-bg de src/index.css.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        id: '/admin',
        name: `${weddingConfig.site.name} · ${weddingConfig.admin.appName}`,
        short_name: weddingConfig.site.name,
        description: weddingConfig.admin.manifestDescription,
        lang: weddingConfig.site.locale,
        dir: 'ltr',
        start_url: '/admin',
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
        // El chunk de supabase-js se descarga bajo demanda al enviar la capsula.
        globIgnores: ['**/supabase-*.js'],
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
})
