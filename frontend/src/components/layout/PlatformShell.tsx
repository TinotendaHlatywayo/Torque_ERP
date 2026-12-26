import { Link, Outlet } from "react-router-dom"
import { useLocale } from "@/contexts/LocaleContext"

export function PlatformShell() {
  const { t } = useLocale()

  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="border-b border-brand-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <div className="flex items-center gap-2">
            <Link to="/platform" className="inline-flex min-h-11 items-center rounded-md px-2 font-display text-xl font-bold uppercase tracking-tight text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              Torque Platform
            </Link>
            <Link to="/app" className="hidden min-h-11 items-center rounded-md px-2 text-sm font-bold text-brand-muted hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:inline-flex">
              {t("Workspace")}
            </Link>
            <Link to="/" className="hidden min-h-11 items-center rounded-md px-2 text-sm font-bold text-brand-muted hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:inline-flex">
              {t("Public website")}
            </Link>
          </div>
          <div className="flex items-center gap-2">
          </div>
        </div>
      </div>
      <Outlet />
    </div>
  )
}

