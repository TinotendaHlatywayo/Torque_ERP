import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import useEmblaCarousel from "embla-carousel-react"
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock3, MapPin, Search, ShieldCheck } from "lucide-react"
import type { PublicCategory, PublicSiteImage } from "@/lib/publicApi"

type HeroShowcaseProps = {
  branchName: string
  branchCode?: string
  kicker: string
  heading: string
  headingAccent?: string
  intro: string
  primaryLabel: string
  secondaryLabel: string
  searchPlaceholder: string
  slides: PublicSiteImage[]
  categories: PublicCategory[]
  reservationMinutes: number
  search: string
  onSearchChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function HeroShowcase({
  branchName,
  branchCode,
  kicker,
  heading,
  headingAccent,
  intro,
  primaryLabel,
  secondaryLabel,
  searchPlaceholder,
  slides,
  categories,
  reservationMinutes,
  search,
  onSearchChange,
  onSubmit,
}: HeroShowcaseProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: slides.length > 1, align: "start" })
  const [selected, setSelected] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelected(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
    }
  }, [emblaApi, onSelect])

  const scrollTo = (index: number) => emblaApi?.scrollTo(index)

  return (
    <section className="relative overflow-hidden border-b border-brand-line bg-brand-surface">
      <div className="absolute inset-y-0 right-0 hidden w-[38%] bg-brand-ink lg:block" aria-hidden="true" />
      <div className="absolute left-0 top-0 h-1.5 w-full bg-brand-signal" aria-hidden="true" />

      <div className="public-container relative grid gap-10 py-12 lg:grid-cols-[0.98fr_1.02fr] lg:items-center lg:gap-16 lg:py-20">
        <div className="relative z-10 animate-fade-up">
          <div className="flex flex-wrap items-center gap-3">
            <p className="editorial-kicker">{kicker}</p>
            {branchCode ? <span className="rounded-full border border-brand-line bg-white px-2.5 py-1 text-[10px] font-bold tracking-wider text-brand-muted">{branchCode}</span> : null}
          </div>

          <h1 className="display-title mt-6 text-[3.35rem] sm:text-6xl lg:text-[5.2rem]">
            {heading}
            {headingAccent ? (
              <>
                <br />
                <span className="text-brand-signal">{headingAccent}</span>
              </>
            ) : null}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-brand-muted sm:text-lg">{intro}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand-ink px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            >
              {primaryLabel}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-12 items-center rounded-lg border border-brand-ink/20 px-5 text-sm font-bold text-brand-ink transition-colors hover:border-brand-ink hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            >
              {secondaryLabel}
            </Link>
          </div>

          <form role="search" onSubmit={onSubmit} className="mt-8 max-w-xl">
            <label htmlFor="hero-search" className="data-label mb-2 block">
              Search the live catalogue
            </label>
            <div className="flex flex-col gap-2 rounded-xl border border-brand-line bg-white p-2 shadow-inset sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
                <input
                  id="hero-search"
                  type="search"
                  value={search}
                  onChange={(event) => onSearchChange(event.target.value)}
                  placeholder={searchPlaceholder}
                  maxLength={80}
                  className="h-12 w-full rounded-lg bg-transparent pl-10 pr-3 text-sm text-brand-ink outline-none placeholder:text-brand-muted/80 focus-visible:ring-2 focus-visible:ring-brand-signal"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-signal px-5 text-sm font-bold text-white transition-colors hover:bg-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                Find parts
              </button>
            </div>
          </form>

          {categories.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {categories.slice(0, 4).map((category) => (
                <Link
                  key={category.slug}
                  to={`/shop/category/${category.slug}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-brand-line bg-white/70 px-3 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="relative z-10">
          {slides.length > 0 ? (
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-brand-ink shadow-editorial" ref={emblaRef}>
                <div className="flex">
                  {slides.map((slide, index) => (
                    <div className="relative min-w-0 flex-[0_0_100%]" key={`${slide.url}-${index}`}>
                      <img
                        src={slide.url}
                        alt={slide.alt}
                        loading={index === 0 ? "eager" : "lazy"}
                        className="aspect-[4/3] w-full object-cover sm:aspect-[16/11]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-ink/85 to-transparent p-5 pt-16">
                        <p className="max-w-md text-sm font-semibold leading-relaxed text-white">{slide.alt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {slides.length > 1 ? (
                <div className="absolute -bottom-5 left-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollTo(selected - 1)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-line bg-white text-brand-ink shadow-sm transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="rounded-full border border-brand-line bg-white px-3 py-2 text-xs font-bold tabular-nums text-brand-ink shadow-sm" aria-live="polite">
                    {String(selected + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollTo(selected + 1)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-line bg-white text-brand-ink shadow-sm transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <div className="absolute -left-6 -top-6 hidden rounded-xl border border-white/15 bg-brand-green-deep px-4 py-3 text-white shadow-editorial lg:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em]">Branch connected</p>
                <p className="mt-1 font-display text-xl font-bold leading-none">{branchName}</p>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/10 bg-brand-ink p-10 text-center shadow-editorial">
              <p className="max-w-sm font-display text-3xl font-bold leading-tight text-white">Live stock, published directly from the branch.</p>
            </div>
          )}
        </div>
      </div>

      <div className="relative border-t border-brand-line bg-white">
        <div className="public-container grid gap-4 py-5 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep"><ShieldCheck className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-brand-ink">Check before you travel</p>
              <p className="text-xs text-brand-muted">Stock and price come from the branch catalogue.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep"><Clock3 className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-brand-ink">Hold it for {reservationMinutes} minutes</p>
              <p className="text-xs text-brand-muted">Reserve short-stock parts while you arrange collection.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep"><MapPin className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-bold text-brand-ink">Collect in Rusape</p>
              <p className="text-xs text-brand-muted">Order online and collect from the branch counter.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
