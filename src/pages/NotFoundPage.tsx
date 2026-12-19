import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const { common, site } = weddingConfig

export function NotFoundPage() {
  useDocumentMeta({ title: `${common.notFoundTitle} · ${site.name}` })

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-md text-center">
        <p className="font-display text-7xl font-medium text-gold/80 italic">404</p>
        <h1 className="mt-4 font-display text-3xl font-medium sm:text-4xl">
          {common.notFoundTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{common.notFoundMessage}</p>

        <Link to="/" className="btn btn-primary mt-8">
          <ArrowLeft className="size-4" aria-hidden />
          {common.goHome}
        </Link>
      </div>
    </main>
  )
}
