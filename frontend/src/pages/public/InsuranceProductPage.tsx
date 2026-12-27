import { cmsText, useCmsText } from '@/lib/cmsText'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'
import { PublicShell } from '@/components/layout/PublicShell'
import { InsuranceQuoteForm } from '@/components/public/InsuranceQuoteForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { CREDSURE_URL, findInsuranceProduct, insuranceProducts } from '@/lib/insurance'

export default function InsuranceProductPage() {
  useCmsText()
  const { slug } = useParams()
  const product = findInsuranceProduct(slug)

  usePageMeta(
    product ? `${product.name} | Insurance | Taziva Motor Spares` : cmsText("insurance_meta_title", "Insurance | Taziva Motor Spares"),
    product?.summary ?? '',
  )

  if (!product) {
    return <Navigate to="/insurance" replace />
  }

  const others = insuranceProducts.filter((item) => item.slug !== product.slug).slice(0, 4)

  return (
    <PublicShell>
      <section className="border-b border-brand-line bg-brand-surface">
        <div className="public-container py-10 lg:py-14">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-muted">
            <Link to="/insurance" className="inline-flex min-h-8 items-center gap-1 hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {cmsText("contact_insurance", "Insurance")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-brand-ink">{product.name}</span>
          </nav>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="editorial-kicker">CredSure cover</p>
              <h1 className="display-title mt-4 text-4xl text-brand-ink sm:text-5xl">{product.name}</h1>
              <p className="mt-4 font-display text-xl font-bold text-brand-signal-deep">{product.tagline}</p>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-muted">{product.summary}</p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <a
                href="#quote"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand-signal px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                Get a quote <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={CREDSURE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-brand-line bg-white px-5 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                CredSure <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="public-container py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div>
            <h2 className="section-title">What it covers.</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-muted">
              The main options within this cover. Limits, excesses and exclusions are confirmed in the policy documents
              from CredSure before you sign.
            </p>
            <dl className="mt-7 divide-y divide-brand-line border-y border-brand-line">
              {product.coverages.map((coverage) => (
                <div key={coverage.title} className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                  <dt className="flex items-start gap-2 font-bold text-brand-ink">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-signal-deep" aria-hidden="true" />
                    {coverage.title}
                  </dt>
                  <dd className="text-sm leading-relaxed text-brand-muted">{coverage.body}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 rounded-xl border border-brand-line bg-white p-5">
              <h3 className="font-display text-lg font-bold text-brand-ink">Need to claim?</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                Gather your policy number, incident details and any photos or reports. Contact the branch and we will
                guide you through the claim with CredSure.
              </p>
              <Link to="/contact" className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-bold text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                Contact the team <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div id="quote" className="hairline-card rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24">
            <p className="editorial-kicker">Quote request</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-brand-ink">{product.name}</h2>
            <p className="mb-6 mt-2 text-sm text-brand-muted">No obligation - we will come back with options.</p>
            <InsuranceQuoteForm key={product.slug} defaultProduct={product.name} compact />
          </div>
        </div>
      </section>

      <section className="border-t border-brand-line bg-white py-12">
        <div className="public-container">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-brand-ink">Other cover</h2>
            <Link to="/insurance" className="text-sm font-bold text-brand-signal-deep hover:underline">All insurance lines</Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((item) => (
              <Link
                key={item.slug}
                to={`/insurance/${item.slug}`}
                className="group rounded-lg border border-brand-line p-4 transition-colors hover:border-brand-signal hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <span className="block font-bold text-brand-ink group-hover:text-brand-signal-deep">{item.name}</span>
                <span className="mt-1 block text-xs text-brand-muted">{item.tagline}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
