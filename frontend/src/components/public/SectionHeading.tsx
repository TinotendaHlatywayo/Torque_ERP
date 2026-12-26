import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type SectionHeadingProps = {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
  id?: string
}

export function SectionHeading({ eyebrow, title, description, action, className, id }: SectionHeadingProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className="max-w-2xl">
        <p className="editorial-kicker">
          <span className="h-px w-6 bg-brand-signal" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={id} className="section-title mt-3 text-balance">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 max-w-prose text-pretty text-sm leading-relaxed text-brand-muted sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
