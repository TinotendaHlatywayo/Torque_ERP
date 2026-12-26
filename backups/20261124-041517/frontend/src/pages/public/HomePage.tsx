import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, ClipboardCheck, PackageSearch, Store, Wrench } from 'lucide-react'
import { ErrorState, LoadingState } from '@/components/feedback/StateComponents'
import { usePageMeta } from '@/hooks/usePageMeta'
import { PublicShell } from '@/components/layout/PublicShell'
import { HeroShowcase } from '@/components/public/HeroShowcase'
import { ProductCard } from '@/components/public/ProductCard'
import { SectionHeading } from '@/components/public/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { apiErrorMessage } from '@/lib/apiErrors'
import { getPublicSite, type PublicSiteImage } from '@/lib/publicApi'

const heroSlideKeys = [
  'home_hero_media_id',
  'home_hero_slide_2_media_id',
  'home_hero_slide_3_media_id',
  'home_hero_slide_4_media_id',
  'home_hero_slide_5_media_id',
  'home_hero_slide_6_media_id',
  'home_hero_slide_7_media_id',
  'home_hero_slide_8_media_id',
  'home_hero_slide_9_media_id',
  'home_hero_slide_10_media_id',
]

export default function HomePage() {
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const siteQuery = useQuery({
    queryKey: ['public', 'site'],
    queryFn: getPublicSite,
    staleTime: 1000 * 60 * 5,
  })

  const content = siteQuery.data?.content
  const text = (key: string, fallback: string) => content?.text[key] || fallback
  const heroSlides = heroSlideKeys
    .map((key) => content?.images[key])
    .filter((slide): slide is PublicSiteImage => Boolean(slide?.url))

  usePageMeta(
    text('home_meta_title', 'Taziva Motor Spares | Motor Spares & Workshop Support'),
    text('home_meta_description', 'Browse genuine motor spares with photos, descriptions and prices, then order online or reserve stock.'),
  )

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = search.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
  }

  return (
    <PublicShell>
      {siteQuery.isPending ? (
        <div className="public-container py-16">
          <LoadingState text="Loading the catalogue..." />
        </div>
      ) : null}

      {siteQuery.isError ? (
        <div className="public-container py-16">
          <ErrorState
            title="The storefront could not be loaded"
            description={apiErrorMessage(siteQuery.error, 'Please try again in a moment.')}
            retry={() => void siteQuery.refetch()}
          />
        </div>
      ) : null}

      {siteQuery.data ? (
        <>
          <HeroShowcase
            branchName={siteQuery.data.branch.name}
            branchCode={siteQuery.data.branch.code}
            kicker={text('home_eyebrow', `${siteQuery.data.branch.name} · ${siteQuery.data.branch.code}`)}
            heading={text('home_heading', 'The right part.')}
            headingAccent={text('home_heading_accent', 'The right price.')}
            intro={text('home_intro', 'Browse motor spares with clear photos, descriptions and prices. Order online for collection or reserve short-stock parts in minutes.')}
            primaryLabel={text('home_shop_button', 'Shop all spares')}
            secondaryLabel={text('home_account_button', 'Customer account')}
            searchPlaceholder={text('home_search_placeholder', 'Try filters, brakes, spark plugs...')}
            slides={heroSlides}
            categories={siteQuery.data.categories}
            reservationMinutes={siteQuery.data.reservation_minutes}
            search={search}
            onSearchChange={setSearch}
            onSubmit={submitSearch}
          />

          {!siteQuery.data.catalogue_ready ? (
            <div className="border-b border-amber-200 bg-amber-50" role="status">
              <p className="public-container py-4 text-sm text-amber-900">
                The storefront is online, but no active branch has been configured yet. Catalogue browsing and orders will appear once a branch is active.
              </p>
            </div>
          ) : null}

          {siteQuery.data.categories.length > 0 ? (
            <section className="public-container py-14 lg:py-20">
              <SectionHeading
                eyebrow={text('home_browse_eyebrow', 'Browse the catalogue')}
                title={text('home_browse_heading', 'Shop by category')}
                description="Jump straight to the parts that fit the job. Categories come from the live branch catalogue."
                action={
                  <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                    View all spares <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                }
              />
              <Reveal delay={80}>
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {siteQuery.data.categories.slice(0, 8).map((category, index) => (
                    <Link
                      key={category.slug}
                      to={`/shop/category/${category.slug}`}
                      className="group flex min-h-32 flex-col justify-between rounded-xl border border-brand-line bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-brand-signal/60 hover:shadow-editorial motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    >
                      <div className="flex items-start justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep">
                          <Wrench className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-muted">Group {index + 1}</span>
                      </div>
                      <span className="mt-4 flex items-center justify-between gap-2 font-display text-xl font-bold leading-tight text-brand-ink">
                        {category.name}
                        <ArrowRight className="h-4 w-4 shrink-0 text-brand-signal transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </Reveal>
            </section>
          ) : null}

          {siteQuery.data.featured.length > 0 ? (
            <section className="border-y border-brand-line bg-white py-14 lg:py-20">
              <div className="public-container">
                <SectionHeading
                  eyebrow={text('home_featured_eyebrow', 'Popular right now')}
                  title={text('home_featured_heading', 'Featured spares')}
                  description="Fast-moving stock from the active branch catalogue. Availability and price are shown before you order."
                  action={
                    <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                      See everything <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  }
                />
                <Reveal delay={100}>
                  <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {siteQuery.data.featured.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </Reveal>
              </div>
            </section>
          ) : null}

          <section className="bg-brand-ink py-14 text-white lg:py-20">
            <div className="public-container">
              <div className="max-w-2xl">
                <p className="editorial-kicker text-brand-mint">How it works</p>
                <h2 className="section-title mt-3 text-white">From search to collection, without the guesswork.</h2>
              </div>
              <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
                <ProcessStep
                  icon={PackageSearch}
                  step="Step A"
                  title="Find the part"
                  body="Search the live catalogue, filter by category and compare photos, descriptions and prices."
                />
                <ProcessStep
                  icon={ClipboardCheck}
                  step="Step B"
                  title="Reserve or order"
                  body={`Add stock to your cart, or hold short-stock items for ${siteQuery.data.reservation_minutes} minutes while you arrange collection.`}
                />
                <ProcessStep
                  icon={Store}
                  step="Step C"
                  title="Collect in Rusape"
                  body="Collect from the branch counter with your order reference. Pay on collection, not before."
                />
              </div>
            </div>
          </section>

          <section className="public-container py-14 lg:py-20">
            <Reveal>
              <div className="relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-brand-line bg-white p-8 shadow-editorial sm:p-10 lg:flex-row lg:items-center lg:justify-between">
                <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-signal" aria-hidden="true" />
                <div>
                  <p className="editorial-kicker">TMS workspace</p>
                  <h2 className="section-title mt-3">Part of the team?</h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-muted sm:text-base">
                    Sign in to manage reservations, stock, sales, workshop jobs and the rest of your branch operations.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/shop"
                    className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand-ink px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
                  >
                    Continue shopping <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex min-h-12 items-center rounded-lg border border-brand-line px-5 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
                  >
                    {text('team_login_label', 'Team sign in')}
                  </Link>
                </div>
              </div>
            </Reveal>
          </section>

          <section className="border-t border-brand-line bg-white">
            <div className="public-container flex flex-wrap items-center justify-center gap-x-10 gap-y-3 py-6 text-xs font-bold text-brand-muted">
              <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-brand-success" aria-hidden="true" /> Clear prices</span>
              <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-brand-success" aria-hidden="true" /> Local collection</span>
              <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-brand-success" aria-hidden="true" /> TMS stock system</span>
            </div>
          </section>
        </>
      ) : null}
    </PublicShell>
  )
}

function ProcessStep({ icon: Icon, step, title, body }: { icon: typeof PackageSearch; step: string; title: string; body: string }) {
  return (
    <div className="bg-brand-ink p-7">
      <div className="flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 text-brand-mint">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">{step}</span>
      </div>
      <h3 className="mt-6 font-display text-2xl font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/60">{body}</p>
    </div>
  )
}
