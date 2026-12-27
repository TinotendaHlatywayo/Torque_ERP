import { cmsText, useCmsText } from '@/lib/cmsText'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Boxes, Car, CheckCircle2, CreditCard, FileCheck2, Flame, Headphones, HeartPulse, Home, Scale, Ship, ShieldCheck, Sprout, Wrench } from 'lucide-react'
import { PublicShell } from '@/components/layout/PublicShell'
import { PublicPageHero } from '@/components/public/PublicPageHero'
import { InsuranceQuoteForm } from '@/components/public/InsuranceQuoteForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { CREDSURE_URL, insuranceProducts } from '@/lib/insurance'
import { getPublicSite } from '@/lib/publicApi'

const coverIcons: Record<string, typeof ShieldCheck> = {
  'credit-insurance': CreditCard,
  'bonds-guarantees': FileCheck2,
  'motor-insurance': Car,
  'home-combined': Home,
  marine: Ship,
  farming: Sprout,
  'engineering-insurance': Wrench,
  liability: Scale,
  'fire-and-accident': Flame,
  'assets-all-risk': Boxes,
  health: HeartPulse,
}

export default function InsurancePage() {
  useCmsText()
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const steps = [
    {
      title: cmsText('insurance_step_one_title', 'Tell us what matters'),
      body: cmsText('insurance_step_one_body', 'Bring the vehicle, business, cargo, farm or family details. We help you work out which cover actually fits.'),
    },
    {
      title: cmsText('insurance_step_two_title', 'We place it with CredSure'),
      body: cmsText('insurance_step_two_body', 'As an agent we prepare the request and place the cover with CredSure Insurance, the underwriter.'),
    },
    {
      title: cmsText('insurance_step_three_title', 'Stay supported'),
      body: cmsText('insurance_step_three_body', 'Keep one point of contact for renewals, changes and claims guidance instead of chasing a call centre.'),
    },
  ]
  usePageMeta(
    cmsText("insurance_meta_title", "Insurance | Taziva Motor Spares"),
    cmsText("insurance_meta_description", "Insurance cover through Taziva Motor Spares, an agent for CredSure Insurance: motor, home, credit, bonds, marine, farming and health."),
  )

  return (
    <PublicShell>
      <PublicPageHero
        eyebrow={cmsText('insurance_eyebrow', 'Insurance agency')}
        title={cmsText("insurance_heading", "Cover that moves with your life and your business.")}
        description={cmsText('insurance_intro', 'Taziva Motor Spares is an agent for CredSure Insurance. That means one local team for motor, home, business, marine, farming and health cover - and someone to call when you need to claim.')}
        backgroundImage={siteQuery.data?.content.images.insurance_media_id?.url || '/images/site/insurance-cover.jpg'}
        meta={cmsText('insurance_branch', 'CredSure Insurance agent · Rusape')}
        visual={
          <div className="rounded-xl border border-white/15 bg-brand-green-ink/80 p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">{cmsText("insurance_authorised_agent", "Authorised agent")}</span>
              <ShieldCheck className="h-5 w-5 text-brand-mint" aria-hidden="true" />
            </div>
            <p className="mt-4 font-display text-2xl font-bold leading-tight">{cmsText("insurance_credsure_insurance", "CredSure Insurance")}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              {cmsText("insurance_insurer_blurb", "A Zimbabwean insurer serving clients since 1965, with underwriting management, credit insurance and health divisions.")}
            </p>
            <a
              href={CREDSURE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-10 items-center gap-1 text-xs font-bold text-brand-mint hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
            >
              {cmsText("insurance_visit_credsure", "Visit credsure.co.zw")} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        }
      >
        <a
          href="#cover"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-mint px-5 text-sm font-bold text-brand-ink transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
        >
          {cmsText("insurance_explore_cover", "Explore cover")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <a
          href="#quote"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
        >
          {cmsText("insurance_request_quote", "Request a quote")}
        </a>
      </PublicPageHero>

      <section id="cover" className="public-container py-14 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="editorial-kicker">{cmsText("insurance_what_we_arrange", "What we arrange")}</p>
            <h2 className="section-title mt-3">{cmsText("insurance_cover_heading", "10+ lines of cover.")}</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-brand-muted">
            {cmsText("insurance_cover_intro", "Start with the risk, not the product name. We will point you to the right line and explain what it does and does not cover.")}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {insuranceProducts.map((product, index) => {
            const Icon = coverIcons[product.slug] ?? ShieldCheck
            return (
              <Link
                key={product.slug}
                to={`/insurance/${product.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-brand-line bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-signal/60 hover:shadow-editorial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute right-4 top-3 font-display text-3xl font-bold tabular-nums text-brand-line transition-colors group-hover:text-brand-signal/40"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-pale text-brand-green-deep transition-colors group-hover:bg-brand-signal group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-5 block font-display text-xl font-bold leading-tight text-brand-ink group-hover:text-brand-signal-deep">
                  {product.name}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-brand-muted">{product.tagline}</span>
                <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-brand-signal-deep">
                  {cmsText("insurance_view_cover", "View cover")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="border-y border-brand-line bg-white py-14 lg:py-20">
        <div className="public-container">
          <p className="editorial-kicker">{cmsText("insurance_how_it_works", "How it works")}</p>
          <h2 className="section-title mt-3 max-w-2xl">{cmsText("insurance_how_it_works_heading", "A local agent between you and the insurer.")}</h2>
          <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-brand-line bg-brand-line md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="bg-white p-6">
                <span className="font-display text-sm font-bold text-brand-signal-deep">{String(index + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 font-display text-xl font-bold text-brand-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">{step.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-muted">
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-signal-deep" aria-hidden="true" /> {cmsText("insurance_note_regulated", "Regulated insurer")}</span>
            <span className="inline-flex items-center gap-2"><FileCheck2 className="h-4 w-4 text-brand-signal-deep" aria-hidden="true" /> {cmsText("insurance_note_claims", "Claims paperwork support")}</span>
            <span className="inline-flex items-center gap-2"><Headphones className="h-4 w-4 text-brand-signal-deep" aria-hidden="true" /> {cmsText("insurance_note_person", "A real person to talk to")}</span>
          </div>
        </div>
      </section>

      <section id="quote" className="public-container py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="editorial-kicker">{cmsText("insurance_request_quote", "Request a quote")}</p>
            <h2 className="section-title mt-3">{cmsText("insurance_quote_heading", "Tell us what you need covered.")}</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-brand-muted">
              {cmsText('insurance_quote_body', 'Fill in the form and we will prepare a request for the branch team. The more detail you give - vehicle, business or cargo value, farm size, family members - the faster a quote comes back.')}
            </p>
            <p className="mt-6 text-sm text-brand-muted">
              {cmsText("insurance_policy_note", "Already have a policy? Use the form and say \"existing policy\" so we can help with a change or a claim.")}
            </p>
          </div>
          <div className="hairline-card rounded-2xl p-6 sm:p-8">
            <InsuranceQuoteForm />
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
