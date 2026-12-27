import { Link, useLocation } from "react-router-dom"
import { ArrowRight, Compass, Home, LockKeyhole } from "lucide-react"
import { useMe } from "@/hooks/useMe"
import { usePageMeta } from "@/hooks/usePageMeta"

type SystemNotFoundProps = {
  area?: "platform" | "workspace" | "general"
}

export function SystemNotFound({ area = "general" }: SystemNotFoundProps) {
  const location = useLocation()
  const meQuery = useMe()
  const isAdmin = Boolean(meQuery.data?.user.is_platform_admin)

  usePageMeta("Page not found | TMS", "The requested system page could not be found.")

  const primaryTo = area === "workspace" ? "/app" : isAdmin ? "/platform" : "/app"
  const primaryLabel = area === "workspace" ? "Go to workspace" : isAdmin ? "Go to platform console" : "Go to workspace"

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-brand-line bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <span className="editorial-kicker">404 / System route not found</span>
          <h1 className="mt-3 font-display text-4xl font-black tracking-tight text-foreground">That page is not in the system</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            The address <code className="rounded bg-brand-surface px-1.5 py-0.5 font-mono text-xs text-foreground">{location.pathname}</code> does not match an available page. The link may be outdated or the page may have moved.
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-brand-line bg-brand-surface/60 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-signal-deep">What to do next</p>
          <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2"><span className="font-bold text-foreground">1.</span> Use the button below to return to your main dashboard.</li>
            <li className="flex gap-2"><span className="font-bold text-foreground">2.</span> If you followed a link from a colleague, ask them to confirm the page address.</li>
            <li className="flex gap-2"><span className="font-bold text-foreground">3.</span> If you expected to be signed in, sign out and sign back in with the correct account.</li>
          </ol>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link to={primaryTo} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-ink px-4 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
            <Compass className="h-4 w-4" aria-hidden="true" />
            {primaryLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {isAdmin && area === "workspace" ? (
            <Link to="/platform" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-background px-4 text-sm font-bold text-foreground transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              Platform console
            </Link>
          ) : null}
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-background px-4 text-sm font-bold text-foreground transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
            <Home className="h-4 w-4" aria-hidden="true" />
            Public website
          </Link>
          <Link to="/login" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-background px-4 text-sm font-bold text-foreground transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Switch account
          </Link>
        </div>
      </div>
    </div>
  )
}
