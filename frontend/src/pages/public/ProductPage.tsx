import { cmsText } from '@/lib/cmsText'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, Clock3, Heart, MapPin, Minus, Plus, ShieldCheck, ShoppingBag, Store } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, LoadingState } from '@/components/feedback/StateComponents'
import { PublicShell } from '@/components/layout/PublicShell'
import { ProductCard } from '@/components/public/ProductCard'
import { ProductVisual } from '@/components/public/ProductVisual'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useCart } from '@/hooks/useCart'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useWishlist } from '@/hooks/useWishlist'
import { apiErrorMessage } from '@/lib/apiErrors'
import { formatStorefrontMoney } from '@/lib/storefront'
import { getPublicProduct, getPublicSite } from '@/lib/publicApi'

export default function ProductPage() {
  const { slug = '' } = useParams()
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const navigate = useNavigate()
  const { addItem } = useCart()
  const wishlist = useWishlist()
  const productQuery = useQuery({
    queryKey: ['public', 'product', slug],
    queryFn: () => getPublicProduct(slug),
    enabled: Boolean(slug),
    staleTime: 1000 * 60,
  })
  const siteQuery = useQuery({
    queryKey: ['public', 'site'],
    queryFn: getPublicSite,
    staleTime: 1000 * 60 * 5,
  })

  useEffect(() => {
    setQuantity(1)
    setActiveImage(0)
  }, [slug])

  const data = productQuery.data
  const galleryImages = data?.product.image_url ? [data.product.image_url] : []
  const saved = data ? wishlist.has(data.product.slug) : false
  const branchName = siteQuery.data?.branch.name ?? cmsText("brand_name", "Taziva Motor Spares")
  const cartLine = data && data.product.price_value !== null
    ? {
        productSlug: data.product.slug,
        name: data.product.name,
        sku: data.product.slug,
        priceValue: data.product.price_value,
        currencyCode: data.product.currency_code,
        imageUrl: data.product.image_url,
        quantity,
        maxStock: null,
      }
    : null

  const addToCart = () => {
    if (!cartLine) return
    addItem(cartLine)
    toast.success('Added to cart', { description: `${quantity} × ${data?.product.name}` })
  }

  const buyNow = () => {
    if (!cartLine) return
    addItem(cartLine)
    navigate('/cart')
  }

  usePageMeta(
    data ? `${data.product.name} | Taziva Motor Spares` : 'Motor Spare | Taziva Motor Spares',
    data?.product.short_description ?? 'View motor spares with photos, descriptions and prices from Taziva Motor Spares.',
  )

  return (
    <PublicShell>
      <div className="public-container py-6 lg:py-8">
        <nav aria-label="Breadcrumb" className="text-xs text-brand-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link to="/" className="rounded hover:text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">{cmsText("nav_home", "Home")}</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to="/shop" className="rounded hover:text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">{cmsText("nav_shop", "Shop")}</Link></li>
            {data?.product.category_slug ? (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    to={`/shop/category/${data.product.category_slug}`}
                    className="rounded hover:text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                  >
                    {data.product.category_name ?? cmsText('product_category', 'Category')}
                  </Link>
                </li>
              </>
            ) : null}
            {data ? (
              <>
                <li aria-hidden="true">/</li>
                <li className="font-bold text-brand-ink" aria-current="page">{data.product.name}</li>
              </>
            ) : null}
          </ol>
        </nav>

        {productQuery.isPending ? <div className="mt-8"><LoadingState text="Loading product details..." /></div> : null}

        {productQuery.isError ? (
          <div className="mt-8">
            <ErrorState
              title="This product is unavailable"
              description={apiErrorMessage(productQuery.error, 'It may have been removed from the public catalogue.')}
              retry={() => void productQuery.refetch()}
            />
            <div className="mt-4 flex justify-center">
              <Link to="/shop" className="inline-flex min-h-11 items-center rounded-lg bg-brand-ink px-5 text-sm font-bold text-white hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2">
                {cmsText("product_back_to_shop", "Back to shop")}
              </Link>
            </div>
          </div>
        ) : null}

        {data ? (
          <>
            <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <div className="min-w-0">
                <div className={galleryImages.length > 1 ? 'grid gap-4 sm:grid-cols-[96px_1fr]' : 'grid gap-4'}>
                  {galleryImages.length > 1 ? (
                    <div className="hidden gap-3 sm:flex sm:flex-col" aria-label="Product image thumbnails">
                      {galleryImages.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          onClick={() => setActiveImage(index)}
                          aria-pressed={index === activeImage}
                          aria-label={`Show image ${index + 1} of ${galleryImages.length}`}
                          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                        >
                          <ProductVisual
                            src={image}
                            alt=""
                            caption="Thumb"
                            className={`aspect-square ${index === activeImage ? 'border-brand-signal' : ''}`}
                            imageClassName="p-3"
                          />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <ProductVisual
                    src={galleryImages[activeImage] ?? data.product.image_url}
                    alt={data.product.image_alt ?? data.product.name}
                    caption="Product photo"
                    code={data.product.slug.slice(0, 10).toUpperCase()}
                    badge={data.product.can_reserve ? cmsText("product_reserve_eligible", "Reserve eligible") : undefined}
                    className="aspect-[4/3] w-full"
                    imageClassName="p-10"
                    eager
                  />
                </div>

                <div className="mt-8 border-t border-brand-line pt-8">
                  {data.product.category_name ? (
                    <Link
                      to={data.product.category_slug ? `/shop/category/${data.product.category_slug}` : '/shop'}
                      className="inline-flex min-h-11 items-center rounded text-[11px] font-bold uppercase tracking-[0.2em] text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    >
                      {data.product.category_name}
                    </Link>
                  ) : null}
                  <h1 className="display-title mt-3 text-4xl sm:text-5xl">{data.product.name}</h1>
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">{data.product.short_description}</p>

                  <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-brand-line bg-brand-line sm:grid-cols-3">
                    <SpecTile icon={Store} label="Sold by" value={branchName} />
                    <SpecTile icon={MapPin} label="Collection" value={cmsText("header_promo", "Pay on collection")} />
                    <SpecTile icon={ShieldCheck} label="Catalogue" value={data.product.category_name ?? 'Uncategorised'} />
                  </div>

                  <div className="mt-8">
                    <h2 className="data-label">{cmsText("product_description", "Description")}</h2>
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-brand-muted">
                      {data.product.public_description || data.product.short_description}
                    </p>
                  </div>

                  {data.product.fitments && data.product.fitments.length > 0 ? (
                    <div className="mt-8">
                      <h2 className="data-label">{cmsText("product_fits_these_vehicles", "Fits these vehicles")}</h2>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {data.product.fitments.map((fitment) => (
                          <li key={`${fitment.make}-${fitment.model}-${fitment.year_from}-${fitment.engine}`} className="rounded-lg border border-brand-line bg-white px-3 py-2 text-sm">
                            <span className="font-bold text-brand-ink">{fitment.make} {fitment.model}</span>
                            <span className="text-brand-muted">
                              {' · '}{fitment.year_from ?? 'Any'}–{fitment.year_to ?? 'now'}
                              {fitment.engine ? ` · ${fitment.engine}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {data.product.oem_refs && data.product.oem_refs.length > 0 ? (
                    <div className="mt-6">
                      <h2 className="data-label">{cmsText("product_oem_references", "OEM references")}</h2>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {data.product.oem_refs.map((ref) => (
                          <span key={`${ref.oem_number}-${ref.brand}`} className="rounded-full border border-brand-line bg-white px-2.5 py-1 text-xs font-semibold text-brand-ink">
                            {ref.oem_number}{ref.brand ? ` · ${ref.brand}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <aside className="h-fit rounded-2xl border border-brand-line bg-white p-6 shadow-editorial lg:sticky lg:top-36">
                <p className="data-label">{cmsText("product_online_price", "Online price")}</p>
                <p className="mt-2 font-display text-4xl font-bold leading-none tracking-tight text-brand-ink">
                  {formatStorefrontMoney(data.product.price_value ?? 0, data.product.currency_code)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="success"><Check className="h-3 w-3" aria-hidden="true" /> {cmsText("product_available_to_order", "Available to order")}</Badge>
                  {data.product.can_reserve ? <Badge variant="signal"><Clock3 className="h-3 w-3" aria-hidden="true" /> {cmsText("product_reserve_eligible", "Reserve eligible")}</Badge> : null}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    wishlist.toggle(data.product.slug)
                    if (saved) {
                      toast('Removed from saved list', { description: data.product.name })
                    } else {
                      toast.success(cmsText("product_saved_for_later", "Saved for later"), { description: data.product.name })
                    }
                  }}
                  aria-pressed={saved}
                  aria-label={saved ? `Remove ${data.product.name} from saved list` : `Save ${data.product.name}`}
                  className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${saved ? 'border-brand-signal/50 bg-brand-signal/10 text-brand-signal-deep' : 'border-brand-line text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep'}`}
                >
                  <Heart className={saved ? 'h-4 w-4 fill-current' : 'h-4 w-4'} aria-hidden="true" />
                  {saved ? cmsText("product_saved_for_later", "Saved for later") : cmsText("product_save_for_later", "Save for later")}
                </button>

                <div className="mt-6 border-t border-brand-line pt-5">
                  <p className="data-label" id="product-quantity-label">{cmsText("product_quantity", "Quantity")}</p>
                  <div className="mt-2 inline-flex items-center rounded-lg border border-brand-line">
                    <button
                      type="button"
                      onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                      className="flex h-11 w-11 items-center justify-center rounded-l-lg text-brand-ink hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-12 text-center text-sm font-bold tabular-nums text-brand-ink" aria-live="polite" aria-labelledby="product-quantity-label">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((current) => Math.min(999, current + 1))}
                      className="flex h-11 w-11 items-center justify-center rounded-r-lg text-brand-ink hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <Button type="button" variant="signal" size="lg" className="mt-6 w-full" onClick={addToCart}>
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" /> {cmsText("product_add_to_cart", "Add to cart")}
                </Button>
                <Button type="button" variant="outline" size="lg" className="mt-3 w-full" onClick={buyNow}>
                  {cmsText("product_buy_now", "Buy now")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>

                {data.can_reserve && data.product.can_reserve ? (
                  <Link
                    to={`/reserve/${data.product.slug}`}
                    className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg text-sm font-bold text-brand-signal-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                  >
                    {cmsText("product_reserve_this_part", "Reserve this part instead")}
                  </Link>
                ) : null}

                <div className="mt-6 space-y-3 border-t border-brand-line pt-5 text-xs text-brand-muted">
                  <p className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-success" aria-hidden="true" /> {cmsText("product_checkout_account", "Checkout with your TMS account")}</p>
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-signal-deep" aria-hidden="true" /> {cmsText('product_collect_from', 'Collect from {branchName}').replace('{branchName}', branchName)}</p>
                  <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-signal-deep" aria-hidden="true" /> {cmsText("product_pay_on_collection", "Pay when you collect your order")}</p>
                </div>
              </aside>
            </section>

            {data.related.length > 0 ? (
              <section className="mt-14 border-t border-brand-line pt-8" aria-labelledby="related-products-heading">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="editorial-kicker">{cmsText("product_you_may_also_need", "You may also need")}</p>
                    <h2 id="related-products-heading" className="section-title mt-3">{cmsText("product_related_spares", "Related spares")}</h2>
                  </div>
                  <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                    {cmsText("product_see_all_products", "See all products")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {data.related.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </PublicShell>
  )
}

function SpecTile({ icon: Icon, label, value }: { icon: typeof Store; label: string; value: string }) {
  return (
    <div className="bg-white p-5">
      <Icon className="h-5 w-5 text-brand-signal-deep" aria-hidden="true" />
      <p className="data-label mt-4">{label}</p>
      <p className="mt-1 text-sm font-bold text-brand-ink">{value}</p>
    </div>
  )
}
