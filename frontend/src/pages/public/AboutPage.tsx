import { cmsText } from '@/lib/cmsText'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Handshake, PackageCheck, ScanLine } from 'lucide-react'
import { PublicShell } from '@/components/layout/PublicShell'
import { PublicPageHero } from '@/components/public/PublicPageHero'
import { SectionHeading } from '@/components/public/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useRotatingCatalogue } from '@/hooks/useRotatingCatalogue'
import { getPublicSite } from '@/lib/publicApi'

export default function AboutPage() {
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const { featured } = useRotatingCatalogue()
  const content = siteQuery.data?.content
  const text = (key: string, fallback: string) => content?.text[key] || fallback
  const values = [
    { icon: BadgeCheck, title: cmsText('about_value_1_title', 'Quality-focused sourcing'), body: cmsText('about_value_1_body', 'Parts selected with reliability and fitment in mind.') },
    { icon: Handshake, title: cmsText('about_value_2_title', 'Local guidance'), body: cmsText('about_value_2_body', 'A real team to help with vehicle and part details.') },
    { icon: PackageCheck, title: cmsText('about_value_3_title', 'Easy collection'), body: cmsText('about_value_3_body', 'Order online and collect from the branch counter.') },
    { icon: ScanLine, title: cmsText('about_value_4_title', 'Transparent buying'), body: cmsText('about_value_4_body', 'Clear names, photos, descriptions and prices.') },
  ]

  usePageMeta(
    text('about_meta_title', cmsText("about_meta_title", "About Us | Taziva Motor Spares")),
    text('about_meta_description', cmsText("about_meta_description", "Learn how Taziva Motor Spares supports drivers and workshops with motor spares and local service in Rusape.")),
  )

  return (
    <PublicShell>
      <PublicPageHero
        eyebrow={text('about_eyebrow', 'About TMS')}
        title={text('about_heading', cmsText("about_heading", "Parts and workshop support you can count on."))}
        description={text('about_intro', cmsText("about_intro", "Taziva Motor Spares brings parts enquiries, online ordering and workshop support together in one place for drivers and fleets in Rusape and beyond."))}
        className="lg:py-10"
        backgroundImage={content?.images.about_media_id?.url || '/images/site/shop-interior.jpg'}
        meta="Rusape branch"
        visual={
          <div className="grid w-[300px] grid-cols-2 gap-3 sm:w-[340px]" aria-label="Featured parts">
            {featured.map((item, index) => (
              <Link
                key={item.image}
                to={`/shop/${item.slug}`}
                className={`group flex flex-col overflow-hidden rounded-xl bg-white text-brand-ink shadow-editorial transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${index % 2 === 1 ? 'lg:translate-y-4' : ''}`}
              >
                <div className="aspect-[4/3] overflow-hidden bg-brand-surface">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
                <div className="flex flex-col gap-1 px-2.5 py-2">
                  <strong className="truncate font-display text-xs font-bold leading-tight" title={item.name}>{item.name}</strong>
                  <span className="self-start rounded-full bg-brand-pale px-2 py-0.5 text-[10px] font-bold text-brand-green-deep">
                    {cmsText('about_from_price', 'from')} {item.price}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        }
      >
        <Link
          to="/contact"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-mint px-5 text-sm font-bold text-brand-ink transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
        >
          {cmsText("about_get_in_touch", "Get in touch")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/shop"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
        >
          {cmsText("nav_browse_products", "Browse products")}
        </Link>
      </PublicPageHero>

      <section className="public-container py-14 lg:py-20">
        <Reveal>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <SectionHeading
              eyebrow={text('about_approach_eyebrow', 'Our approach')}
              title={text('about_approach_heading', cmsText("about_approach_heading", "Fitment first, price clearly."))}
              description={text('about_approach_body_one', cmsText("about_approach_body_one", "Tell us what vehicle you drive and what it needs. We help confirm the right part, show the current catalogue price, and give you a simple way to order or reserve."))}
            />
            <div className="border-l-2 border-brand-signal pl-6">
              <p className="text-base leading-8 text-brand-muted">
                {text('about_approach_body_two', cmsText("about_approach_body_two", "Our online store is connected to the same TMS stock system used by the branch, so customers see live product information instead of a static catalogue."))}
              </p>
              <dl className="mt-8 grid gap-px overflow-hidden rounded-xl border border-brand-line bg-brand-line sm:grid-cols-3">
                <InfoTile label={cmsText('about_info_catalogue', 'Catalogue')} value={cmsText("about_info_live", "Live")} />
                <InfoTile label={cmsText('about_info_collection', 'Collection')} value={cmsText("about_info_local", "Local")} />
                <InfoTile label={cmsText('about_info_payments', 'Payments')} value={cmsText("about_info_on_collection", "On collection")} />
              </dl>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-brand-line bg-white py-14 lg:py-20">
        <div className="public-container">
          <SectionHeading
            eyebrow={cmsText('about_standards_eyebrow', 'What we stand for')}
            title={cmsText("about_standards_heading", "Practical help, not sales noise.")}
            description={cmsText('about_standards_body', 'The storefront is built around the details that stop a wrong part being ordered.')}
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <article key={value.title} className="hairline-card rounded-xl p-6 transition-colors hover:border-brand-signal/60">
                <value.icon className="h-6 w-6 text-brand-signal-deep" aria-hidden="true" />
                <h3 className="mt-5 font-display text-xl font-bold text-brand-ink">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">{value.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="public-container py-14 lg:py-20">
        <Reveal>
          <div className="flex flex-col gap-6 rounded-2xl border border-brand-line bg-white p-8 shadow-editorial sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="editorial-kicker">{cmsText("about_next_step", "Next step")}</p>
              <h2 className="section-title mt-3">{text('about_next_heading', cmsText("about_next_heading", "Find the part you need."))}</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-muted">{cmsText("about_search_hint", "Search stock, confirm the details, then collect from the branch.")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand-ink px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                {cmsText("nav_browse_products", "Browse products")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center rounded-lg border border-brand-line px-5 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                {cmsText("contact_eyebrow", "Contact us")}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PublicShell>
  )
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white p-5">
      <dt className="data-label">{label}</dt>
      <dd className="mt-2 font-display text-2xl font-bold text-brand-ink">{value}</dd>
    </div>
  )
}
