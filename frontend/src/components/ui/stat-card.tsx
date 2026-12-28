import type { LucideIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

type StatCardProps = {
  label: string
  value: string
  detail?: string
  icon?: LucideIcon
  tone?: "default" | "signal" | "accent"
  className?: string
  to?: string
  progress?: number | null
}

export function StatCard({ label, value, detail, icon: Icon, tone = "default", className, to, progress }: StatCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="data-label">{label}</p>
        {Icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep">
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      <p className="mt-4 font-display text-3xl font-bold leading-none tracking-tight text-brand-ink">{value}</p>
      {detail ? <p className="mt-2 text-xs leading-relaxed text-brand-muted">{detail}</p> : null}
      {progress !== undefined && progress !== null ? (
        <div className="mt-3" aria-hidden="true">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-line/70">
            <div className="h-full rounded-full bg-brand-green" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        </div>
      ) : null}
      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-green" aria-hidden="true" />
    </>
  )

  const classes = cn(
    "hairline-card relative overflow-hidden rounded-xl border border-brand-line/70 bg-card p-5 shadow-sm",
    `data-tone-${tone}`,
    to && "block transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal",
    className,
  )

  if (to) {
    return <Link to={to} className={classes}>{content}</Link>
  }

  return <div className={classes}>{content}</div>
}
