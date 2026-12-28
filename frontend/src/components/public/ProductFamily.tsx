import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Info, ShoppingCart, X } from 'lucide-react'
import { ProductVisual } from '@/components/public/ProductVisual'
import { Badge } from '@/components/ui/badge'
import { useCart } from '@/hooks/useCart'
import { flyToCart } from '@/lib/flyToCart'
import type { ProductFamily, ProductVariant } from '@/lib/publicApi'
import { formatStorefrontMoney } from '@/lib/storefront'
import { cn } from '@/lib/utils'

export function ProductFamilyCard({
  family,
  onChooseType,
  priority = false,
}: {
  family: ProductFamily
  onChooseType: (family: ProductFamily) => void
  priority?: boolean
}) {
  const categoryHref = family.category_slug ? `/shop/category/${family.category_slug}` : '/shop'

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-brand-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand-signal/50 hover:shadow-editorial focus-within:border-brand-signal/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <button
        type="button"
        onClick={() => onChooseType(family)}
        aria-label={`Choose a type for ${family.family_name}`}
        className="relative block aspect-[4/3] overflow-hidden bg-brand-surface text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-signal"
      >
        <ProductVisual
          src={family.image_url}
          alt={family.image_alt ?? family.family_name}
          caption={family.category_name ?? 'Product photo'}
          className="h-full border-0"
          imageClassName="p-0 sm:p-0 object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.05]"
          meta={false}
          eager={priority}
        />
        <span className="absolute left-3 top-3 z-20 rounded-full bg-brand-ink/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-sm">
          {family.variant_count} types
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <Link
          to={categoryHref}
          className="truncate text-[10px] font-bold uppercase tracking-[0.2em] text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
        >
          {family.category_name ?? 'Motor spare'}
        </Link>
        <h3 className="mt-3 font-display text-xl font-bold leading-none tracking-tight text-brand-ink">
          {family.family_name}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-brand-muted">{family.short_description}</p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-brand-line pt-4">
          <div>
            <p className="data-label">From</p>
            <p className="mt-1 font-display text-2xl font-bold leading-none tracking-tight text-brand-green-deep">
              {formatStorefrontMoney(family.from_price_value ?? 0, family.currency_code)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChooseType(family)}
            aria-label={`Details for ${family.family_name}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-brand-line text-brand-ink transition-colors hover:border-brand-green hover:text-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChooseType(family)}
            aria-label={`Add ${family.family_name} to cart`}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-brand-green px-4 text-xs font-bold text-white transition-colors hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>
    </article>
  )
}

function stockBadge(variant: ProductVariant) {
  if (variant.stock_status === 'out_of_stock') {
    return <Badge variant="neutral">Out of stock</Badge>
  }
  if (variant.stock_status === 'low_stock') {
    return (
      <Badge variant="signal">
        Low stock{variant.low_stock_quantity != null ? ` · ${variant.low_stock_quantity} left` : ''}
      </Badge>
    )
  }
  return <Badge variant="success">In stock</Badge>
}

export function FamilyTypeModal({ family, onClose }: { family: ProductFamily | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const addedTimer = useRef<number | null>(null)
  const [addedName, setAddedName] = useState('')
  const [filter, setFilter] = useState('')
  const { addItem } = useCart()
  const open = family !== null

  useEffect(() => {
    const node = dialogRef.current
    if (!node) {
      return
    }
    if (open && !node.open) {
      node.showModal()
    }
    if (!open && node.open) {
      node.close()
    }
  }, [open])

  useEffect(() => {
    setFilter('')
  }, [family])

  useEffect(() => {
    if (!family?.highlight_slug) {
      return
    }
    const timer = window.setTimeout(() => {
      document.getElementById(`variant-${family.highlight_slug}`)?.scrollIntoView({ block: 'center' })
    }, 140)
    return () => window.clearTimeout(timer)
  }, [family])

  const addVariant = (variant: ProductVariant, source: HTMLElement) => {
    if (variant.price_value === null) {
      return
    }
    addItem({
      productSlug: variant.slug,
      name: variant.name,
      sku: variant.ref || variant.slug,
      priceValue: variant.price_value,
      currencyCode: variant.currency_code,
      imageUrl: variant.image_url,
      quantity: 1,
      maxStock: variant.low_stock ? variant.low_stock_quantity : null,
    })
    flyToCart(source)
    setAddedName(variant.name)
    if (addedTimer.current !== null) {
      window.clearTimeout(addedTimer.current)
    }
    addedTimer.current = window.setTimeout(() => setAddedName(''), 2600)
  }

  useEffect(() => () => {
    if (addedTimer.current !== null) {
      window.clearTimeout(addedTimer.current)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="family-modal-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="type-sheet m-auto max-h-[90vh] w-[min(640px,94vw)] overflow-auto rounded-2xl border border-brand-line bg-white p-0 text-brand-ink shadow-2xl max-sm:mb-0 max-sm:mt-auto max-sm:max-h-[85vh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
    >
      {addedName ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-brand-green-deep px-4 py-3 text-sm font-bold text-white shadow-2xl"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Added to cart · {addedName}
        </div>
      ) : null}
      {family ? (
        <div>
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-brand-line bg-white/95 px-5 py-4 backdrop-blur">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-signal-deep">{family.category_name ?? 'Motor spare'}</p>
              <h2 id="family-modal-title" className="mt-1 font-display text-2xl font-bold leading-tight">{family.family_name}</h2>
              <p className="mt-1 text-xs text-brand-muted">
                {family.variant_count} types · from {formatStorefrontMoney(family.from_price_value ?? 0, family.currency_code)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close type list"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-line text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="border-b border-brand-line px-5 py-3">
            <label htmlFor="family-filter" className="sr-only">Filter by vehicle or type</label>
            <input
              id="family-filter"
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter by vehicle or type..."
              className="h-10 w-full rounded-lg border border-brand-line bg-white px-3 text-sm text-brand-ink placeholder:text-brand-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            />
          </div>

          <ul className="space-y-3 p-5">
            {family.variants
              .filter((variant) => !filter || `${variant.name} ${variant.short_description}`.toLowerCase().includes(filter.toLowerCase()))
              .map((variant) => {
              const highlighted = variant.slug === family.highlight_slug
              const disabled = variant.price_value === null || variant.stock_status === 'out_of_stock'
              return (
                <li
                  key={variant.slug}
                  id={`variant-${variant.slug}`}
                  className={cn(
                    'flex gap-3 rounded-xl border p-3 transition-colors',
                    highlighted ? 'border-brand-signal bg-brand-signal/5 ring-1 ring-brand-signal' : 'border-brand-line bg-white',
                  )}
                >
                  <Link
                    to={`/shop/${variant.slug}`}
                    onClick={onClose}
                    className="block h-24 w-24 shrink-0 overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    aria-label={`View ${variant.name}`}
                  >
                    <ProductVisual
                      src={family.image_url || variant.image_url}
                      alt={family.image_alt ?? family.family_name}
                      className="h-full border-0 bg-brand-surface"
                      imageClassName="p-1.5 object-contain"
                      meta={false}
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold leading-tight text-brand-ink">
                        <Link to={`/shop/${variant.slug}`} onClick={onClose} className="rounded hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                          {variant.name}
                        </Link>
                      </h3>
                      {highlighted ? <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-signal-deep">Match</span> : null}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-brand-muted">{variant.short_description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-brand-muted">
                      <span>Ref {variant.ref || variant.slug}</span>
                      {stockBadge(variant)}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-brand-green-deep">
                        {formatStorefrontMoney(variant.price_value ?? family.from_price_value ?? 0, variant.currency_code)}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={(event) => addVariant(variant, event.currentTarget)}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-green px-3.5 text-xs font-bold text-white transition-colors hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Add ${variant.name} to cart`}
                      >
                        <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                        Add
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </dialog>
  )
}
