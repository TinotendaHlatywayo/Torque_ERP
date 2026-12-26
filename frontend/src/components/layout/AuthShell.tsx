import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Boxes, Clock3, LifeBuoy, ShieldCheck } from 'lucide-react'
import { DOCS_BASE_PATH } from '@/lib/help'
import { getPublicSite } from '@/lib/publicApi'

export function AuthShell({ children }: { children: ReactNode }) {
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const logo = siteQuery.data?.content.images.logo_media_id
  const logoUrl = logo?.url ?? '/tms_logo_transparent.png'
  const logoAlt = logo?.alt ?? siteQuery.data?.content.text.logo_alt ?? 'Taziva Motor Spares'

  return (
    <div className="relative grid min-h-screen bg-brand-surface lg:grid-cols-[1.02fr_0.98fr]">
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2 lg:right-8 lg:top-8">
        <Link
          to={DOCS_BASE_PATH}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink shadow-inset hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Help Centre</span>
        </Link>
      </div>

      <aside className="relative hidden overflow-hidden border-r border-white/10 bg-brand-ink text-white lg:flex lg:flex-col lg:justify-between">
        <div className="grid-texture absolute inset-0 opacity-[0.12]" aria-hidden="true" />
        <div className="absolute inset-y-0 right-0 w-px bg-brand-signal" aria-hidden="true" />

        <div className="relative z-10 p-12">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
          >
            <span className="flex h-12 items-center rounded-xl bg-white/10 px-2">
              <img src={logoUrl} alt={logoAlt} width={360} height={153} decoding="async" className="h-9 w-auto max-w-[150px] object-contain brightness-0 invert" />
            </span>
          </Link>
        </div>

        <div className="relative z-10 max-w-xl px-12 pb-10">
          <p className="editorial-kicker text-brand-mint">One connected workspace</p>
          <h1 className="display-title mt-5 text-5xl text-white sm:text-6xl">
            Stock, sales and workshop in one place.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/65">
            Sign in to manage reservations, branch stock, invoices, payroll, workshop jobs and live ERP reporting.
          </p>
          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-3">
            <AuthSignal icon={Clock3} title="Live operations" body="See branch activity as it happens." />
            <AuthSignal icon={ShieldCheck} title="Role-based access" body="Every action is permission checked." />
            <AuthSignal icon={Boxes} title="One catalogue" body="Public storefront and ERP stay aligned." />
          </div>
        </div>

        <div className="relative z-10 p-12">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
          >
            Back to public website <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 pb-10 pt-20 sm:px-6 lg:px-10 lg:pt-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 text-center lg:hidden">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <span className="flex h-10 items-center px-1">
                <img src={logoUrl} alt={logoAlt} width={360} height={153} decoding="async" className="h-8 w-auto max-w-[120px] object-contain" />
              </span>
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}

function AuthSignal({ icon: Icon, title, body }: { icon: typeof Clock3; title: string; body: string }) {
  return (
    <div className="bg-brand-ink p-4">
      <Icon className="h-5 w-5 text-brand-mint" aria-hidden="true" />
      <p className="mt-3 text-sm font-bold">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-white/55">{body}</p>
    </div>
  )
}
