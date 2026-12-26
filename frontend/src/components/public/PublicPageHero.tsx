import type { ReactNode } from 'react'
import { Boxes, Radio } from 'lucide-react'
import type { PublicSiteImage } from '@/lib/publicApi'
import { cn } from '@/lib/utils'

type PublicPageHeroProps = {
  eyebrow: string
  title: string
  description: string
  image?: PublicSiteImage | null
  backgroundImage?: string
  visual?: ReactNode
  backdrop?: ReactNode
  meta?: string
  centered?: boolean
  children?: ReactNode
  className?: string
}

export function PublicPageHero({
  eyebrow,
  title,
  description,
  image,
  backgroundImage,
  visual,
  backdrop,
  meta,
  centered = false,
  children,
  className,
}: PublicPageHeroProps) {
  return (
    <section
      className={cn(
        'relative isolate overflow-hidden border-b border-brand-line bg-brand-green-ink text-white',
        className,
      )}
    >
      <div className="absolute inset-x-0 top-0 z-20 h-1 bg-gradient-to-r from-brand-signal via-brand-mint to-brand-green" aria-hidden="true" />
      {backgroundImage ? (
        <img
          src={backgroundImage}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : null}
      {backdrop ? <div className="absolute inset-0 z-[1]">{backdrop}</div> : null}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 z-[2]',
          centered
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(6,38,26,0.78)_0%,rgba(6,38,26,0.48)_52%,rgba(6,38,26,0.88)_100%)]'
            : 'bg-gradient-to-r from-brand-green-ink/95 via-brand-green-ink/80 to-brand-green-ink/55',
        )}
        aria-hidden="true"
      />
      <div className="grid-texture pointer-events-none absolute inset-0 z-[3] opacity-[0.12]" aria-hidden="true" />

      {centered ? (
        <div className="public-container relative z-10 flex min-h-[560px] flex-col items-center justify-center py-20 text-center lg:min-h-[660px]">
          <div className="pointer-events-none flex max-w-3xl flex-col items-center motion-safe:animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-mint/30 bg-brand-mint/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-brand-mint">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-signal" aria-hidden="true" />
              {eyebrow}
            </p>
            <h1 className="display-title mt-7 text-balance text-5xl text-white sm:text-6xl lg:text-7xl">{title}</h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-white/75 sm:text-lg">{description}</p>
            {children ? <div className="pointer-events-auto mt-9 flex flex-wrap items-center justify-center gap-3">{children}</div> : null}
            {meta ? (
              <p className="mt-10 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
                <Radio className="h-3.5 w-3.5 text-brand-mint" aria-hidden="true" />
                {meta}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="public-container relative z-10 grid gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:py-20">
          <div className="motion-safe:animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-mint/30 bg-brand-mint/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-brand-mint">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-signal" aria-hidden="true" />
              {eyebrow}
            </p>
            <h1 className="display-title mt-6 max-w-3xl text-balance text-5xl text-white sm:text-6xl lg:text-7xl">{title}</h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-white/70 sm:text-lg">{description}</p>
            {children ? <div className="mt-8 flex flex-wrap gap-3">{children}</div> : null}
            {meta ? (
              <p className="mt-8 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
                <Radio className="h-3.5 w-3.5 text-brand-mint" aria-hidden="true" />
                {meta}
              </p>
            ) : null}
          </div>

          {visual ? (
            <div className="relative z-10 motion-safe:animate-fade-up">{visual}</div>
          ) : image ? (
            <div className="relative motion-safe:animate-fade-up">
              <img
                src={image.url}
                alt={image.alt}
                width={1600}
                height={1000}
                loading="eager"
                decoding="async"
                className="aspect-[16/10] w-full rounded-xl border border-white/15 object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-lg border border-white/15 bg-brand-ink/85 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/75 backdrop-blur-[2px]">
                <span className="truncate">{meta ?? 'Branch image'}</span>
                <Radio className="h-3.5 w-3.5 shrink-0 text-brand-mint" aria-hidden="true" />
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-white/[0.04] p-7 motion-safe:animate-fade-up">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">TMS live data</span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-bold text-brand-mint">
                  <Radio className="h-3 w-3" aria-hidden="true" /> Connected
                </span>
              </div>
              <Boxes className="mt-14 h-12 w-12 text-brand-mint" aria-hidden="true" />
              <p className="mt-5 font-display text-3xl font-bold leading-tight text-balance">One catalogue. One branch source of truth.</p>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                The public storefront reads from the same stock system the branch uses every day.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
