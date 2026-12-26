import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { CartIcon, CloseIcon } from "@/components/public/icons"
import { getPublicProduct, safePublicImageUrl, type ProductSummary } from "@/lib/publicApi"

type HomeProductDialogProps = {
  product: ProductSummary
  reservationMinutes: number
  onClose: () => void
  onAdd: (product: ProductSummary) => void
  onSelectRelated: (product: ProductSummary) => void
}

export function HomeProductDialog({ product, reservationMinutes, onClose, onAdd, onSelectRelated }: HomeProductDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const detailQuery = useQuery({
    queryKey: ["public", "product", product.slug],
    queryFn: () => getPublicProduct(product.slug),
  })

  useEffect(() => {
    const node = dialogRef.current
    if (!node) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const focusable = (): HTMLElement[] => Array.from(
      node.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    )
    focusable()[0]?.focus()

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose()
      }
      if (event.key !== "Tab") {
        return
      }
      const items = focusable()
      if (items.length === 0) {
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [onClose, product.slug])

  const detail = detailQuery.data?.product
  const related = detailQuery.data?.related ?? []
  const imageUrl = safePublicImageUrl(detail?.image_url ?? product.image_url) ?? "/images/site/hero-slide-02.jpg"

  return (
    <div className="home-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="home-dialog" role="dialog" aria-modal="true" aria-labelledby="home-dialog-title" ref={dialogRef}>
        <button type="button" className="home-dialog-close" onClick={onClose} aria-label="Close product details">
          <CloseIcon className="home-icon" />
        </button>

        <div className="home-dialog-image">
          <img src={imageUrl} alt={detail?.image_alt ?? product.image_alt ?? product.name} loading="lazy" />
        </div>

        <div className="home-dialog-content">
          <p className="home-eyebrow">{product.category_name ?? "Motor spare"}</p>
          <h2 id="home-dialog-title">{product.name}</h2>
          <div className="home-dialog-price-row">
            <strong>{product.price}</strong>
            {product.low_stock && product.low_stock_quantity !== null && (
              <span className="home-low">Only {product.low_stock_quantity} left</span>
            )}
          </div>
          <p className="home-dialog-description">
            {detail?.public_description ?? product.short_description}
          </p>

          <h3>Specifications</h3>
          <ul className="home-spec-list">
            {product.specs.length > 0 ? (
              product.specs.map((spec) => <li key={spec}>{spec}</li>)
            ) : (
              <li>SKU details available from your branch</li>
            )}
          </ul>

          <h3>Often fitted together</h3>
          {related.length > 0 ? (
            <div className="home-related">
              {related.map((item) => (
                <button type="button" key={item.slug} onClick={() => onSelectRelated(item)}>
                  <span>{item.name}</span>
                  <small>{item.price}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="home-dialog-note">Ask your branch for compatible parts.</p>
          )}

          <div className="home-dialog-actions">
            <button type="button" className="home-cta" onClick={() => onAdd(product)}>
              <CartIcon className="home-icon" />
              ADD TO CART
            </button>
            {product.can_reserve ? (
              <Link className="home-secondary" to={`/reserve/${product.slug}`} onClick={onClose}>
                HOLD FOR {reservationMinutes} MIN
              </Link>
            ) : (
              <span className="home-secondary home-secondary-disabled">Stock hold unavailable</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
