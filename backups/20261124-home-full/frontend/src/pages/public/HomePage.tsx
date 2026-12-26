import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useQuery } from "@tanstack/react-query"
import { BrandMarquee } from "@/components/public/BrandMarquee"
import { HomeCartDrawer } from "@/components/public/HomeCartDrawer"
import { HomeHeader } from "@/components/public/HomeHeader"
import { HomeProductDialog } from "@/components/public/HomeProductDialog"
import { ArrowRightIcon, SearchIcon, ShieldIcon, TruckIcon, WrenchIcon } from "@/components/public/icons"
import { useCart } from "@/hooks/useCart"
import { usePageMeta } from "@/hooks/usePageMeta"
import {
  getAllPublicProducts,
  getPublicSite,
  safePublicImageUrl,
  type ProductSummary,
  type PublicSiteImage,
} from "@/lib/publicApi"

const SLIDE_KEYS = [
  "home_hero_media_id",
  "home_hero_slide_2_media_id",
  "home_hero_slide_3_media_id",
  "home_hero_slide_4_media_id",
  "home_hero_slide_5_media_id",
]

const FALLBACK_SLIDE_ALTS = [
  "Motor spares ready for collection",
  "Brake pads supplied by Taziva Motor Spares",
  "Air filter supplied by Taziva Motor Spares",
  "Oil filter supplied by Taziva Motor Spares",
  "Spark plugs supplied by Taziva Motor Spares",
]

type SortOption = "name" | "price_asc" | "price_desc" | "low_stock"

function siteImage(images: Record<string, PublicSiteImage | null>, key: string, index: number): string {
  return safePublicImageUrl(images[key]?.url) ?? `/images/site/hero-slide-0${index + 1}.jpg`
}

function productImage(product: ProductSummary): string {
  const direct = safePublicImageUrl(product.image_url)
  if (direct) {
    return direct
  }

  const label = `${product.name} ${product.category_name ?? ""}`.toLowerCase()
  if (label.includes("brake")) {
    return "/images/products/brake-pad-set.jpg"
  }
  if (label.includes("filter")) {
    return "/images/products/oil-filter.jpg"
  }
  if (label.includes("shock") || label.includes("suspension")) {
    return "/images/products/shock-absorber.jpg"
  }
  if (label.includes("spark") || label.includes("plug")) {
    return "/images/products/spark-plugs-4-pack.jpg"
  }

  return "/images/products/air-filter.jpg"
}

export default function HomePage() {
  const cart = useCart()
  const siteQuery = useQuery({ queryKey: ["public", "site"], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const productsQuery = useQuery({ queryKey: ["public", "products", "all"], queryFn: () => getAllPublicProducts(), staleTime: 1000 * 60 * 5 })
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [sort, setSort] = useState<SortOption>("name")
  const [visibleCount, setVisibleCount] = useState(8)
  const [activeSlide, setActiveSlide] = useState(0)
  const [cartOpen, setCartOpen] = useState(false)
  const [dialogProduct, setDialogProduct] = useState<ProductSummary | null>(null)

  const site = siteQuery.data
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data])
  const text = (key: string, fallback: string): string => site?.content.text[key] || fallback
  const images = useMemo(() => site?.content.images ?? {}, [site?.content.images])
  const reservationMinutes = site?.reservation_minutes ?? 15

  usePageMeta(
    text("home_meta_title", "Taziva Motor Spares | Genuine Motor Parts"),
    text("home_meta_description", "Find genuine motor spares, check fitment and reserve stock at your branch."),
  )

  const slides = useMemo(() => SLIDE_KEYS.map((key, index) => ({
    url: siteImage(images, key, index),
    alt: images[key]?.alt ?? FALLBACK_SLIDE_ALTS[index],
  })), [images])

  useEffect(() => {
    if (slides.length < 2) {
      return
    }
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length)
    }, 4800)
    return () => window.clearInterval(timer)
  }, [slides.length])

  useEffect(() => {
    setVisibleCount(8)
  }, [query, category, sort])

  const filteredProducts = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = products.filter((product) => {
      const matchesCategory = category === "all" || product.category_slug === category
      const haystack = [
        product.name,
        product.category_name ?? "",
        product.short_description,
        ...product.specs,
      ].join(" ").toLowerCase()
      return matchesCategory && (!needle || haystack.includes(needle))
    })

    return filtered.sort((left, right) => {
      if (sort === "price_asc") {
        return left.price_value - right.price_value
      }
      if (sort === "price_desc") {
        return right.price_value - left.price_value
      }
      if (sort === "low_stock") {
        return Number(right.low_stock) - Number(left.low_stock) || left.name.localeCompare(right.name)
      }
      return left.name.localeCompare(right.name)
    })
  }, [category, products, query, sort])

  const scrollToResults = (): void => {
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const onHeroSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    scrollToResults()
  }

  const addToCart = (product: ProductSummary): void => {
    cart.addItem({
      productSlug: product.slug,
      name: product.name,
      sku: product.specs.find((spec) => spec.startsWith("Ref "))?.slice(4) ?? product.slug,
      priceValue: product.price_value,
      currencyCode: product.currency_code,
      imageUrl: productImage(product),
      quantity: 1,
      maxStock: product.low_stock ? product.low_stock_quantity : null,
    })
    setDialogProduct(null)
    setCartOpen(true)
  }

  const location = text("contact_location_body", "{branch}, Rusape, Zimbabwe. Confirm the exact shop address with the team.")
    .replace("{branch}", site?.branch.name ?? "Your branch")

  return (
    <div className="homepage">
      <HomeHeader cartCount={cart.itemCount} onCartClick={() => setCartOpen(true)} />

      <main id="main">
        <section className="home-hero" aria-labelledby="home-hero-title">
          <div className="home-hero-slides" aria-hidden="true">
            {slides.map((slide, index) => (
              <div
                key={slide.url}
                className={`home-hero-slide ${index === activeSlide ? "is-active" : ""}`}
                style={{ backgroundImage: `linear-gradient(90deg, rgba(7,31,32,.94) 0%, rgba(7,31,32,.72) 52%, rgba(7,31,32,.22) 100%), url("${slide.url}")` }}
              />
            ))}
          </div>

          <div className="home-hero-inner">
            <div className="home-hero-copy">
              <p className="home-eyebrow home-eyebrow-light">GENUINE PARTS · FAST LOCAL SUPPORT</p>
              <h1 id="home-hero-title">
                THE RIGHT PART.<br />
                <span>IN YOUR HANDS.</span>
              </h1>
              <p className="home-hero-lead">
                Search real stock, check fitment details and reserve for collection at your branch.
              </p>

              <form className="home-hero-search" onSubmit={onHeroSearch} role="search">
                <label className="sr-only" htmlFor="hero-part-search">Search for a part</label>
                <SearchIcon className="home-icon" />
                <input
                  id="hero-part-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search brakes, filters, spark plugs..."
                  autoComplete="off"
                />
                <button type="submit" className="home-cta">FIND PART</button>
              </form>

              <div className="home-hero-meta">
                <span><ShieldIcon className="home-icon" /> Stock checked before collection</span>
                <span><TruckIcon className="home-icon" /> Holds released automatically</span>
              </div>
            </div>

            <div className="home-hero-card" aria-label="Current featured parts">
              <div className="home-hero-card-top">
                <span>LIVE CATALOGUE</span>
                <strong>{products.length} PARTS</strong>
              </div>
              <div className="home-hero-thumbs">
                {products.slice(0, 4).map((product) => (
                  <button type="button" key={product.slug} onClick={() => setDialogProduct(product)} aria-label={`View ${product.name}`}>
                    <img src={productImage(product)} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
              <p>{text("hero_card_body", "Every part below comes from the live catalogue with a real price and collection option.")}</p>
              <div className="home-hero-dots" aria-label="Hero image slides">
                {slides.map((slide, index) => (
                  <button
                    type="button"
                    key={slide.url}
                    className={index === activeSlide ? "is-active" : ""}
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Show slide ${index + 1}: ${slide.alt}`}
                    aria-current={index === activeSlide}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <BrandMarquee />

        <section className="home-section home-results" id="results" aria-labelledby="home-results-title">
          <div className="home-section-head">
            <div>
              <p className="home-eyebrow">PARTS CATALOGUE</p>
              <h2 id="home-results-title">FIND YOUR NEXT PART</h2>
              <p>Search by part name, category, reference or specification. Prices and stock status come from the live catalogue.</p>
            </div>
            <div className="home-results-controls">
              <label htmlFor="results-search">Search the catalogue</label>
              <div className="home-results-search">
                <SearchIcon className="home-icon" />
                <input
                  id="results-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try 'brake' or 'oil filter'"
                  autoComplete="off"
                />
              </div>
              <label htmlFor="results-sort">Sort parts</label>
              <select id="results-sort" value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
                <option value="name">Name (A-Z)</option>
                <option value="price_asc">Price (low to high)</option>
                <option value="price_desc">Price (high to low)</option>
                <option value="low_stock">Low stock first</option>
              </select>
            </div>
          </div>

          <div className="home-chips" aria-label="Filter by category">
            <button type="button" className={category === "all" ? "is-active" : ""} onClick={() => setCategory("all")}>
              ALL PARTS
            </button>
            {(site?.categories ?? []).map((item) => (
              <button
                type="button"
                key={item.slug}
                className={category === item.slug ? "is-active" : ""}
                onClick={() => setCategory(item.slug)}
              >
                {item.name.toUpperCase()}
              </button>
            ))}
          </div>

          <p className="home-result-count" aria-live="polite">
            {productsQuery.isPending ? "Loading live catalogue..." : `${filteredProducts.length} parts found`}
          </p>

          {productsQuery.isError && (
            <div className="home-state" role="alert">
              We could not load the live catalogue. Please refresh and try again.
            </div>
          )}

          {productsQuery.isPending && (
            <div className="home-product-grid">
              {Array.from({ length: 8 }, (_, index) => <div className="home-product-skeleton" key={index} />)}
            </div>
          )}

          {productsQuery.isSuccess && filteredProducts.length === 0 && (
            <div className="home-state">
              No parts matched that search. Try a different name, reference or category.
            </div>
          )}

          {filteredProducts.length > 0 && (
            <>
              <div className="home-product-grid">
                {filteredProducts.slice(0, visibleCount).map((product) => (
                  <article className="home-product-card" key={product.id}>
                    <div className="home-product-image">
                      <img src={productImage(product)} alt={product.image_alt ?? product.name} loading="lazy" />
                      {product.low_stock && product.low_stock_quantity !== null && (
                        <span className="home-low">Only {product.low_stock_quantity} left</span>
                      )}
                    </div>
                    <div className="home-product-body">
                      <p className="home-product-category">{product.category_name ?? "Motor spare"}</p>
                      <h3>{product.name}</h3>
                      <p className="home-product-description">{product.short_description}</p>
                      <ul className="home-card-specs">
                        {product.specs.slice(0, 3).map((spec) => <li key={spec}>{spec}</li>)}
                      </ul>
                      <div className="home-product-footer">
                        <strong>{product.price}</strong>
                        {product.can_reserve ? (
                          <button type="button" className="home-card-add" onClick={() => addToCart(product)}>
                            ADD TO CART
                          </button>
                        ) : (
                          <a className="home-card-ask" href="#contact">ASK YOUR BRANCH</a>
                        )}
                      </div>
                      <button type="button" className="home-card-view" onClick={() => setDialogProduct(product)}>
                        VIEW DETAILS <ArrowRightIcon className="home-icon" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <button type="button" className="home-show-more" onClick={() => setVisibleCount((count) => count + 8)}>
                  SHOW MORE PARTS
                </button>
              )}
            </>
          )}
        </section>

        <section className="home-section home-about" id="about" aria-labelledby="home-about-title">
          <div className="home-about-media">
            <img src={siteImage(images, "about_media_id", 5)} alt={images.about_media_id?.alt ?? "Taziva Motor Spares team and workshop"} loading="lazy" />
          </div>
          <div className="home-about-copy">
            <p className="home-eyebrow">WHY TAZIVA</p>
            <h2 id="home-about-title">LOCAL KNOW-HOW,<br />BACKED BY REAL STOCK.</h2>
            <p>{text("about_intro", "We help drivers and workshops source the right motor spares quickly, with fitment support and straightforward collection.")}</p>
            <div className="home-benefits">
              <div><ShieldIcon className="home-icon" /><span><strong>Stock checked</strong><small>Every order is confirmed against live stock.</small></span></div>
              <div><WrenchIcon className="home-icon" /><span><strong>Fitment support</strong><small>Send a part number or vehicle detail and we will help.</small></span></div>
              <div><TruckIcon className="home-icon" /><span><strong>Collection at your branch</strong><small>Reserve online and collect when it suits you.</small></span></div>
            </div>
          </div>
        </section>

        <section className="home-section home-services" id="services" aria-labelledby="home-services-title">
          <div className="home-section-head">
            <div>
              <p className="home-eyebrow">SERVICES</p>
              <h2 id="home-services-title">MORE THAN A PARTS COUNTER</h2>
            </div>
          </div>
          <div className="home-service-grid">
            <article><span>01</span><h3>Parts sourcing</h3><p>Search the catalogue or ask your branch to source a hard-to-find part.</p></article>
            <article><span>02</span><h3>Fitment checks</h3><p>Confirm compatibility before you collect using references and vehicle details.</p></article>
            <article><span>03</span><h3>Short stock holds</h3><p>Hold a part for {reservationMinutes} minutes while you arrange collection.</p></article>
          </div>
        </section>

        <section className="home-section home-contact" id="contact" aria-labelledby="home-contact-title">
          <div className="home-contact-card">
            <div>
              <p className="home-eyebrow">GET IN TOUCH</p>
              <h2 id="home-contact-title">{text("contact_heading", "Tell us what you need.")}</h2>
              <p>{text("contact_intro", "Send a part number, vehicle detail or service question. We will help you find the right next step.")}</p>
            </div>
            <div className="home-contact-details">
              <div><strong>Location</strong><p>{location}</p></div>
              <div><strong>Opening hours</strong><p>{text("contact_hours_body", "Contact the team to confirm today's hours and collection times.")}</p></div>
              <div><strong>Phone and WhatsApp</strong><p>{text("contact_phone_body", "Use the enquiry form below and include the best number to reach you.")}</p></div>
              <a className="home-secondary" href="#results">FIND A PART <ArrowRightIcon className="home-icon" /></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-main">
          <div>
            <strong>TAZIVA MOTOR SPARES</strong>
            <p>Genuine parts, fitment support and reliable collection at your branch.</p>
          </div>
          <div><strong>SHOP</strong><a href="#results">All parts</a><a href="#services">Services</a></div>
          <div><strong>ACCOUNT</strong><a href="/account">My orders</a><a href="/cart">My cart</a></div>
          <div><strong>VISIT</strong><p>{site?.branch.name ?? "Your branch"}</p><p>{site?.branch.code ?? ""}</p></div>
        </div>
        <div className="home-footer-bottom">
          <span>© {new Date().getFullYear()} Taziva Motor Spares</span>
          <span>{site?.branch.currency_code ?? "USD"} prices · Stock confirmed before collection</span>
        </div>
      </footer>

      {dialogProduct && (
        <HomeProductDialog
          product={dialogProduct}
          reservationMinutes={reservationMinutes}
          onClose={() => setDialogProduct(null)}
          onAdd={addToCart}
          onSelectRelated={(product) => setDialogProduct(product)}
        />
      )}

      <HomeCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        reservationMinutes={reservationMinutes}
      />
    </div>
  )
}
