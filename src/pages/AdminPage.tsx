import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { weddingConfig } from '@/config/weddingConfig'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const { admin, site, common } = weddingConfig

export function AdminPage() {
  useDocumentMeta({ title: `${admin.appName} · ${site.name}` })

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="card w-full max-w-md p-8 text-center sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <LockKeyhole className="size-6" strokeWidth={1.6} aria-hidden />
        </div>

        <p className="eyebrow mt-6 justify-center">{site.name}</p>
        <h1 className="mt-3 font-display text-3xl font-medium sm:text-4xl">
          {admin.comingSoon.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {admin.comingSoon.message}
        </p>

        <Link to="/" className="btn btn-ghost mt-6">
          <ArrowLeft className="size-4" aria-hidden />
          {common.backToHome}
        </Link>
      </div>
    </main>
  )
}
