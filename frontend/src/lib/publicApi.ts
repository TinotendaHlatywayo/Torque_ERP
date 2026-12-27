import { setCmsText } from './cmsText'
import axios from "axios"
import api from "@/lib/api"

export type PublicBranch = {
  name: string
  code: string
  timezone: string
  currency_code: string
}

export type PublicCategory = {
  name: string
  slug: string
}

export type PublicBranchOption = {
  id: string
  name: string
  code: string
  slug: string
  currency_code: string
  timezone: string
  is_storefront: boolean
}

export type PublicBranchesResponse = {
  branches: PublicBranchOption[]
  default_branch_id: string | null
}

export type ProductSummary = {
  id: string
  name: string
  slug: string
  category_name: string | null
  category_slug: string | null
  short_description: string
  price: string
  price_value: number | null
  currency_code: string
  image_url: string | null
  image_alt: string | null
  can_reserve: boolean
  specs: string[]
  low_stock: boolean
  low_stock_quantity: number | null
}

export type PublicProductFitment = {
  make: string
  model: string
  year_from: string | null
  year_to: string | null
  engine: string | null
}

export type PublicProduct = ProductSummary & {
  public_description: string
  fitments?: PublicProductFitment[]
  oem_refs?: { oem_number: string; brand: string | null }[]
}

export type PublicVehicle = {
  make: string
  model: string
  year_from: number | null
  year_to: number | null
  engine: string | null
}

export type PublicSiteImage = {
  url: string
  alt: string
}

export type PublicSiteContent = {
  text: Record<string, string>
  images: Record<string, PublicSiteImage | null>
}

export type PublicSiteResponse = {
  branch: PublicBranch
  categories: PublicCategory[]
  featured: ProductSummary[]
  reservation_minutes: number
  catalogue_ready: boolean
  content: PublicSiteContent
}

export type PublicProductsParams = {
  q?: string
  category?: string
  categories?: string
  page?: number
  per_page?: number
  sort?: 'name' | 'price_asc' | 'price_desc' | 'newest'
  in_stock?: boolean
  make?: string
  model?: string
  year?: number | string
  engine?: string
}

export type ProductStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export type ProductVariant = ProductSummary & {
  ref: string
  stock_status: ProductStockStatus
}

export type ProductFamily = ProductSummary & {
  family_key: string
  family_name: string
  variant_count: number
  from_price: string
  from_price_value: number | null
  highlight_slug: string | null
  variants: ProductVariant[]
}

export type PublicProductsResponse = {
  data: ProductFamily[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    option_total?: number
  }
  categories: PublicCategory[]
}

export type PublicProductResponse = {
  product: PublicProduct
  related: ProductSummary[]
  can_reserve: boolean
}

export type CmsSection = {
  type: string
  heading: string
  body: string
  image_url: string | null
  alt: string | null
}

export type PublicPageResponse = {
  page: {
    title: string
    slug: string
    sections: CmsSection[]
  }
}

export type ReservationStartResponse = {
  idempotency_key: string
  product: {
    slug: string
    name: string
    price: string
    price_value: number
    currency_code: string
    can_reserve: boolean
  }
}

export type CreateReservationPayload = {
  product_slug: string
  idempotency_key: string
  name: string
  email?: string
  phone?: string
  quantity: string
}

export type CreatedReservation = {
  number: string
  status: string
  amount: string
  currency_code: string
  expires_at: string | null
}

export type ReservationCreateResponse = {
  token: string
  status_url: string
  payment_url: string | null
  notice: string
  reservation: CreatedReservation
}

export type PublicReservation = {
  number: string
  product_name: string
  quantity: string
  amount: string
  currency_code: string
  status: string
  payment_status: string | null
  expires_at: string | null
  can_cancel: boolean
}

export type ReservationStatusResponse = {
  reservation: PublicReservation
}

export type ReservationCancelResponse = {
  reservation: PublicReservation
  notice: string
}

export type StorefrontUser = {
  id: number
  name: string
  username: string | null
  email: string
  is_active: boolean
}

export type StorefrontOrderItem = {
  name: string
  quantity: string
  total: string
}

export type StorefrontOrder = {
  id: string
  sale_number: string
  status: string
  payment_status: string
  currency_code: string
  subtotal: string
  total: string
  total_minor: number
  receipt_number: string | null
  fulfilment_type: 'collection' | 'delivery' | null
  delivery_address: string | null
  collection_branch?: string | null
  created_at: string | null
  items: StorefrontOrderItem[]
}

export type StorefrontReservation = {
  id: string
  number: string
  product_name: string
  quantity: string
  amount: string
  status: string
  expires_at: string | null
}

export type StorefrontAccount = {
  user: StorefrontUser | null
  orders: StorefrontOrder[]
  reservations: StorefrontReservation[]
}

export type StorefrontAccountResponse = StorefrontAccount & {
  message?: string
}

export type RegisterStorefrontPayload = {
  name: string
  username: string
  email: string
  password: string
  password_confirmation: string
  phone?: string
}

export type StorefrontCheckoutLine = {
  product_slug: string
  quantity: string
}

export type StorefrontCheckoutPayload = {
  lines: StorefrontCheckoutLine[]
  phone?: string
  fulfilment_type?: 'collection' | 'delivery'
  collection_branch_id?: string
  address?: string
  notes?: string
}

export type StorefrontCheckoutResponse = {
  message: string
  order: StorefrontOrder
}

export async function getPublicSite(): Promise<PublicSiteResponse> {
  const { data } = await api.get<PublicSiteResponse>("/api/public/site")
  setCmsText(data.content.text)
  return data
}

export async function getPublicBranches(): Promise<PublicBranchesResponse> {
  const { data } = await api.get<PublicBranchesResponse>('/api/public/branches')
  return data
}

export async function getPublicVehicleOptions(): Promise<{ vehicles: PublicVehicle[] }> {
  const { data } = await api.get<{ vehicles: PublicVehicle[] }>("/api/public/vehicle-options")
  return data
}

export async function getPublicProducts(params: PublicProductsParams = {}): Promise<PublicProductsResponse> {
  const { data } = await api.get<PublicProductsResponse>("/api/public/products", {
    params: {
      q: params.q || undefined,
      category: params.category || undefined,
      categories: params.categories || undefined,
      page: params.page || undefined,
      per_page: params.per_page || undefined,
      sort: params.sort || undefined,
      in_stock: params.in_stock ? 1 : undefined,
      make: params.make || undefined,
      model: params.model || undefined,
      year: params.year || undefined,
      engine: params.engine || undefined,
    },
  })
  return data
}

export async function getAllPublicProducts(params: Omit<PublicProductsParams, "page"> = {}): Promise<ProductSummary[]> {
  const products: ProductSummary[] = []
  let page = 1
  let lastPage = 1

  do {
    const response = await getPublicProducts({ ...params, page, per_page: 24 })
    products.push(...response.data.flatMap((family) => family.variants))
    lastPage = response.meta.last_page
    page += 1
  } while (page <= lastPage)

  return products
}

export async function getAllPublicProductFamilies(): Promise<ProductFamily[]> {
  const first = await getPublicProducts({ page: 1, per_page: 48, sort: "name" })
  const remaining = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.last_page - 1) }, (_, index) =>
      getPublicProducts({ page: index + 2, per_page: 48, sort: "name" }),
    ),
  )

  return [first, ...remaining].flatMap((response) => response.data)
}

export function normalisePublicImageUrl(url: string | null | undefined): string | null {
  const source = safePublicImageUrl(url)
  if (!source) return null
  try {
    const parsed = new URL(source)
    return parsed.pathname.startsWith("/images/") ? parsed.pathname : source
  } catch {
    return source
  }
}

export async function getPublicProduct(slug: string): Promise<PublicProductResponse> {
  const { data } = await api.get<PublicProductResponse>(`/api/public/products/${encodeURIComponent(slug)}`)
  return data
}

export async function getPublicPage(slug: string): Promise<PublicPageResponse> {
  const { data } = await api.get<PublicPageResponse>(`/api/public/pages/${encodeURIComponent(slug)}`)
  return data
}

export async function startReservation(productSlug: string): Promise<ReservationStartResponse> {
  const { data } = await api.post<ReservationStartResponse>("/api/public/reservations/start", {
    product_slug: productSlug,
  })
  return data
}

export async function createReservation(payload: CreateReservationPayload): Promise<ReservationCreateResponse> {
  const { data } = await api.post<ReservationCreateResponse>("/api/public/reservations", payload)
  return data
}

export async function getReservationStatus(token: string): Promise<ReservationStatusResponse> {
  const { data } = await api.get<ReservationStatusResponse>(`/api/public/reservations/${encodeURIComponent(token)}`)
  return data
}

export async function cancelReservation(token: string): Promise<ReservationCancelResponse> {
  const { data } = await api.post<ReservationCancelResponse>(`/api/public/reservations/${encodeURIComponent(token)}/cancel`)
  return data
}

async function ensureCsrfCookie(): Promise<void> {
  await api.get("/sanctum/csrf-cookie")
}

export async function registerStorefrontAccount(payload: RegisterStorefrontPayload): Promise<StorefrontAccountResponse> {
  await ensureCsrfCookie()
  const { data } = await api.post<StorefrontAccountResponse>("/api/public/register", payload)
  return data
}

export async function getStorefrontAccount(): Promise<StorefrontAccount> {
  const { data } = await api.get<StorefrontAccount>("/api/public/account")
  return data
}

export async function logoutStorefrontAccount(): Promise<void> {
  await ensureCsrfCookie()
  await api.post("/api/public/logout")
}

export async function placeStorefrontOrder(payload: StorefrontCheckoutPayload, idempotencyKey: string): Promise<StorefrontCheckoutResponse> {
  await ensureCsrfCookie()
  const { data } = await api.post<StorefrontCheckoutResponse>("/api/public/checkout", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  })
  return data
}

export function validationFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error) || error.response?.status !== 422) {
    return {}
  }

  const errors = error.response.data?.errors
  if (!errors || typeof errors !== "object") {
    return {}
  }

  const result: Record<string, string> = {}
  for (const [field, messages] of Object.entries(errors as Record<string, unknown>)) {
    const message = Array.isArray(messages) ? messages.find((item): item is string => typeof item === "string") : messages
    if (typeof message === "string") {
      result[field] = message
    }
  }
  return result
}

export function safePublicImageUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }
  if (url.startsWith("/") && !url.startsWith("//")) {
    return url
  }
  try {
    const parsed = new URL(url)
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null
  } catch {
    return null
  }
}
