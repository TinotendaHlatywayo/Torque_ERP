import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CloseIcon, CartIcon } from "@/components/public/icons"
import { useCart } from "@/hooks/useCart"
import { storefrontAccountQueryKey } from "@/hooks/useStorefrontAccount"
import { apiErrorMessage } from "@/lib/apiErrors"
import { placeStorefrontOrder } from "@/lib/publicApi"
import { formatStorefrontMoney } from "@/lib/storefront"

type HomeCartDrawerProps = {
  open: boolean
  onClose: () => void
  reservationMinutes: number
}

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }

  return `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function HomeCartDrawer({ open, onClose, reservationMinutes }: HomeCartDrawerProps) {
  const cart = useCart()
  const queryClient = useQueryClient()
  const drawerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState("")
  const [orderKey, setOrderKey] = useState(newIdempotencyKey)
  const [saleNumber, setSaleNumber] = useState("")

  const checkout = useMutation({
    mutationFn: () => placeStorefrontOrder({
      lines: cart.lines.map((line) => ({
        product_slug: line.productSlug,
        quantity: String(line.quantity),
      })),
    }, orderKey),
    onSuccess: async (result) => {
      setSaleNumber(result.order.sale_number)
      setOrderKey(newIdempotencyKey())
      cart.clearCart()
      await queryClient.invalidateQueries({ queryKey: storefrontAccountQueryKey })
    },
    onError: (mutationError: unknown) => {
      setError(apiErrorMessage(mutationError, "We could not place your order. Please try again."))
      setOrderKey(newIdempotencyKey())
    },
  })

  useEffect(() => {
    if (!open) {
      return
    }
    const node = drawerRef.current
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
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault()
        items[items.length - 1].focus()
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault()
        items[0].focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [onClose, open])

  if (!open) {
    return null
  }

  const currency = cart.lines[0]?.currencyCode ?? "USD"

  return (
    <div className="home-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="home-drawer" role="dialog" aria-modal="true" aria-labelledby="home-cart-title" ref={drawerRef}>
        <div className="home-drawer-head">
          <div>
            <p className="home-eyebrow">Your collection list</p>
            <h2 id="home-cart-title">CART ({cart.itemCount})</h2>
          </div>
          <button type="button" className="home-dialog-close" onClick={onClose} aria-label="Close cart">
            <CloseIcon className="home-icon" />
          </button>
        </div>

        {saleNumber ? (
          <div className="home-order-success" aria-live="polite">
            <CartIcon className="home-icon" />
            <h3>Order placed</h3>
            <p>Your real order reference is {saleNumber}.</p>
            <p className="home-order-note">We have reserved these items for collection at your branch.</p>
            <Link className="home-secondary" to="/account" onClick={onClose}>
              VIEW MY ORDERS
            </Link>
          </div>
        ) : cart.lines.length === 0 ? (
          <div className="home-empty-cart">
            <CartIcon className="home-empty-cart-icon" />
            <h3>Your cart is empty</h3>
            <p>Find the part you need and add it here to reserve for collection.</p>
            <a className="home-secondary" href="#results" onClick={onClose}>
              FIND A PART
            </a>
          </div>
        ) : (
          <>
            <ul className="home-cart-lines">
              {cart.lines.map((line) => (
                <li key={line.productSlug}>
                  <div>
                    <strong>{line.name}</strong>
                    <small>{line.sku}</small>
                    <span>{formatStorefrontMoney(line.priceValue, line.currencyCode)}</span>
                  </div>
                  <div className="home-qty">
                    <button
                      type="button"
                      onClick={() => cart.updateQuantity(line.productSlug, line.quantity - 1)}
                      aria-label={`Decrease quantity of ${line.name}`}
                    >
                      -
                    </button>
                    <span aria-live="polite">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => cart.updateQuantity(line.productSlug, line.quantity + 1)}
                      aria-label={`Increase quantity of ${line.name}`}
                    >
                      +
                    </button>
                  </div>
                  <button type="button" className="home-remove" onClick={() => cart.removeItem(line.productSlug)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            <div className="home-cart-summary" aria-live="polite">
              <div>
                <span>Subtotal</span>
                <strong>{formatStorefrontMoney(cart.totalValue, currency)}</strong>
              </div>
              <p>
                Need a short stock hold instead? Open a part and choose Hold for {reservationMinutes} minutes.
              </p>
              {error && <p className="home-cart-error" role="alert">{error}</p>}
              <button
                type="button"
                className="home-cta home-cta-block"
                onClick={() => {
                  setError("")
                  checkout.mutate()
                }}
                disabled={checkout.isPending}
              >
                {checkout.isPending ? "PLACING ORDER..." : "RESERVE FOR COLLECTION"}
              </button>
              <Link className="home-secondary home-secondary-block" to="/cart" onClick={onClose}>
                FULL CHECKOUT
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
