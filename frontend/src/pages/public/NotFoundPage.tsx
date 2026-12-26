import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { usePageMeta } from "@/hooks/usePageMeta"
import { PublicShell } from "@/components/layout/PublicShell"
import { Reveal } from "@/components/ui/Reveal"

export default function NotFoundPage() {
  usePageMeta("Page Not Found | Taziva Motor Spares", "The page you requested could not be found on the Taziva Motor Spares website.")

  return (
    <PublicShell>
      <div className="public-container py-20 lg:py-28">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="editorial-kicker">404 / Route not found</p>
          <h1 className="display-title mt-4 text-5xl sm:text-6xl">We couldn&apos;t find that page.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-brand-muted">
            The link may be out of date. Head back to the homepage or browse the current catalogue.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand-ink px-5 text-sm font-bold text-white hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2">
              Go home <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/shop" className="inline-flex min-h-12 items-center rounded-lg border border-brand-line bg-white px-5 text-sm font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2">
              Browse products
            </Link>
          </div>
        </Reveal>
      </div>
    </PublicShell>
  )
}
