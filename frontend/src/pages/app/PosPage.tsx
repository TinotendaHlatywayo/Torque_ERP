import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Command } from 'cmdk'
import { Check, Minus, Package, Plus, Printer, Search, ShoppingCart, Tablet, Trash2, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'
import { safePublicImageUrl } from '@/lib/publicApi'
import { cn } from '@/lib/utils'
import type { PaginatedProducts, Product } from '@/lib/catalogue'
import { calculateCart, type CartLineInput, type PosProductOption, type PosUnitOption } from '@/lib/pricing'
import type { SaleDetail } from '@/lib/sales'

type CartLine = CartLineInput & { key: string; floorInput: string }

type SearchableProduct = PosProductOption & {
  imageUrl: string | null
  imageAlt: string | null
}

type PaymentMethodOption = { value: string; label: string }

const DEFAULT_PAYMENT_METHODS: PaymentMethodOption[] = [
  { value: 'cash_usd', label: 'Cash (USD)' },
  { value: 'cash_zwg', label: 'Cash (ZWG)' },
  { value: 'ecocash_usd', label: 'EcoCash (USD)' },
  { value: 'ecocash_zwg', label: 'EcoCash (ZWG)' },
  { value: 'card_usd', label: 'Card (USD)' },
  { value: 'other', label: 'Other' },
]

const DEFAULT_FLOOR_RATIO = 0.8
const SEARCH_RESULT_LIMIT = 12

function formatMinor(minor: number, currency: string): string {
  const sign = minor < 0 ? '-' : ''
  const value = Math.abs(minor) / 100
  const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const code = (currency || '').trim().toUpperCase()
  if (!code || code === 'USD' || code === '$') {
    return `${sign}$${formatted}`
  }
  return `${sign}${code} ${formatted}`
}

const APPROVAL_REASON_LABELS: Record<string, string> = {
  discount_exceeds_allowed_threshold: 'Discount exceeds the allowed threshold',
  below_floor_price: 'Price is below the floor',
}

function reasonLabel(reason: string): string {
  return APPROVAL_REASON_LABELS[reason] ?? reason.replace(/_/g, ' ')
}

function matchScore(text: string, query: string): number | null {
  const haystack = text.toLowerCase()
  const needle = query.toLowerCase()
  const direct = haystack.indexOf(needle)
  if (direct >= 0) {
    return 1000 - direct
  }

  let cursor = 0
  let score = 0
  let lastIndex = -2
  for (const character of needle) {
    const index = haystack.indexOf(character, cursor)
    if (index === -1) {
      return null
    }
    score += index === lastIndex + 1 ? 6 : 1
    lastIndex = index
    cursor = index + 1
  }
  return score
}

function rankProducts<T extends PosProductOption>(products: T[], query: string): T[] {
  const needle = query.trim()
  if (!needle) {
    return products
  }

  return products
    .map((product) => {
      const nameScore = matchScore(product.name, needle)
      const skuScore = matchScore(product.sku, needle)
      const barcodeScore = product.barcode ? matchScore(product.barcode, needle) : null
      const score = nameScore
        ?? (skuScore !== null ? skuScore - 500 : null)
        ?? (barcodeScore !== null ? barcodeScore - 800 : null)
      return { product, score }
    })
    .filter((entry): entry is { product: T; score: number } => entry.score !== null)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.product)
}

function pluralizeUnit(name: string, quantity: string): string {
  const amount = Number(quantity)
  if (!quantity || Number.isNaN(amount) || amount === 1) {
    return name
  }
  return name.endsWith('x') ? `${name}es` : name.endsWith('s') ? name : `${name}s`
}

function productImageSource(product: Product): { url: string | null; alt: string | null } {
  const url = safePublicImageUrl(product.public_image_url ?? product.public_image_preview_url ?? null)
  return { url, alt: product.public_image_alt ?? product.name }
}

function toSearchableProduct(product: Product): SearchableProduct {
  const { url, alt } = productImageSource(product)
  const units: PosUnitOption[] = []
  if (product.base_unit) {
    units.push({
      id: product.base_unit.id,
      code: product.base_unit.code,
      name: product.base_unit.name,
      priceMinor: product.selling_price_minor,
    })
  }
  for (const unit of product.alternate_units ?? []) {
    if (unit.is_active && unit.unit) {
      units.push({
        id: unit.unit.id,
        code: unit.unit.code,
        name: unit.unit.name,
        priceMinor: unit.selling_price_minor,
      })
    }
  }
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    barcode: product.barcode,
    currency_code: product.currency_code,
    stockOnHand: product.stock?.quantity_on_hand,
    isLowStock: product.stock?.is_low ?? false,
    units,
    imageUrl: url,
    imageAlt: alt,
  }
}

function lineForProduct(product: SearchableProduct): CartLine {
  const unit = product.units[0]
  const floorMinor = unit ? Math.round(unit.priceMinor * DEFAULT_FLOOR_RATIO) : 0
  return {
    key: crypto.randomUUID(),
    productId: product.id,
    unitId: unit?.id ?? '',
    quantity: '1',
    discountPercent: 0,
    floorPriceMinor: floorMinor,
    floorInput: unit ? (floorMinor / 100).toFixed(2) : '',
    taxRatePercent: 0,
  }
}

function ProductThumb({ product, className }: { product: SearchableProduct | null | undefined; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const src = product?.imageUrl ?? null
  if (!src || src === failedSrc) {
    return (
      <div
        className={cn('flex items-center justify-center rounded-lg bg-muted text-muted-foreground', className)}
        aria-hidden="true"
      >
        <Package className="h-5 w-5" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={product?.imageAlt ?? product?.name ?? 'Product'}
      className={cn('object-cover', className)}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}

type ProductComboboxProps = {
  products: SearchableProduct[]
  value: string
  onChange: (productId: string) => void
  touchMode: boolean
}

function ProductCombobox({ products, value, onChange, touchMode }: ProductComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const selected = products.find((product) => product.id === value)
  const matches = rankProducts(products, query)
  const visible = matches.slice(0, SEARCH_RESULT_LIMIT)

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <Command shouldFilter={false}>
        <div className="relative">
          <Search className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ${touchMode ? 'left-4 h-5 w-5' : 'left-3 h-4 w-4'}`} aria-hidden="true" />
          <Command.Input
            value={query}
            onValueChange={(next) => {
              setQuery(next)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setOpen(false)
              }
            }}
            placeholder={selected ? `${selected.sku} · ${selected.name}` : 'Search by name, ID, SKU or barcode...'}
            aria-label="Search product"
            className={`flex w-full rounded-lg border border-input bg-background pr-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${touchMode ? 'h-14 pl-11 text-base' : 'h-11 pl-9 text-sm'}`}
          />
        </div>
        {open && (
          <Command.List className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border bg-card p-1 shadow-xl">
            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">No matching products.</Command.Empty>
            {visible.map((product) => (
              <Command.Item
                key={product.id}
                value={product.id}
                onSelect={() => {
                  onChange(product.id)
                  setQuery('')
                  setOpen(false)
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg data-[selected=true]:bg-muted ${touchMode ? 'px-4 py-3 text-base' : 'px-3 py-2 text-sm'}`}
              >
                <ProductThumb product={product} className="h-9 w-9 shrink-0 rounded-lg ring-1 ring-border/60" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{product.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    ID: {product.sku}{product.barcode ? ` · ${product.barcode}` : ''}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {formatMinor(product.units[0]?.priceMinor ?? 0, product.currency_code)}
                  </span>
                  {product.stockOnHand !== undefined && (
                    <span className={`text-[11px] ${product.isLowStock ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {Number(product.stockOnHand) <= 0 ? 'Out of stock' : `Stock ${product.stockOnHand}`}
                    </span>
                  )}
                </span>
              </Command.Item>
            ))}
            {matches.length > visible.length && (
              <p className="px-3 py-2 text-xs text-muted-foreground">{matches.length - visible.length} more match - keep typing to narrow.</p>
            )}
          </Command.List>
        )}
      </Command>
    </div>
  )
}

type SearchBarProps = {
  products: SearchableProduct[]
  query: string
  onQueryChange: (value: string) => void
  onAdd: (productId: string) => void
  inCartIds: Set<string>
}

function SearchBar({ products, query, onQueryChange, onAdd, inCartIds }: SearchBarProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const trimmed = query.trim()
  const matches = trimmed ? rankProducts(products, trimmed) : []
  const visible = matches.slice(0, SEARCH_RESULT_LIMIT)

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false)
            }
          }}
          placeholder="Search by full name, ID, SKU or barcode..."
          aria-label="Search products"
          className="h-12 rounded-xl border-border/70 bg-background pl-11 pr-10 text-base shadow-sm transition-shadow focus-visible:shadow-md"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              onQueryChange('')
              setOpen(false)
            }}
            aria-label="Clear search"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      {open && trimmed ? (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
          <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
            <p className="text-xs font-medium text-muted-foreground">
              {matches.length === 0 ? 'No results' : `${matches.length} result${matches.length === 1 ? '' : 's'}`}
            </p>
            <p className="text-xs text-muted-foreground">Click an item to add it to cart</p>
          </div>
          {visible.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matching products for &quot;{trimmed}&quot;.</p>
          ) : (
            <ul className="max-h-[24rem] divide-y divide-border/60 overflow-y-auto">
              {visible.map((product) => {
                const inCart = inCartIds.has(product.id)
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onAdd(product.id)
                        setOpen(false)
                      }}
                      className={cn(
                        'group flex w-full items-center gap-4 px-4 py-3 text-left transition-all hover:bg-brand-green/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        inCart && 'bg-brand-green/[0.03]',
                      )}
                    >
                      <ProductThumb product={product} className="h-12 w-12 shrink-0 rounded-xl ring-1 ring-border/60" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground group-hover:text-brand-green">{product.name}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          ID: <span className="font-medium text-foreground/70">{product.sku}</span>
                          {product.barcode ? <span> · {product.barcode}</span> : null}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-foreground">{formatMinor(product.units[0]?.priceMinor ?? 0, product.currency_code)}</p>
                        {product.stockOnHand !== undefined ? (
                          <p className={cn('mt-0.5 text-[11px] font-medium', product.isLowStock ? 'text-destructive' : 'text-muted-foreground')}>
                            {Number(product.stockOnHand) <= 0 ? 'Out of stock' : `${product.stockOnHand} in stock`}
                          </p>
                        ) : null}
                      </div>
                      <span className={cn('ml-1 inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors', inCart ? 'bg-brand-green/10 text-brand-green' : 'bg-muted text-muted-foreground group-hover:bg-brand-green group-hover:text-white')}>
                        {inCart ? <><Check className="h-3 w-3" /> In cart</> : <><Plus className="h-3 w-3" /> Add</>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {matches.length > visible.length && (
            <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">{matches.length - visible.length} more match - keep typing to narrow.</p>
          )}
        </div>
      ) : !trimmed ? (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span>Search by full name, ID, SKU or barcode. Click an item to add it to the cart below.</span>
        </div>
      ) : null}
    </div>
  )
}

function PosPage() {
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id
  const canView = branch?.permissions.includes('branch.inventory.view') ?? false
  const canSell = branch?.permissions.includes('branch.sales.create') ?? false
  const canManageSettings = branch?.permissions.includes('branch.settings.manage') ?? false

  const [lines, setLines] = useState<CartLine[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [taxRate, setTaxRate] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [paymentAmount, setPaymentAmount] = useState<string | null>(null)
  const [paymentCurrency, setPaymentCurrency] = useState<string | null>(null)
  const [overrideReason, setOverrideReason] = useState('')
  const [validationError, setValidationError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [receiptSale, setReceiptSale] = useState<SaleDetail | null>(null)
  const [touchMode, setTouchMode] = useState(() => localStorage.getItem('pos-touch-mode') === '1')
  const [paymentMethodsOpen, setPaymentMethodsOpen] = useState(false)
  const [methodDrafts, setMethodDrafts] = useState<PaymentMethodOption[]>([])

  const toggleTouchMode = (value: boolean) => {
    setTouchMode(value)
    localStorage.setItem('pos-touch-mode', value ? '1' : '0')
  }

  const productsQuery = useQuery({
    queryKey: ['pos-products', branchId],
    queryFn: async () => {
      const response = await api.get<PaginatedProducts>(`/api/branches/${branchId}/products`, {
        params: { status: 'active', per_page: 100 },
      })
      return response.data.data
    },
    enabled: Boolean(branchId && canView),
  })

  const paymentMethodsQuery = useQuery({
    queryKey: ['payment-methods', branchId],
    queryFn: async () => {
      const response = await api.get<{ data: PaymentMethodOption[] }>(`/api/branches/${branchId}/payment-methods`)
      return response.data.data
    },
    enabled: Boolean(branchId && canView),
    staleTime: 5 * 60 * 1000,
  })

  const paymentMethods = paymentMethodsQuery.data ?? DEFAULT_PAYMENT_METHODS

  useEffect(() => {
    if (!paymentMethods.some((method) => method.value === paymentMethod)) {
      setPaymentMethod(paymentMethods[0]?.value ?? 'other')
    }
  }, [paymentMethods, paymentMethod])

  const openPaymentMethods = () => {
    setMethodDrafts(paymentMethods.map((method) => ({ ...method })))
    setPaymentMethodsOpen(true)
  }

  const paymentMethodsMutation = useMutation({
    mutationFn: async () => {
      const response = await api.patch<{ data: PaymentMethodOption[] }>(
        `/api/branches/${branchId}/payment-methods`,
        { methods: methodDrafts },
      )
      return response.data.data
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['payment-methods', branchId] })
      setPaymentMethodsOpen(false)
    },
  })

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data])
  const productOptions: SearchableProduct[] = useMemo(() => products.map(toSearchableProduct), [products])

  const addProductToCart = (productId: string) => {
    setLines((current) => {
      if (current.some((line) => line.productId === productId)) {
        return current
      }
      const product = productOptions.find((item) => item.id === productId)
      if (!product) {
        return current
      }
      return [...current, lineForProduct(product)]
    })
  }

  const normalizedLines: CartLineInput[] = lines.map((line) => ({
    ...line,
    taxRatePercent: Number(taxRate || 0),
  }))

  const cart = calculateCart(normalizedLines, productOptions)

  const updateLine = (key: string, patch: Partial<CartLine>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const removeLine = (key: string) => setLines((current) => current.filter((line) => line.key !== key))

  const clearCart = () => {
    setLines([])
    setTaxRate('0')
    setPaymentAmount(null)
    setPaymentCurrency(null)
    setOverrideReason('')
    setValidationError('')
  }

  const controlSize = touchMode ? 'h-14 text-base' : 'h-11'
  const actionSize = touchMode ? 'min-h-14 text-base' : 'min-h-11'

  const floorForPrice = (priceMinor: number) => {
    const floorMinor = Math.round(priceMinor * DEFAULT_FLOOR_RATIO)
    return { floorPriceMinor: floorMinor, floorInput: (floorMinor / 100).toFixed(2) }
  }

  const handleUnitChange = (line: CartLine, unitId: string) => {
    const product = productOptions.find((item) => item.id === line.productId)
    const unit = product?.units.find((item) => item.id === unitId)
    updateLine(line.key, { unitId, ...(unit ? floorForPrice(unit.priceMinor) : {}) })
  }

  const handleLineProductChange = (line: CartLine, productId: string) => {
    if (!productId || productId === line.productId) {
      return
    }
    const product = productOptions.find((item) => item.id === productId)
    if (!product) {
      return
    }
    const unit = product.units[0]
    updateLine(line.key, {
      productId,
      unitId: unit?.id ?? '',
      ...(unit ? floorForPrice(unit.priceMinor) : {}),
    })
  }

  const cartCurrency = lines
    .map((line) => productOptions.find((product) => product.id === line.productId))
    .find((product) => Boolean(product))?.currency_code ?? productOptions[0]?.currency_code ?? 'USD'
  const currency = paymentCurrency ?? cartCurrency
  const paymentAmountMajor = paymentAmount ?? (cart.totalMinor / 100).toFixed(2)
  const amountMinor = Math.round(Number(paymentAmountMajor || 0) * 100)
  const changeMinor = amountMinor - cart.totalMinor
  const paymentMethodLabel = paymentMethods.find((method) => method.value === paymentMethod)?.label ?? paymentMethod.replace(/_/g, ' ')

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post<{ data: SaleDetail }>(
        `/api/branches/${branchId}/checkout`,
        {
          lines: normalizedLines.map((line) => ({
            product_id: line.productId,
            unit_id: line.unitId,
            quantity: line.quantity,
            discount_percent: line.discountPercent,
            floor_price_minor: line.floorPriceMinor,
            tax_rate_percent: line.taxRatePercent,
          })),
          payments: [{
            method: paymentMethod,
            amount_minor: Number(amountMinor),
            currency_code: currency.trim().toUpperCase(),
          }],
          discount_override_reason: cart.requiresApproval ? overrideReason.trim() : undefined,
        },
        { headers: { 'Idempotency-Key': crypto.randomUUID() } },
      )
      return response.data.data
    },
    onSuccess: async (sale) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sales', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['sale', branchId, sale.id] }),
        queryClient.invalidateQueries({ queryKey: ['pos-products', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['catalogue', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['stock-products', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['stock-levels', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['stock-movements', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['customers', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-v2', branchId] }),
      ])
      setConfirmOpen(false)
      setReceiptSale(sale)
      setLines([])
      setSearchQuery('')
      setTaxRate('0')
      setPaymentAmount(null)
      setPaymentCurrency(null)
      setOverrideReason('')
    },
  })

  const printAndCloseReceipt = () => {
    window.print()
    setReceiptSale(null)
  }

  const submitCheckout = () => {
    setValidationError('')
    if (!canSell || checkoutMutation.isPending) return
    if (normalizedLines.some((line) => !line.productId || !(Number(line.quantity) > 0))) {
      setValidationError('Select a product and a positive quantity for every cart line.')
      return
    }
    if (!Number.isFinite(Number(paymentAmountMajor)) || amountMinor < 1) {
      setValidationError('Amount paid must be greater than zero.')
      return
    }
    if (currency.trim().length !== 3) {
      setValidationError('Currency must be a 3-letter code.')
      return
    }
    if (cart.requiresApproval && overrideReason.trim() === '') {
      setValidationError('An override reason is required for this sale.')
      return
    }
    setConfirmOpen(true)
  }

  if (!meQuery.data) {
    return (
      <AppShell>
        <LoadingState text="Loading branch access..." />
      </AppShell>
    )
  }

  if (!branch) {
    return (
      <AppShell>
        <PermissionDeniedState
          title="No branch membership"
          description="Your account is active but is not assigned to a branch. Ask a platform administrator for access."
        />
      </AppShell>
    )
  }

  if (!canView) {
    return (
      <AppShell>
        <PermissionDeniedState description="Your role does not include permission to view inventory." />
      </AppShell>
    )
  }

  const inCartIds = new Set(lines.filter((line) => line.productId).map((line) => line.productId))

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card to-brand-green/[0.04] p-5 shadow-sm sm:p-6">
          <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-brand-green/[0.06] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-brand-mint/20 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-green text-white shadow-sm">
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-green">Checkout</p>
                <h1 className="mt-0.5 font-display text-4xl font-bold tracking-tight text-foreground sm:text-[2.5rem]">Point of sale</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {branch.name} · {branch.code} · Fast, simple checkout
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1.5 text-xs text-muted-foreground shadow-sm sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {productOptions.length} products ready
              </div>
              <Button
                type="button"
                variant={touchMode ? 'default' : 'outline'}
                className={`gap-2 ${actionSize} ${touchMode ? '' : 'border-border/70 bg-background/70'}`}
                aria-pressed={touchMode}
                onClick={() => toggleTouchMode(!touchMode)}
              >
                <Tablet className="h-4 w-4" aria-hidden="true" />
                {touchMode ? 'Touch mode on' : 'Touch mode'}
              </Button>
            </div>
          </div>
        </div>

        {productsQuery.isError && (
          <ErrorState
            title="Products could not be loaded"
            description={apiErrorMessage(productsQuery.error)}
            retry={() => void productsQuery.refetch()}
          />
        )}

        {!productsQuery.isLoading && productsQuery.data && productsQuery.data.length === 0 && (
          <EmptyState title="No products found" description="Create products before using the POS cart." />
        )}

        <Card className="overflow-hidden border-border/70 shadow-sm">
          <CardHeader className="border-b bg-muted/20 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Find a product</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">Search by name, ID, SKU or barcode - then click to add.</p>
              </div>
              <span className="hidden rounded-full bg-brand-green/10 px-2.5 py-1 text-[11px] font-semibold text-brand-green sm:inline-flex">Quick add</span>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <SearchBar
              products={productOptions}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onAdd={addProductToCart}
              inCartIds={inCartIds}
            />
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card className="overflow-hidden border-border/70 shadow-sm">
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b bg-muted/20">
              <div className="flex items-center gap-3">
                <CardTitle className="text-base">Cart</CardTitle>
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-green/10 px-2 text-xs font-semibold text-brand-green">{lines.length}</span>
              </div>
              {lines.length > 0 ? <p className="text-xs text-muted-foreground">{lines.length} item{lines.length === 1 ? '' : 's'} ready to checkout</p> : null}
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              {lines.map((line, index) => {
                const product = productOptions.find((item) => item.id === line.productId)
                const selectedUnit = product?.units.find((unit) => unit.id === line.unitId) ?? product?.units[0]
                const lineResult = cart.lines[index]
                return (
                  <div key={line.key} className="relative rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all hover:border-brand-green/30 hover:shadow-md">
                    <div className="flex items-start gap-4">
                      <ProductThumb product={product} className="h-16 w-16 shrink-0 rounded-xl ring-1 ring-border/60" />
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <span className="truncate text-base font-semibold text-foreground">{product?.name ?? 'No product selected'}</span>
                          {product ? <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">ID: {product.sku}</span> : null}
                        </div>
                        <div className="space-y-1.5">
                          <Label>Product</Label>
                          <ProductCombobox
                            products={productOptions}
                            value={line.productId}
                            onChange={(productId) => handleLineProductChange(line, productId)}
                            touchMode={touchMode}
                          />
                        </div>
                        {product ? (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {product.barcode ? <span>Barcode: {product.barcode}</span> : null}
                            {product.stockOnHand !== undefined ? (
                              <span className={Number(line.quantity) > Number(product.stockOnHand) ? 'font-semibold text-destructive' : ''}>
                                {Number(line.quantity) > Number(product.stockOnHand)
                                  ? `Only ${product.stockOnHand} in stock`
                                  : `In stock: ${product.stockOnHand}`}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-stretch gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className={`shrink-0 ${touchMode ? 'h-14 w-14' : 'h-11 w-11'}`}
                              aria-label="Decrease quantity"
                              onClick={() => updateLine(line.key, { quantity: String(Math.max(0, Number(line.quantity || 0) - 1)) })}
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Input
                              id={`qty-${line.key}`}
                              className={`min-w-0 flex-1 text-center ${controlSize}`}
                              type="number"
                              min={0}
                              step="any"
                              value={line.quantity}
                              onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className={`shrink-0 ${touchMode ? 'h-14 w-14' : 'h-11 w-11'}`}
                              aria-label="Increase quantity"
                              onClick={() => updateLine(line.key, { quantity: String(Number(line.quantity || 0) + 1) })}
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                          {product && product.units.length > 1 ? (
                            <select
                              id={`unit-${line.key}`}
                              value={line.unitId || (product.units[0]?.id ?? '')}
                              onChange={(event) => handleUnitChange(line, event.target.value)}
                              className={`${touchMode ? 'h-14' : 'h-11'} rounded-md border border-input bg-background px-2 text-sm`}
                            >
                              {product.units.map((unit) => (
                                <option key={unit.id} value={unit.id}>{unit.code}</option>
                              ))}
                            </select>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {selectedUnit ? pluralizeUnit(selectedUnit.name, line.quantity) : ''}
                        </p>
                        <div className="flex flex-wrap items-end gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor={`discount-${line.key}`}>Discount %</Label>
                            <Input
                              id={`discount-${line.key}`}
                              className={controlSize}
                              type="number"
                              min={0}
                              max={100}
                              value={line.discountPercent}
                              onChange={(event) => updateLine(line.key, { discountPercent: Number(event.target.value || 0) })}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor={`floor-${line.key}`}>Floor (min)</Label>
                            <Input
                              id={`floor-${line.key}`}
                              className={controlSize}
                              type="number"
                              min={0}
                              step="0.01"
                              value={line.floorInput}
                              onChange={(event) => {
                                const floorInput = event.target.value
                                updateLine(line.key, { floorInput, floorPriceMinor: Math.round(Number(floorInput || 0) * 100) })
                              }}
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={`text-muted-foreground hover:text-destructive ${touchMode ? 'h-14 w-14' : 'h-11 w-11'}`}
                            aria-label="Remove line"
                            onClick={() => removeLine(line.key)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    {lineResult && line.productId ? (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                        <span>Unit price <span className="font-semibold text-foreground/80">{formatMinor(lineResult.unitPriceMinor, currency)}</span></span>
                        <span className="text-sm font-bold text-brand-green">Line total {formatMinor(lineResult.totalMinor, currency)}</span>
                        {lineResult.approvalReasons.length > 0 && (
                          <p className="w-full text-destructive">{lineResult.approvalReasons.map(reasonLabel).join(' · ')}</p>
                        )}
                      </div>
                    ) : null}
                  </div>
                )
              })}
              {lines.length === 0 ? (
                <EmptyState title="Cart is empty" description="Search for a product and it will appear in the cart." />
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" className={actionSize} onClick={clearCart} disabled={lines.length === 0}>
                  Clear cart
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="h-fit overflow-hidden border-border/70 shadow-sm lg:sticky lg:top-24">
            <CardHeader className="border-b bg-brand-green text-white">
              <CardTitle className="text-base">Order summary</CardTitle>
              <p className="mt-1 text-xs text-white/75">Review totals and complete payment</p>
            </CardHeader>
            <CardContent className="space-y-3 pt-5 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatMinor(cart.subtotalMinor, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span>{formatMinor(cart.discountMinor, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Net</span>
                <span>{formatMinor(cart.netMinor, currency)}</span>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tax-rate">Tax rate %</Label>
                <Input id="tax-rate" className="min-h-11" type="number" min={0} value={taxRate} onChange={(event) => setTaxRate(event.target.value)} />
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{formatMinor(cart.taxMinor, currency)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-brand-green/10 px-4 py-3.5 text-base font-bold text-brand-green ring-1 ring-brand-green/15">
                <span>Total</span>
                <span className="text-xl font-bold tracking-tight">{formatMinor(cart.totalMinor, currency)}</span>
              </div>
              {cart.requiresApproval && (
                <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-destructive">
                  Approval required: {[...new Set(cart.lines.flatMap((line) => line.approvalReasons))].map(reasonLabel).join(', ')}
                </div>
              )}
              {canSell && (
                <div className="space-y-3 border-t pt-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={touchMode ? undefined : 'payment-method'}>Payment method</Label>
                      {canManageSettings && (
                        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={openPaymentMethods}>
                          Configure
                        </Button>
                      )}
                    </div>
                    {touchMode ? (
                      <div className="grid grid-cols-2 gap-2">
                        {paymentMethods.map((method) => (
                          <Button
                            key={method.value}
                            type="button"
                            variant={paymentMethod === method.value ? 'default' : 'outline'}
                            className="h-14 justify-start text-base"
                            aria-pressed={paymentMethod === method.value}
                            onClick={() => setPaymentMethod(method.value)}
                          >
                            {method.label}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <select
                        id="payment-method"
                        className={`flex w-full rounded-md border border-input bg-background px-3 py-2 ${touchMode ? 'h-14 text-base' : 'h-11 text-sm'}`}
                        value={paymentMethod}
                        onChange={(event) => setPaymentMethod(event.target.value)}
                      >
                        {paymentMethods.map((method) => (
                          <option key={method.value} value={method.value}>{method.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="payment-amount">Amount paid</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => setPaymentAmount((cart.totalMinor / 100).toFixed(2))}
                      >
                        Exact
                      </Button>
                    </div>
                    <Input
                      id="payment-amount"
                      className={controlSize}
                      type="number"
                      min={0}
                      step="0.01"
                      value={paymentAmountMajor}
                      onChange={(event) => setPaymentAmount(event.target.value)}
                    />
                    {changeMinor > 0 && (
                      <div className="flex justify-between text-sm font-medium text-green-700">
                        <span>Change due</span>
                        <span>{formatMinor(changeMinor, currency)}</span>
                      </div>
                    )}
                    {changeMinor < 0 && (
                      <div className="flex justify-between text-sm font-medium text-destructive">
                        <span>Balance</span>
                        <span>{formatMinor(-changeMinor, currency)}</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payment-currency">Currency</Label>
                    <Input
                      id="payment-currency"
                      className={controlSize}
                      maxLength={3}
                      value={currency}
                      onChange={(event) => setPaymentCurrency(event.target.value)}
                    />
                  </div>
                  {cart.requiresApproval && (
                    <div className="space-y-2">
                      <Label htmlFor="override-reason">Override reason (required)</Label>
                      <Input
                        id="override-reason"
                        className={controlSize}
                        maxLength={500}
                        value={overrideReason}
                        onChange={(event) => setOverrideReason(event.target.value)}
                      />
                    </div>
                  )}
                  {validationError && <p role="alert" className="text-sm text-destructive">{validationError}</p>}
                  {checkoutMutation.isError && (
                    <p role="alert" className="text-sm text-destructive">{apiErrorMessage(checkoutMutation.error)}</p>
                  )}
                  <Button
                    type="button"
                    className={`w-full bg-brand-green font-semibold text-white shadow-sm transition-all hover:bg-brand-green-deep hover:shadow-md ${actionSize}`}
                    disabled={checkoutMutation.isPending || cart.totalMinor < 1}
                    onClick={submitCheckout}
                  >
                    {checkoutMutation.isPending ? 'Completing sale...' : 'Complete sale'}
                  </Button>
                </div>
              )}
              {!canSell && (
                <p className="text-muted-foreground">Your role can preview pricing but cannot create sales.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog open={paymentMethodsOpen} onOpenChange={setPaymentMethodsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Payment methods</DialogTitle>
              <DialogDescription>
                These options appear in the POS. Each needs a short code (letters, numbers and underscores) and a label.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 space-y-3">
              {methodDrafts.map((method, index) => (
                <div key={index} className="flex items-end gap-2">
                  <div className="w-32 space-y-1">
                    <Label htmlFor={`method-value-${index}`}>Code</Label>
                    <Input
                      id={`method-value-${index}`}
                      value={method.value}
                      onChange={(event) => setMethodDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') } : item))}
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`method-label-${index}`}>Label</Label>
                    <Input
                      id={`method-label-${index}`}
                      value={method.label}
                      onChange={(event) => setMethodDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove method"
                    disabled={methodDrafts.length === 1}
                    onClick={() => setMethodDrafts((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setMethodDrafts((current) => [...current, { value: '', label: '' }])}>
                Add method
              </Button>
              {paymentMethodsMutation.isError && (
                <p role="alert" className="text-sm text-destructive">{apiErrorMessage(paymentMethodsMutation.error)}</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPaymentMethodsOpen(false)} disabled={paymentMethodsMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={() => paymentMethodsMutation.mutate()} disabled={paymentMethodsMutation.isPending}>
                {paymentMethodsMutation.isPending ? 'Saving...' : 'Save methods'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmOpen} onOpenChange={(open) => { if (!checkoutMutation.isPending) setConfirmOpen(open) }}>
          <DialogContent
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || checkoutMutation.isPending) return
              if ((event.target as HTMLElement).closest('[data-action="cancel"]')) return
              event.preventDefault()
              checkoutMutation.mutate()
            }}
          >
            <DialogHeader>
              <DialogTitle>Complete this sale?</DialogTitle>
              <DialogDescription>
                {lines.length} line{lines.length === 1 ? '' : 's'} · {formatMinor(cart.totalMinor, currency)} · {paymentMethodLabel}.
                Confirming records the sale and opens the receipt.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 space-y-1 rounded-lg bg-muted p-3 text-sm">
              <div className="flex justify-between"><span>Total</span><span className="font-semibold">{formatMinor(cart.totalMinor, currency)}</span></div>
              <div className="flex justify-between"><span>Amount paid</span><span>{formatMinor(amountMinor, currency)}</span></div>
              {changeMinor > 0 && <div className="flex justify-between"><span>Change due</span><span>{formatMinor(changeMinor, currency)}</span></div>}
              {changeMinor < 0 && <div className="flex justify-between text-destructive"><span>Balance</span><span>{formatMinor(-changeMinor, currency)}</span></div>}
            </div>
            {checkoutMutation.isError && (
              <p role="alert" className="mt-3 text-sm text-destructive">{apiErrorMessage(checkoutMutation.error)}</p>
            )}
            <DialogFooter>
              <Button variant="outline" data-action="cancel" onClick={() => setConfirmOpen(false)} disabled={checkoutMutation.isPending}>
                Cancel
              </Button>
              <Button autoFocus onClick={() => checkoutMutation.mutate()} disabled={checkoutMutation.isPending}>
                {checkoutMutation.isPending ? 'Completing sale...' : 'Confirm sale'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={Boolean(receiptSale)} onOpenChange={(open) => { if (!open) setReceiptSale(null) }}>
          <DialogContent className="receipt-print max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Receipt {receiptSale?.receipt?.receipt_number ?? receiptSale?.sale_number ?? ''}</DialogTitle>
              <DialogDescription>
                {branch.name} · {receiptSale?.created_at ? new Date(receiptSale.created_at).toLocaleString() : ''}
              </DialogDescription>
            </DialogHeader>
            {receiptSale ? (
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div>Sale: {receiptSale.sale_number}</div>
                  <div>Status: {receiptSale.status} / {receiptSale.payment_status}</div>
                  <div>Customer: {receiptSale.customer?.name ?? 'Walk-in'}</div>
                  <div>Currency: {receiptSale.currency_code}</div>
                  <div>Cashier: {receiptSale.actor?.name ?? 'Unknown'}</div>
                  <div>Device: {receiptSale.device ?? 'Not recorded'}</div>
                </div>
                <table className="w-full text-left">
                  <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="py-2 font-medium" scope="col">Item</th>
                      <th className="py-2 font-medium" scope="col">Qty</th>
                      <th className="py-2 text-right font-medium" scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receiptSale.items.map((item) => (
                      <tr key={item.id} className="border-b last:border-0">
                        <td className="py-2">
                          {item.product_name}
                          <div className="text-xs text-muted-foreground">{item.sku} · {item.unit_code}</div>
                        </td>
                        <td className="py-2">{item.quantity}</td>
                        <td className="py-2 text-right">{formatMinor(item.total_minor, receiptSale.currency_code)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatMinor(receiptSale.subtotal_minor, receiptSale.currency_code)}</span></div>
                  <div className="flex justify-between"><span>Discount</span><span>{formatMinor(receiptSale.discount_minor, receiptSale.currency_code)}</span></div>
                  <div className="flex justify-between"><span>Tax</span><span>{formatMinor(receiptSale.tax_minor, receiptSale.currency_code)}</span></div>
                  <div className="flex justify-between border-t pt-1 text-base font-semibold"><span>Total</span><span>{formatMinor(receiptSale.total_minor, receiptSale.currency_code)}</span></div>
                  <div className="flex justify-between"><span>Paid</span><span>{formatMinor(receiptSale.paid_minor, receiptSale.currency_code)}</span></div>
                </div>
                <div>
                  <h2 className="font-semibold">Payments</h2>
                  <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                    {receiptSale.payments.map((payment) => (
                      <li key={payment.id}>
                        {payment.method.replace(/_/g, ' ')}: {formatMinor(payment.amount_minor, payment.currency_code)}
                        {payment.reference ? ` (${payment.reference})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
            <DialogFooter className="print:hidden">
              <Button variant="outline" onClick={() => setReceiptSale(null)}>Close</Button>
              <Button className="gap-2" onClick={printAndCloseReceipt}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print receipt
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  )
}

export default PosPage
