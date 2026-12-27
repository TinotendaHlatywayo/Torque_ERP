import { cmsText } from '@/lib/cmsText'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, CircleGauge, ClipboardList, MessageSquareText, SearchCheck, Sheet, Wrench } from 'lucide-react'
import { PublicShell } from '@/components/layout/PublicShell'
import { PublicPageHero } from '@/components/public/PublicPageHero'
import { SectionHeading } from '@/components/public/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getPublicSite } from '@/lib/publicApi'

const serviceIcons: Record<string, typeof Wrench> = {
  one: CircleGauge,
  two: Wrench,
  three: SearchCheck,
  four: Sheet,
  five: ClipboardList,
  six: MessageSquareText,
}

export default function ServicesPage() {
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const content = siteQuery.data?.content
  const text = (key: string, fallback: string) => content?.text[key] || fallback
  const services = ['one', 'two', 'three', 'four', 'five', 'six'].map((key, index) => ({
    key,
    title: cmsText(`service_${key}_title`, ['Brake checks', 'Routine servicing', 'Diagnostics enquiries', 'Suspension and steering', 'Fitment support', 'Online parts ordering'][index]),
    description: cmsText(`service_${key}_body`, [
      'Ask about pad condition, disc wear and the right replacement set for your vehicle.',
      'Plan oil, filter and basic maintenance needs with guidance from the TMS team.',
      'Share symptoms or part numbers and get help narrowing down the likely cause.',
      'Source shocks, mounts and related parts for stable handling on local roads.',
      'Confirm vehicle details before you buy so you order the correct part the first time.',
      'Browse published stock, add parts to your cart, and collect from the branch.',
    ][index]),
    icon: serviceIcons[key],
  }))

  usePageMeta(
    text('services_meta_title', cmsText("services_meta_title", "Services | Taziva Motor Spares")),
    text('services_meta_description', cmsText("services_meta_description", "Explore parts guidance, workshop support and online ordering services from Taziva Motor Spares in Rusape.")),
  )

  return (
    <PublicShell>
      <PublicPageHero
        eyebrow={text('services_eyebrow', 'Our services')}
        title={text('services_heading', cmsText("services_heading", "Keep your vehicle moving."))}
        description={text('services_intro', cmsText("services_intro", "From a quick part enquiry to workshop planning, TMS helps you choose the right next step for your vehicle."))}
        backgroundImage={content?.images.services_media_id?.url || '/images/site/services.jpg'}
        meta={cmsText('services_branch', 'Workshop support · Rusape')}
      >
        <Link
          to="/contact"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-mint px-5 text-sm font-bold text-brand-ink transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
        >
          {cmsText("services_request_assistance", "Request assistance")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/products"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
        >
          {cmsText("nav_browse_products", "Browse products")}
        </Link>
      </PublicPageHero>

      <section className="public-container py-14 lg:py-20">
        <SectionHeading
          eyebrow={cmsText('services_support_menu', 'Support menu')}
          title={cmsText("services_support_heading", "What the team can help with.")}
          description={cmsText('services_support_body', 'Every enquiry starts with the vehicle, the part and the outcome you need.')}
        />
        <Reveal>
          <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-brand-line bg-brand-line md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon
              return (
                <article key={service.key} className="bg-white p-7 transition-colors hover:bg-brand-surface">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-brand-line bg-brand-surface text-brand-signal-deep">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 font-display text-xl font-bold text-brand-ink">{text(`service_${service.key}_title`, service.title)}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-brand-muted">{text(`service_${service.key}_body`, service.description)}</p>
                </article>
              )
            })}
          </div>
        </Reveal>
      </section>

      <section className="border-y border-brand-line bg-white py-14 lg:py-20">
        <div className="public-container grid gap-10 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="editorial-kicker">{text('services_enquiry_eyebrow', cmsText("services_enquiry_eyebrow", "Workshop enquiries"))}</p>
            <h2 className="section-title mt-3">{text('services_enquiry_heading', cmsText("services_enquiry_heading", "Need help choosing a part or planning a visit?"))}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-brand-muted">
              {text('services_enquiry_body', cmsText("services_enquiry_body", "Send your vehicle details, the part number or a description of the issue. The team can help confirm availability and the best way to proceed."))}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              to="/contact"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand-signal px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            >
              {cmsText("services_request_assistance", "Request assistance")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/products"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-brand-line px-5 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            >
              {cmsText("nav_browse_products", "Browse products")}
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
