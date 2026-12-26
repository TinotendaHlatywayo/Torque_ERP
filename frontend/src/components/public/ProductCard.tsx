import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Info, ShoppingCart, X } from 'lucide-react'
import { toast } from 'sonner'
import { ProductVisual } from '@/components/public/ProductVisual'
import { Badge } from '@/components/ui/badge'
import { useCart } from '@/hooks/useCart'
import { useWishlist } from '@/hooks/useWishlist'
import { flyToCart } from '@/lib/flyToCart'
import type { ProductSummary } from '@/lib/publicApi'
import { formatStorefrontMoney } from '@/lib/storefront'
import { cn } from '@/lib/utils'

type ProductCardProps = {
  product: ProductSummary
  className?: string
  priority?: boolean
}

export function ProductCard({ product, className, priority = false }: ProductCardProps) {
  const { addItem } = useCart()
  const wishlist = useWishlist()
  const saved = wishlist.has(product.slug)
  const productHref = `/shop/${product.slug}`
  const categoryHref = product.category_slug ? `/shop/category/${product.category_slug}` : '/shop'
  const price = formatStorefrontMoney(product.price_value ?? 0, product.currency_code)
  const canBuy = product.price_value !== null
  const [quickOpen, setQuickOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = dialogRef.current
    if (!node) {
      return
    }
    if (quickOpen && !node.open) {
      node.showModal()
    }
    if (!quickOpen && node.open) {
      node.close()
    }
  }, [quickOpen])

  const handleAdd = (source: HTMLElement) => {
    if (product.price_value === null) {
      return
    }
    addItem({
      productSlug: product.slug,
      name: product.name,
      sku: product.slug,
      priceValue: product.price_value,
      currencyCode: product.currency_code,
      imageUrl: product.image_url,
      quantity: 1,
      maxStock: null,
    })
    flyToCart(source)
    toast.success('Added to cart', { description: product.name })
  }

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-brand-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand-signal/50 hover:shadow-editorial focus-within:border-brand-signal/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-brand-surface text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-signal"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual
          src={product.image_url}
          alt={product.image_alt ?? product.name}
          caption={product.category_name ?? 'Product photo'}
          className="h-full border-0"
          imageClassName="p-0 sm:p-0 object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.05]"
          meta={false}
          eager={priority}
        />
        {product.low_stock ? (
          <span className="absolute left-3 top-3 z-20 rounded-full bg-brand-signal px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
            Only {product.low_stock_quantity ?? 'a few'} left
          </span>
        ) : null}
        {product.specs.length > 0 ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:opacity-100">
            {product.specs.slice(0, 3).map((spec) => (
              <span key={spec} className="rounded-full bg-brand-ink/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                {spec}
              </span>
            ))}
          </div>
        ) : null}
      </button>

      <button
        type="button"
        onClick={() => {
          wishlist.toggle(product.slug)
          if (saved) {
            toast('Removed from saved list', { description: product.name })
          } else {
            toast.success('Saved for later', { description: product.name })
          }
        }}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from saved list` : `Save ${product.name}`}
        className={cn(
          'absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal',
          saved
            ? 'border-brand-signal/50 bg-brand-signal/90 text-white'
            : 'border-brand-line/70 bg-white/90 text-brand-muted hover:border-brand-signal hover:text-brand-signal-deep',
        )}
      >
        <Heart className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden="true" />
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={categoryHref}
            className="truncate rounded text-[10px] font-bold uppercase tracking-[0.2em] text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            {product.category_name ?? 'Motor spare'}
          </Link>
          <Badge variant="success" className="shrink-0 whitespace-nowrap px-2 text-[10px]">
            Available to order
          </Badge>
        </div>

        <h3 className="mt-3 font-display text-xl font-bold leading-tight tracking-tight text-brand-ink">
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="line-clamp-2 rounded text-left hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            {product.name}
          </button>
        </h3>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-brand-muted">{product.short_description}</p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-brand-line pt-4">
          <div>
            <p className="data-label">Price</p>
            <p className={cn('mt-1 font-display font-bold leading-tight tracking-tight text-brand-green-deep', product.price_value !== null ? 'text-2xl' : 'text-lg')}>{price}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-brand-line text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              aria-label={`Details for ${product.name}`}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canBuy}
              onClick={(event) => handleAdd(event.currentTarget)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-green px-4 text-xs font-bold text-white transition-colors hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              aria-label={`Add ${product.name} to cart`}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={`quick-view-${product.slug}`}
        onClose={() => setQuickOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setQuickOpen(false)
          }
        }}
        className="m-auto w-[min(560px,92vw)] max-h-[90vh] overflow-auto rounded-2xl border border-brand-line bg-white p-0 text-brand-ink shadow-2xl backdrop:bg-brand-ink/60 backdrop:backdrop-blur-sm"
      >
        <div className="relative">
          <ProductVisual
            src={product.image_url}
            alt={product.image_alt ?? product.name}
            className="aspect-[16/10] border-0 border-b border-brand-line"
            imageClassName="p-0 sm:p-0 object-cover"
            meta={false}
          />
          <button
            type="button"
            onClick={() => setQuickOpen(false)}
            className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-line bg-white/95 text-brand-ink shadow-sm hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            aria-label="Close product details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-signal-deep">
            {product.category_name ?? 'Motor spare'}
          </p>
          <h3 id={`quick-view-${product.slug}`} className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight">
            {product.name}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">{product.short_description}</p>
          {product.specs.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {product.specs.map((spec) => (
                <span key={spec} className="rounded-full border border-brand-line bg-brand-surface px-2.5 py-1 text-[11px] font-semibold text-brand-ink">
                  {spec}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-brand-line pt-4">
            <p className="font-display text-2xl font-bold text-brand-green-deep">{price}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canBuy}
                onClick={(event) => {
                  handleAdd(event.currentTarget)
                  setQuickOpen(false)
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-green px-4 text-xs font-bold text-white hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" /> Add to cart
              </button>
              <Link
                to={productHref}
                className="inline-flex min-h-11 items-center rounded-lg border border-brand-line px-4 text-xs font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                Full details
              </Link>
            </div>
          </div>
        </div>
      </dialog>
    </article>
  )
}
