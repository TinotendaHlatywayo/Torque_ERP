import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, ShoppingBag, X } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldIcon } from '@/components/public/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCart } from '@/hooks/useCart'
import { useStorefrontAccount, storefrontAccountQueryKey } from '@/hooks/useStorefrontAccount'
import { apiErrorMessage } from '@/lib/apiErrors'
import { formatStorefrontMoney } from '@/lib/storefront'
import { readSavedLocation, saveLocation } from '@/lib/savedLocation'
import {
  getPublicBranches,
  getPublicSite,
  placeStorefrontOrder,
  validationFieldErrors,
  type StorefrontOrder,
} from '@/lib/publicApi'
import { consumeCartOpenRequest, onCartOpen } from '@/lib/cartDrawer'

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function CartDrawerHost() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (localStorage.getItem('openCartAfterAuth') === '1') {
      localStorage.removeItem('openCartAfterAuth')
      setOpen(true)
    }
    const unsubscribe = onCartOpen(() => setOpen(true))
    if (consumeCartOpenRequest()) {
      setOpen(true)
    }
    return unsubscribe
  }, [])

  return <CartDrawer open={open} onClose={() => setOpen(false)} />
}

function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const cart = useCart()
  const accountQuery = useStorefrontAccount()
  const queryClient = useQueryClient()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<'cart' | 'checkout'>('cart')
  const [checkoutId] = useState(() => `TMS-ECO-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`)
  const [ecocashRef, setEcocashRef] = useState('')
  const [popFile, setPopFile] = useState<File | null>(null)
  const [phone, setPhone] = useState('')
  const [fulfilment, setFulfilment] = useState<'collection' | 'delivery'>('collection')
  const [address, setAddress] = useState('')
  const [collectionBranchId, setCollectionBranchId] = useState('')
  const [notes, setNotes] = useState('')
  const [saveAsDefault, setSaveAsDefault] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [orderKey, setOrderKey] = useState(newIdempotencyKey)
  const [createdOrder, setCreatedOrder] = useState<StorefrontOrder | null>(null)
  const [showAuthGate, setShowAuthGate] = useState(false)
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const branchesQuery = useQuery({ queryKey: ['public', 'branches'], queryFn: getPublicBranches, staleTime: 1000 * 60 * 5 })
  const branches = branchesQuery.data?.branches ?? []
  const text = (key: string, fallback: string) => siteQuery.data?.content.text[key] || fallback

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
    if (!collectionBranchId && branchesQuery.data?.default_branch_id) {
      setCollectionBranchId(branchesQuery.data.default_branch_id)
    }
  }, [branchesQuery.data, collectionBranchId])

  useEffect(() => {
    if (!open) {
      return
    }
    const saved = readSavedLocation(accountQuery.data?.user?.email)
    if (saved) {
      setAddress((current) => current || saved)
    }
  }, [accountQuery.data?.user?.email, open])

  const currency = cart.lines[0]?.currencyCode ?? 'USD'

  const handleCheckout = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const finalNotes = [
        notes.trim(),
        `Checkout ID: ${checkoutId}`,
        `EcoCash Number: 0786366855`,
        ecocashRef ? `EcoCash Ref/SMS: ${ecocashRef}` : '',
        popFile ? `Proof of Payment File: ${popFile.name}` : '',
      ].filter(Boolean).join(' · ')

      const response = await placeStorefrontOrder(
        {
          lines: cart.lines.map((line) => ({ product_slug: line.productSlug, quantity: String(line.quantity) })),
          phone: phone.trim() || undefined,
          fulfilment_type: fulfilment,
          collection_branch_id: fulfilment === 'collection' && collectionBranchId ? collectionBranchId : undefined,
          address: address.trim() || undefined,
          notes: finalNotes || undefined,
        },
        orderKey,
      )
      if (fulfilment === 'delivery' && saveAsDefault) {
        saveLocation(address, accountQuery.data?.user?.email)
      }
      setCreatedOrder(response.order)
      cart.clearCart()
      setOrderKey(newIdempotencyKey())
      await queryClient.invalidateQueries({ queryKey: storefrontAccountQueryKey })
    } catch (err: unknown) {
      const errors = validationFieldErrors(err)
      setError(errors.lines ?? errors.idempotency_key ?? apiErrorMessage(err, 'Unable to place your order. Please try again.'))
      setOrderKey(newIdempotencyKey())
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="cart-drawer m-0 ml-auto h-dvh max-h-dvh w-full border-0 bg-white p-0 text-brand-ink shadow-2xl sm:w-[min(50vw,560px)] sm:rounded-l-3xl"
    >
      <div className="flex h-dvh flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-brand-line px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-green-deep">Online store</p>
            <h2 id="cart-drawer-title" className="mt-1 font-display text-2xl font-bold text-brand-ink">
              {text('cart_heading', 'Your cart')}
              {cart.itemCount > 0 ? <span className="ml-2 text-sm font-bold text-brand-muted">({cart.itemCount})</span> : null}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-line text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {createdOrder ? (
            <div aria-live="polite" className="rounded-2xl border border-brand-green/40 bg-brand-surface p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-green-deep">Order placed</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-brand-ink">Order {createdOrder.sale_number}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink/80">
                {createdOrder.fulfilment_type === 'delivery'
                  ? `We have reserved your items for delivery${createdOrder.delivery_address ? ` to ${createdOrder.delivery_address}` : ''}.`
                  : `We have reserved your items for collection${createdOrder.collection_branch ? ` at ${createdOrder.collection_branch}` : ' at the branch'}.`}{' '}
                Your order total is {createdOrder.total}.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/account" onClick={onClose} className="inline-flex min-h-11 items-center rounded-lg bg-brand-green-deep px-4 text-sm font-bold text-white hover:bg-brand-green-deep/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                  View my orders
                </Link>
                <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-lg border border-brand-ink/10 px-4 text-sm font-bold text-brand-ink hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                  Continue shopping
                </button>
              </div>
            </div>
          ) : cart.lines.length === 0 ? (
            <div className="grid place-content-center justify-items-center gap-3 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-surface text-brand-green-deep">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="font-display text-xl font-bold text-brand-ink">Your cart is empty</p>
              <p className="max-w-xs text-sm text-brand-ink/70">Browse the catalogue and add the parts you need.</p>
              <Link to="/shop" onClick={onClose} className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-brand-green-deep px-5 text-sm font-bold text-white hover:bg-brand-green-deep/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                Browse parts
              </Link>
            </div>
          ) : (
            <>
              <ul className="space-y-3" aria-label="Cart items">
                {cart.lines.map((line) => (
                  <li key={line.productSlug} className="flex gap-3 rounded-xl border border-brand-ink/10 bg-white p-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-brand-ink/10 bg-brand-surface">
                      {line.imageUrl ? (
                        <img src={line.imageUrl} alt="" width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/shop/${line.productSlug}`} onClick={onClose} className="block truncate text-sm font-bold text-brand-ink hover:text-brand-green-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                        {line.name}
                      </Link>
                      <p className="mt-0.5 truncate text-[11px] text-brand-ink/55">{line.sku}</p>
                      <p className="mt-1 text-sm font-bold text-brand-green-deep">{formatStorefrontMoney(line.priceValue, line.currencyCode)}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-brand-ink/10">
                          <button type="button" onClick={() => cart.updateQuantity(line.productSlug, line.quantity - 1)} className="h-9 w-9 rounded-l-lg text-base font-bold hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green" aria-label={`Decrease quantity of ${line.name}`}>-</button>
                          <span className="w-8 text-center text-xs font-bold" aria-live="polite">{line.quantity}</span>
                          <button type="button" onClick={() => cart.updateQuantity(line.productSlug, line.quantity + 1)} className="h-9 w-9 rounded-r-lg text-base font-bold hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green" aria-label={`Increase quantity of ${line.name}`}>+</button>
                        </div>
                        <button type="button" onClick={() => cart.removeItem(line.productSlug)} className="rounded px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-xl border border-brand-ink/10 bg-brand-surface/60 p-4">
                <div className="flex items-center justify-between text-sm text-brand-ink/80">
                  <span>Subtotal ({cart.itemCount} item(s))</span>
                  <span>{formatStorefrontMoney(cart.totalValue, currency)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-base font-black text-brand-ink">
                  <span>Order total</span>
                  <span>{formatStorefrontMoney(cart.totalValue, currency)}</span>
                </div>
                <p className="mt-2 flex items-start gap-2 text-xs font-semibold text-brand-green-deep">
                  <ShieldIcon className="h-4 w-4 shrink-0" />
                  EcoCash payment & delivery updates supported.
                </p>
              </div>

              <div className="mt-5">
                <Button
                  type="button"
                  onClick={() => {
                    if (!accountQuery.data?.user) {
                      setShowAuthGate(true)
                    } else {
                      setStep('checkout')
                    }
                  }}
                  className="min-h-12 w-full bg-brand-green-deep text-white hover:bg-brand-green-deep/90 focus-visible:ring-brand-green"
                >
                  Proceed to Checkout ({formatStorefrontMoney(cart.totalValue, currency)})
                </Button>
              </div>
            </>
          )}

          {step === 'checkout' && !createdOrder && cart.lines.length > 0 ? (
            <div className="space-y-5 py-2">
              <div className="flex items-center justify-between border-b border-brand-line pb-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="text-xs font-bold text-brand-green-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
                >
                  ← Back to cart items
                </button>
                <span className="rounded-md bg-brand-surface px-2.5 py-1 font-mono text-xs font-bold text-brand-ink">
                  Checkout ID: {checkoutId}
                </span>
              </div>

                <form className="space-y-5" onSubmit={handleCheckout} noValidate>
                  {error ? (
                    <div role="alert" aria-live="assertive" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
                  ) : null}

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-bold text-brand-ink">How would you like to receive your order?</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm ${fulfilment === 'collection' ? 'border-brand-green bg-brand-surface' : 'border-brand-ink/10'}`}>
                        <input type="radio" name="fulfilment" value="collection" className="mt-0.5" checked={fulfilment === 'collection'} onChange={() => setFulfilment('collection')} />
                        <span>
                          <span className="block font-bold text-brand-ink">Collect at branch</span>
                          <span className="mt-0.5 block text-xs text-brand-ink/60">Rusape branch.</span>
                        </span>
                      </label>
                      <label className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm ${fulfilment === 'delivery' ? 'border-brand-green bg-brand-surface' : 'border-brand-ink/10'}`}>
                        <input type="radio" name="fulfilment" value="delivery" className="mt-0.5" checked={fulfilment === 'delivery'} onChange={() => setFulfilment('delivery')} />
                        <span>
                          <span className="block font-bold text-brand-ink">Deliver to me</span>
                          <span className="mt-0.5 block text-xs text-brand-ink/60">We arrange delivery.</span>
                        </span>
                      </label>
                    </div>
                  </fieldset>

                  <div className="space-y-2">
                    <Label htmlFor="cart-phone">Delivery updates phone number (WhatsApp / SMS)</Label>
                    <Input id="cart-phone" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+263 78 636 6855" autoComplete="tel" required />
                  </div>

                  {fulfilment === 'collection' ? (
                    <div className="rounded-lg border border-brand-green/30 bg-brand-surface p-3 text-sm">
                      <label htmlFor="cart-collection-branch" className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-brand-green-deep">
                        <MapPin className="h-4 w-4" aria-hidden="true" /> Collect from branch
                      </label>
                      <select
                        id="cart-collection-branch"
                        value={collectionBranchId}
                        onChange={(event) => setCollectionBranchId(event.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border border-brand-ink/15 bg-white px-3 text-sm font-semibold text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
                      >
                        {branches.length === 0 ? (
                          <option value="">{siteQuery.data?.branch.name ?? 'Taziva Motor Spares'}</option>
                        ) : (
                          branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>
                              {branch.name}{branch.code ? ` (${branch.code})` : ''}{branch.is_storefront ? ' - main store' : ''}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <DeliveryLocationField address={address} onChange={setAddress} />
                      <label className="flex items-start gap-2 text-xs font-semibold text-brand-ink">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4"
                          checked={saveAsDefault}
                          onChange={(event) => setSaveAsDefault(event.target.checked)}
                        />
                        <span>Save this as my default delivery location</span>
                      </label>
                    </div>
                  )}

                  {/* EcoCash Payment Box */}
                  <div className="rounded-xl border-2 border-brand-green/40 bg-brand-pale/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-green-deep">Zimbabwe Payment</span>
                      <span className="rounded bg-brand-green text-white px-2 py-0.5 text-xs font-bold">EcoCash</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-brand-ink">Send payment to EcoCash Number:</p>
                      <p className="font-mono text-xl font-black text-brand-green-deep select-all">0786366855</p>
                      <p className="text-xs text-brand-muted mt-1">Name: Taziva Motor Spares · Amount: {formatStorefrontMoney(cart.totalValue, currency)}</p>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-brand-line">
                      <Label htmlFor="ecocash-ref">EcoCash Reference / SMS ID</Label>
                      <Input
                        id="ecocash-ref"
                        value={ecocashRef}
                        onChange={(e) => setEcocashRef(e.target.value)}
                        placeholder="e.g. CI26XXXXXXXX"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pop-file">Upload Proof of Payment (Screenshot)</Label>
                      <Input
                        id="pop-file"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPopFile(e.target.files?.[0] || null)}
                        className="cursor-pointer text-xs"
                      />
                      {popFile ? <p className="text-xs text-brand-green-deep font-semibold">Attached: {popFile.name}</p> : null}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cart-notes">Order notes (optional)</Label>
                    <Input id="cart-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Special instructions" />
                  </div>

                  <Button type="submit" className="min-h-12 w-full bg-brand-green-deep text-white hover:bg-brand-green-deep/90 focus-visible:ring-brand-green" disabled={loading}>
                    {loading ? 'Processing payment & order...' : `Complete Order & Pay - ${formatStorefrontMoney(cart.totalValue, currency)}`}
                  </Button>
                  <p className="text-center text-xs text-brand-muted">Secure checkout generated under ID {checkoutId}.</p>
                </form>            </div>
          ) : null}
        </div>
        {showAuthGate ? (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="auth-gate-title">
            <div className="w-full max-w-sm rounded-2xl border border-brand-line bg-white p-6 text-center shadow-2xl">
              <h3 id="auth-gate-title" className="font-display text-xl font-bold text-brand-ink">Sign in to proceed with payment</h3>
              <p className="mt-2 text-sm text-brand-ink/70">Please sign in or create an account to complete your delivery and payment details.</p>
              <div className="mt-5 flex flex-col gap-2">
                <Link to="/login?redirect=/cart" onClick={() => setShowAuthGate(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-green-deep px-4 text-sm font-bold text-white hover:bg-brand-green-deep/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                  Sign in
                </Link>
                <Link to="/signup?redirect=/cart" onClick={() => setShowAuthGate(false)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-ink/10 px-4 text-sm font-bold text-brand-ink hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
                  Create account
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  )
}

function DeliveryLocationField({ address, onChange }: { address: string; onChange: (value: string) => void }) {
  const trimmed = address.trim()
  const mapsUrl = trimmed
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`
    : 'https://www.google.com/maps'

  return (
    <div className="space-y-2">
      <Label htmlFor="checkout-address">Delivery address</Label>
      <Input
        id="checkout-address"
        value={address}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Street, suburb, city"
        required
        autoComplete="street-address"
        aria-describedby="checkout-address-help"
      />
      <p id="checkout-address-help" className="text-xs text-brand-ink/60">
        Type the full delivery address. You can{' '}
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-green-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green">
          look it up on Google Maps
        </a>{' '}
        and paste it here.
      </p>
    </div>
  )
}
