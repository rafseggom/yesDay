import { cn } from '@/lib/cn'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  description?: string
  /** Id del h2 para enlazarlo con aria-labelledby en la seccion. */
  titleId?: string
  align?: 'left' | 'center'
  tone?: 'default' | 'inverse'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  titleId,
  align = 'center',
  tone = 'default',
  className,
}: SectionHeadingProps) {
  const inverse = tone === 'inverse'

  return (
    <div
      className={cn(
        'max-w-2xl',
        align === 'center' ? 'mx-auto text-center' : 'text-left',
        className,
      )}
    >
      <p
        className={cn(
          'eyebrow',
          inverse && 'text-gold-soft',
          align === 'center' && 'justify-center',
        )}
      >
        {eyebrow}
      </p>
      <h2
        id={titleId}
        className={cn('display-title mt-3', inverse && 'text-on-accent')}
      >
        {title}
      </h2>
      {description ? (
        <p className={cn('lead mt-4', inverse && 'text-on-accent/85')}>{description}</p>
      ) : null}
    </div>
  )
}
