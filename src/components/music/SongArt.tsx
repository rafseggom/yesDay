import { Music } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'

interface SongArtProps {
  src: string | null
  className?: string
}

/** Caratula del album con placeholder si falta o falla la imagen. */
export function SongArt({ src, className }: SongArtProps) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(src) && !failed

  return (
    <span
      aria-hidden
      className={cn(
        'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-[0.65rem] border border-line bg-surface-muted text-ink-faint',
        className,
      )}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Music className="size-5" strokeWidth={1.6} />
      )}
    </span>
  )
}
