import { useEffect } from 'react'

interface DocumentMeta {
  title: string
  description?: string
}

/** Actualiza el titulo y, opcionalmente, la meta descripcion de la pagina. */
export function useDocumentMeta({ title, description }: DocumentMeta): void {
  useEffect(() => {
    document.title = title

    if (!description) return

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')

    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }

    meta.content = description
  }, [title, description])
}
