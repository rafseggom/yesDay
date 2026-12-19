import { Outlet, ScrollRestoration } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'

export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:text-on-accent"
      >
        {weddingConfig.common.skipToContent}
      </a>

      <div id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Outlet />
      </div>

      <ScrollRestoration />
    </div>
  )
}
