import { useEffect, useState } from 'react'
import { PackageSearch } from 'lucide-react'
import { safePublicImageUrl } from '@/lib/publicApi'
import { cn } from '@/lib/utils'

const DEFAULT_PHOTO = '/images/ai_images/brake-pad-set.jpg'

type ProductVisualProps = {
  src?: string | null
  alt: string
  caption?: string
  code?: string
  badge?: string
  className?: string
  imageClassName?: string
  eager?: boolean
  meta?: boolean
}

export function ProductVisual({
  src,
  alt,
  caption = 'Part photo',
  code,
  badge,
  className,
  imageClassName,
  eager = false,
  meta = true,
}: ProductVisualProps) {
  const [failedOriginal, setFailedOriginal] = useState(false)
  const [failedFallback, setFailedFallback] = useState(false)
  const original = safePublicImageUrl(src)
  const displayUrl = original && !failedOriginal ? original : failedFallback ? null : DEFAULT_PHOTO

  useEffect(() => {
    setFailedOriginal(false)
    setFailedFallback(false)
  }, [src])

  return (
    <div
      className={cn('product-stage product-stage-border flex items-center justify-center', className)}
      role={displayUrl ? undefined : 'img'}
      aria-label={displayUrl ? undefined : `${alt} - ${caption} unavailable`}
    >
      {meta ? (
        <span className="absolute left-4 top-4 z-10 rounded-full border border-brand-line bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-brand-muted backdrop-blur-[1px]">
          {code ?? 'TMS / CATALOGUE'}
        </span>
      ) : null}
      {badge ? (
        <span className="absolute right-4 top-4 z-10 rounded-full bg-brand-signal px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white">
          {badge}
        </span>
      ) : null}

      {displayUrl ? (
        <img
          key={displayUrl}
          src={displayUrl}
          alt={alt}
          width={640}
          height={480}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => {
            if (original && !failedOriginal) {
              setFailedOriginal(true)
            } else {
              setFailedFallback(true)
            }
          }}
          className={cn(
            'h-full max-h-full w-full object-contain p-8 sm:p-10',
            imageClassName,
          )}
        />
      ) : (
        <div className="relative z-[1] flex flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-xl border border-brand-line bg-white text-brand-signal-deep shadow-inset">
            <PackageSearch className="h-7 w-7" aria-hidden="true" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-muted">{caption} unavailable</span>
        </div>
      )}

      {meta ? (
        <div className="absolute inset-x-4 bottom-3 z-10 flex items-center justify-between gap-3 text-[9px] font-bold uppercase tracking-[0.16em] text-brand-muted">
          <span className="truncate">{caption}</span>
          <span className="shrink-0">TMS catalogue</span>
        </div>
      ) : null}
    </div>
  )
}
