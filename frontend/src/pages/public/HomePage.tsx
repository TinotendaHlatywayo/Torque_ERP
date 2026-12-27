import { cmsText } from '@/lib/cmsText'
import axios from "axios"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useGSAP } from "@gsap/react"
import {
  Fragment,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type MouseEvent,
  type SyntheticEvent,
} from "react"
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "react-router-dom"
import { Car, CreditCard, FileCheck2, Home, Ship, Sprout } from "lucide-react"

gsap.registerPlugin(useGSAP, ScrollTrigger)

const EmeraldHorizonBackground = lazy(() =>
  import("@designcodeio/threeui/components/EmeraldHorizonBackground").then((module) => ({ default: module.EmeraldHorizonBackground })),
)
import { CAR_BRANDS } from "@/components/public/homeLogos"
import { PublicShell } from "@/components/layout/PublicShell"
import GrainyCarousel from "@/components/originkit/ui/grainy-carousel"
import AlbumCupola from "@/components/originkit/ui/album-cupola"
import { openCartDrawer } from "@/lib/cartDrawer"
import { FaqChat } from "@/components/public/FaqChat"
import { useCart } from "@/hooks/useCart"
import { usePageMeta } from "@/hooks/usePageMeta"
import { useRotatingCatalogue } from "@/hooks/useRotatingCatalogue"
import { storefrontAccountQueryKey } from "@/hooks/useStorefrontAccount"
import { apiErrorMessage } from "@/lib/apiErrors"
import { insuranceProducts } from "@/lib/insurance"
import {
  getPublicProducts,
  getPublicProduct,
  getPublicSite,
  normalisePublicImageUrl,
  placeStorefrontOrder,
  safePublicImageUrl,
  type ProductSummary,
  type PublicSiteImage,
} from "@/lib/publicApi"
import { formatStorefrontMoney } from "@/lib/storefront"
import { nearSlide } from "@/lib/slideshow"
import "./public-home.css"

const SLIDE_KEYS = [
  "home_hero_media_id",
  "home_hero_slide_2_media_id",
  "home_hero_slide_3_media_id",
  "home_hero_slide_4_media_id",
  "home_hero_slide_5_media_id",
  "home_hero_slide_6_media_id",
  "home_hero_slide_7_media_id",
  "home_hero_slide_8_media_id",
  "home_hero_slide_9_media_id",
  "home_hero_slide_10_media_id",
]

const FALLBACK_SLIDE_ALTS = [
  "Motor spares ready for collection at your branch",
  "Brake pads supplied by Taziva Motor Spares",
  "Air filter supplied by Taziva Motor Spares",
  "Oil filter supplied by Taziva Motor Spares",
  "Spark plugs supplied by Taziva Motor Spares",
  "Shock absorbers supplied by Taziva Motor Spares",
  "Genuine replacement parts on the Taziva shelf",
  "Motor spares prepared for a customer collection",
  "A workshop counter stocked with service parts",
  "A branch team ready to help match the right part",
]

const FITS = [
  { name: "Toyota", slug: "toyota" },
  { name: "Nissan", slug: "nissan" },
  { name: "Mazda", slug: "mazda" },
  { name: "Honda", slug: "honda" },
  { name: "Isuzu", slug: "isuzu" },
  { name: "Ford", slug: "ford" },
  { name: "Volkswagen", slug: "volkswagen" },
  { name: "Hyundai", slug: "hyundai" },
  { name: "Mitsubishi", slug: "mitsubishi" },
]

const MARQUEE_FITS = Array.from({ length: 3 }, () => FITS).flat()

const DEFAULT_CATEGORIES = ["Brakes", "Filters", "Engine", "Suspension"]

const FALLBACK_SHOWCASE = [
  "/images/site/hero-slide-01.jpg",
  "/images/site/hero-slide-02.jpg",
  "/images/site/hero-slide-03.jpg",
  "/images/site/hero-slide-04.jpg",
  "/images/site/hero-slide-05.jpg",
  "/images/site/hero-slide-06.jpg",
  "/images/products/brake-pad-set.webp",
  "/images/products/spark-plugs-4-pack.webp",
  "/images/products/shock-absorber.webp",
  "/images/products/oil-filter.webp",
  "/images/products/air-filter.webp",
]





const DEFAULT_PART_FALLBACK = "/images/ai_images/brake-pad-set.jpg"
const DEFAULT_IMAGE_FALLBACK = "/images/site/shop-interior.jpg"

const PART_PHOTOS: Record<string, string> = {
  "brake disc": "/images/ai_images/brake-disc.jpg",
  alternator: "/images/ai_images/alternator.jpg",
  "spark plug": "/images/ai_images/spark-plug.jpg",
  "brake pad set": "/images/ai_images/brake-pad-set.jpg",
  "brake caliper": "/images/ai_images/brake-caliper.jpg",
  "brake fluid": "/images/ai_images/brake-fluid.jpg",
  coolant: "/images/ai_images/coolant.jpg",
  thermostat: "/images/ai_images/thermostat.jpg",
  "radiator fan": "/images/ai_images/radiator-fan.jpg",
  "water pump": "/images/ai_images/water-pump.jpg",
  "car battery": "/images/ai_images/car-battery.jpg",
  "battery terminal set": "/images/ai_images/battery-terminal-set.jpg",
  "starter motor": "/images/ai_images/starter-motor.jpg",
  "fuel pump": "/images/ai_images/fuel-pump.jpg",
  "stabiliser link": "/images/ai_images/stabiliser-link.jpg",
  "shock absorber": "/images/ai_images/shock-absorber.jpg",
  "ball joint": "/images/ai_images/ball-joint.jpg",
  "control arm bush": "/images/ai_images/control-arm-bush.jpg",
  "air filter": "/images/ai_images/air-filter.jpg",
  "fuel filter": "/images/ai_images/fuel-filter.jpg",
  turbocharger: "/images/ai_images/turbocharger.jpg",
  "engine oil": "/images/ai_images/engine-oil.jpg",
  "oil filter": "/images/ai_images/oil-filter.jpg",
}

const INSURANCE_ICONS: Record<string, typeof Car> = {
  "credit-insurance": CreditCard,
  "bonds-guarantees": FileCheck2,
  "motor-insurance": Car,
  "home-combined": Home,
  marine: Ship,
  farming: Sprout,
}

const CAR_SPOTS = [
  { name: "Lighting", short: "Lighting", x: 9, y: 57, categories: ["Lighting"] },
  { name: "Cooling", short: "Cooling", x: 11, y: 44, categories: ["Cooling"] },
  { name: "Engine", short: "Engine", x: 21, y: 48, categories: ["Engine"] },
  { name: "Electrical", short: "Electrical", x: 29, y: 37, categories: ["Electrical"] },
  { name: "Air Conditioning", short: "Aircon", x: 42, y: 44, categories: ["Air Conditioning"] },
  { name: "Body", short: "Body", x: 55, y: 59, categories: ["Body"] },
  { name: "Steering & Suspension", short: "Steering", x: 76, y: 56, categories: ["Steering", "Suspension"] },
  { name: "Brakes", short: "Brakes", x: 84, y: 75, categories: ["Brakes"] },
  { name: "Exhaust", short: "Exhaust", x: 60, y: 81, categories: ["Exhaust"] },
  { name: "Tyres & Wheels", short: "Tyres", x: 24, y: 89, categories: ["Tyres & Wheels", "Tyres", "Wheels"] },
  { name: "Service & Fluids", short: "Service", x: 31, y: 20, categories: ["Lubricants", "Fluids", "Filters", "Consumables", "Workshop & Service"] },
  { name: "Drivetrain", short: "Drivetrain", x: 50, y: 84, categories: ["Drivetrain"] },
]

const SYMPTOMS = [
  {
    label: "Squeals when braking",
    checks: [
      { part: "Brake Pad Set", note: "Check first" },
      { part: "Brake Disc", note: "Look for grooves" },
      { part: "Brake Caliper", note: "If it pulls to one side" },
      { part: "Brake Fluid", note: "If the pedal is soft" },
    ],
  },
  {
    label: "Overheating",
    checks: [
      { part: "Coolant", note: "Check level when cold" },
      { part: "Thermostat", note: "May be stuck shut" },
      { part: "Radiator Fan", note: "Should run when hot" },
      { part: "Water Pump", note: "Look for leaks" },
    ],
  },
  {
    label: "Won't start",
    checks: [
      { part: "Car Battery", note: "Check first" },
      { part: "Battery Terminal Set", note: "Look for corrosion" },
      { part: "Starter Motor", note: "If it only clicks" },
      { part: "Fuel Pump", note: "If it cranks but won't fire" },
    ],
  },
  {
    label: "Knocks over bumps",
    checks: [
      { part: "Stabiliser Link", note: "Common cause" },
      { part: "Shock Absorber", note: "If it keeps bouncing" },
      { part: "Ball Joint", note: "Check for play" },
      { part: "Control Arm Bush", note: "Look for cracks" },
    ],
  },
  {
    label: "Losing power",
    checks: [
      { part: "Air Filter", note: "Cheapest check" },
      { part: "Fuel Filter", note: "Can starve the engine" },
      { part: "Spark Plug", note: "Petrol engines" },
      { part: "Turbocharger", note: "Turbo engines" },
    ],
  },
  {
    label: "Due for a service",
    checks: [
      { part: "Engine Oil", note: "Match your grade" },
      { part: "Oil Filter", note: "Change with oil" },
      { part: "Air Filter", note: "Inspect or replace" },
      { part: "Spark Plug", note: "Petrol engines" },
    ],
  },
]

const SYMPTOM_ICONS: Record<string, ReactNode> = {
  "Squeals when braking": (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M4 5a11 11 0 000 14M20 5a11 11 0 010 14" />
    </>
  ),
  Overheating: <path d="M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0zM17 7h4M17 11h3" />,
  "Won't start": <path d="M3 8h18v11H3zM7 8V5h3v3M14 8V5h3v3M6 13h4M14 13h4M16 11v4" />,
  "Knocks over bumps": <path d="M2 17h5l3-6 4 6h8M8 6l2 2M14 4v3M19 7l-2 2" />,
  "Losing power": <path d="M4 18a9 9 0 1116 0M12 15l5-6" />,
  "Due for a service": <path d="M14 6a4 4 0 005 5l-9 9a2 2 0 01-4-4l9-9a4 4 0 00-1-1z" />,
}

const TILE_META = [
  { labelKey: "home_tile_most_asked_for", noteKey: "home_tile_most_asked_for_note", label: "MOST ASKED FOR", note: "Live price and branch stock" },
  { labelKey: "home_tile_quick_match", noteKey: "home_tile_quick_match_note", label: "QUICK MATCH", note: "Checked against branch stock" },
  { labelKey: "home_tile_service_range", noteKey: "home_tile_service_range_note", label: "SERVICE RANGE", note: "Service and workshop parts" },
  { labelKey: "home_tile_also_stocked", noteKey: "home_tile_also_stocked_note", label: "ALSO STOCKED", note: "Browse the full catalogue" },
]

type ToastState = {
  message: string
  action: boolean
}

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `home-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function siteImage(images: Record<string, PublicSiteImage | null>, key: string, index: number): string {
  return safePublicImageUrl(images[key]?.url) ?? `/images/site/hero-slide-${String(index + 1).padStart(2, "0")}.jpg`
}

function BrandBackdrop() {
  const hostRef = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && window.innerWidth >= 768) {
          setEnabled(true)
          observer.disconnect()
        }
      },
      { rootMargin: "200px" },
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={hostRef} className="band-bg" aria-hidden="true">
      {enabled && (
        <Suspense fallback={null}>
          <EmeraldHorizonBackground speed={0.45} waveScale={0.8} variation={0.6} glow={0.35} vignette={0.8} hue={38} />
        </Suspense>
      )}
    </div>
  )
}

function priceLabel(product: ProductSummary): string {
  return formatStorefrontMoney(product.price_value ?? 0, product.currency_code)
}

function productImage(product: ProductSummary): string {
  return normalisePublicImageUrl(product.image_url) ?? DEFAULT_PART_FALLBACK
}

function pairsFor(product: ProductSummary, products: ProductSummary[]): ProductSummary[] {
  const direct = products
    .filter((item) => item.slug !== product.slug && item.category_slug === product.category_slug)
    .slice(0, 2)
  if (direct.length > 0) {
    return direct
  }
  return products.filter((item) => item.slug !== product.slug).slice(0, 2)
}

function BrandMark({ fit }: { fit: { name: string; slug: string } }) {
  const path = CAR_BRANDS[fit.slug]
  return (
    <span className="mk" role="img" aria-label={fit.name}>
      {path ? (
        <>
          <svg className="bl" viewBox="0 0 24 24" aria-hidden="true">
            <path d={path} fill="currentColor" />
          </svg>
          <b>{fit.name}</b>
        </>
      ) : (
        <span className="bw">{fit.name}</span>
      )}
    </span>
  )
}

function SplitWords({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          {index > 0 && " "}
          <span className="w" style={{ "--i": index } as CSSProperties}>
            {word}
          </span>
        </Fragment>
      ))}
    </>
  )
}

function SearchGlyph() {
  return (
    <svg className="ti" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function CartGlyph() {
  return (
    <svg className="ti" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 4h2l2.2 11h11.1l2.2-8H6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="20" r="1.5" fill="currentColor" />
      <circle cx="18" cy="20" r="1.5" fill="currentColor" />
    </svg>
  )
}

export default function HomePage() {
  const cart = useCart()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const siteQuery = useQuery({ queryKey: ["public", "site"], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const productsQuery = useQuery({
    queryKey: ["public", "products", "home"],
    queryFn: () => getPublicProducts({ per_page: 24, sort: "newest" }),
    staleTime: 1000 * 60 * 5,
  })
  const { slides: catalogueSlides, globePhotos } = useRotatingCatalogue()

  const [query, setQuery] = useState("")
  const [activeBg, setActiveBg] = useState(0)
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(0)
  const [symptom, setSymptom] = useState(0)
  const [carSpot, setCarSpot] = useState("Brakes")
  const [cupolaExpanded, setCupolaExpanded] = useState(false)
  const cupolaDown = useRef<{ x: number; y: number; t: number } | null>(null)
  const [dialogProduct, setDialogProduct] = useState<ProductSummary | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState<ToastState>({ message: "", action: false })
  const [checkoutPending, setCheckoutPending] = useState(false)
  const [checkoutError, setCheckoutError] = useState("")
  const [saleNumber, setSaleNumber] = useState("")
  const [orderKey, setOrderKey] = useState(newIdempotencyKey)

  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const upRef = useRef<HTMLButtonElement>(null)
  const productDialogRef = useRef<HTMLDialogElement>(null)
  const cartDialogRef = useRef<HTMLDialogElement>(null)

  const site = siteQuery.data
  const products = useMemo(() => productsQuery.data?.data.flatMap((family) => family.variants) ?? [], [productsQuery.data])
  const images = useMemo(() => site?.content.images ?? {}, [site?.content.images])
  const partPhotoUrls = useMemo(
    () => Object.fromEntries(
      Object.entries(images)
        .filter(([key]) => key.startsWith("home_part_photo_") && key.endsWith("_media_id"))
        .map(([key, value]) => [key.slice("home_part_photo_".length, -"_media_id".length), value?.url]),
    ),
    [images],
  )
  const fallbackShowcaseUrls = useMemo(
    () => Array.from({ length: 11 }, (_, index) => {
      const slide = index + 1
      const key = slide <= 6 ? `home_hero_slide_${slide}_media_id` : `home_fallback_showcase_${slide}_media_id`
      return images[key]?.url ?? FALLBACK_SHOWCASE[index]
    }),
    [images],
  )
  const tilePhotos = [images.home_tile_1_media_id?.url, images.home_tile_2_media_id?.url, images.home_tile_3_media_id?.url, images.home_tile_4_media_id?.url].filter((url): url is string => Boolean(url))
  const partFallback = images.home_part_fallback_media_id?.url ?? DEFAULT_PART_FALLBACK
  const imageFallback = images.home_image_fallback_media_id?.url ?? DEFAULT_IMAGE_FALLBACK
  const text = (key: string, fallback: string): string => site?.content.text[key] || fallback
  const reservationMinutes = site?.reservation_minutes ?? 15
  const currency = site?.branch.currency_code ?? cart.lines[0]?.currencyCode ?? "USD"
  const logoUrl = safePublicImageUrl(images.logo_media_id?.url) ?? "/tms_logo_transparent.png"

  usePageMeta(
    text("home_meta_title", "Taziva Motor Spares | Genuine Motor Parts"),
    text("home_meta_description", "Find genuine motor spares, check fitment and reserve stock at your branch with Taziva Motor Spares."),
  )

  const heroImages = useMemo(
    () => SLIDE_KEYS.map((key, index) => ({ url: siteImage(images, key, index), alt: images[key]?.alt ?? FALLBACK_SLIDE_ALTS[index] })),
    [images],
  )

  const categoryNames = useMemo(() => {
    const names = site?.categories.map((item) => item.name) ?? []
    const fromProducts = products.map((item) => item.category_name).filter((name): name is string => Boolean(name))
    const merged = Array.from(new Set([...names, ...fromProducts]))
    return merged.length > 0 ? merged : DEFAULT_CATEGORIES
  }, [products, site?.categories])

  const tileNames = useMemo(
    () => Array.from(new Set([...categoryNames, ...DEFAULT_CATEGORIES])).slice(0, 4),
    [categoryNames],
  )
  const families = useMemo(() => productsQuery.data?.data ?? [], [productsQuery.data])
  const categorySlug = (name: string): string =>
    site?.categories.find((category) => category.name === name)?.slug ?? ""
  const carSpots = useMemo(
    () => CAR_SPOTS.filter((spot) =>
      spot.categories.some((name) => site?.categories.some((category) => category.name === name)),
    ),
    [site?.categories],
  )
  const activeSpot = carSpots.some((spot) => spot.name === carSpot) ? carSpot : (carSpots[0]?.name ?? "")
  const spotCategories = carSpots.find((spot) => spot.name === activeSpot)?.categories ?? []
  const spotSlugs = spotCategories.map(categorySlug).filter(Boolean)
  const spotQuery = useQuery({
    queryKey: ["public", "products", "spot", spotSlugs.join(",")],
    queryFn: () => getPublicProducts({ categories: spotSlugs.join(","), per_page: 6 }),
    enabled: spotSlugs.length > 0,
    staleTime: 1000 * 60 * 5,
  })

  const photoFor = (family: { family_name: string; image_url: string | null }, index = 0): string =>
    normalisePublicImageUrl(family.image_url) ||
    partPhotoUrls[family.family_name.toLowerCase().trim()] ||
    PART_PHOTOS[family.family_name.toLowerCase().trim()] ||
    catalogueSlides[index % Math.max(catalogueSlides.length, 1)]?.image ||
    partFallback

  const symptomChecks = SYMPTOMS[symptom]?.checks ?? []
  const symptomQueries = useQueries({
    queries: symptomChecks.map((check) => ({
      queryKey: ["public", "products", "symptom", check.part],
      queryFn: () => getPublicProducts({ q: check.part, per_page: 4 }),
      staleTime: 1000 * 60 * 5,
    })),
  })
  const symptomMatches = symptomChecks.slice(0, 4).map((check, index) => {
    const result = symptomQueries[index]
    const list = result?.data?.data ?? []
    const part = check.part.toLowerCase()
    const family =
      list.find((item) => item.family_name.toLowerCase() === part) ??
      list.find((item) => item.family_name.toLowerCase().includes(part) && item.from_price_value !== null) ??
      list.find((item) => item.family_name.toLowerCase().includes(part)) ??
      null
    return { ...check, family, pending: result?.isPending ?? false }
  })

  const prefetchSymptom = (index: number) => {
    for (const check of SYMPTOMS[index]?.checks ?? []) {
      void queryClient.prefetchQuery({
        queryKey: ["public", "products", "symptom", check.part],
        queryFn: () => getPublicProducts({ q: check.part, per_page: 4 }),
        staleTime: 1000 * 60 * 5,
      })
    }
  }
  const showcaseImages = useMemo(() => {
    const images: string[] = []
    const push = (source: string | null) => {
      if (!source || images.includes(source)) return
      images.push(source)
    }
    for (const family of families) {
      const source = family.image_url
      if (!source) continue
      try {
        const parsed = new URL(source)
        push(parsed.pathname.startsWith("/images/") ? parsed.pathname : source)
      } catch {
        push(source)
      }
    }
    if (images.length < 4) {
      for (const fallback of fallbackShowcaseUrls) {
        if (images.length >= 8) break
        push(fallback)
      }
    }
    return images
  }, [families, fallbackShowcaseUrls])

  const tileSource = (name: string, index: number): string => {
    const product = products.find((item) => item.category_name === name && item.image_url)
    if (product) return productImage(product)
    return tilePhotos[index % Math.max(tilePhotos.length, 1)]
  }

  const suggestions = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle.length < 2) {
      return []
    }
    return products
      .filter((product) =>
        [product.name, product.category_name ?? "", product.short_description, ...product.specs]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      )
      .slice(0, 6)
  }, [products, query])

  const detailQuery = useQuery({
    queryKey: ["public", "product", dialogProduct?.slug ?? ""],
    queryFn: () => getPublicProduct(dialogProduct?.slug ?? ""),
    enabled: Boolean(dialogProduct),
    staleTime: 1000 * 60 * 5,
  })
  const detail = detailQuery.data?.product
  const related = dialogProduct ? pairsFor(dialogProduct, detailQuery.data?.related ?? products) : []

  const cartSuggestions = useMemo(() => {
    const slugs = new Set<string>()
    for (const line of cart.lines) {
      const product = products.find((item) => item.slug === line.productSlug)
      if (product) {
        for (const pair of pairsFor(product, products)) {
          slugs.add(pair.slug)
        }
      }
    }
    return Array.from(slugs)
      .map((slug) => products.find((item) => item.slug === slug))
      .filter((product): product is NonNullable<typeof product> => Boolean(product))
      .filter((product) => !cart.lines.some((line) => line.productSlug === product.slug))
      .slice(0, 2)
  }, [cart.lines, products])

  const showToast = useCallback((message: string, action = false) => {
    setToast({ message, action })
  }, [])

  const flyCart = useCallback((sourceElement?: HTMLElement | null) => {
    const source = sourceElement ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    const target = document.querySelector<HTMLElement>(".homepage .cart") ?? document.querySelector<HTMLElement>(`header a[href="/cart"]`)
    const host = document.querySelector<HTMLElement>(".homepage")
    if (!source || !target || !host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return
    }
    const from = source.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const icon = document.createElement("span")
    icon.className = "fly-cart"
    icon.setAttribute("aria-hidden", "true")
    const existing = source.querySelector("svg")
    if (existing) {
      icon.appendChild(existing.cloneNode(true))
    } else {
      icon.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L20 8H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>'
    }
    icon.style.left = `${from.left + from.width / 2}px`
    icon.style.top = `${from.top + from.height / 2}px`
    host.appendChild(icon)
    const dx = to.left + to.width / 2 - from.left - from.width / 2
    const dy = to.top + to.height / 2 - from.top - from.height / 2
    const animation = icon.animate(
      [
        { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.25}px)) scale(1.08)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.72)`, opacity: .9 },
      ],
      { duration: 850, easing: "cubic-bezier(.22,1,.36,1)" },
    )
    animation.onfinish = () => {
      icon.remove()
      target.animate([{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 300 })
    }
  }, [])

  const addToCart = useCallback(
    (product: ProductSummary, button?: HTMLElement | null) => {
      if (!product.can_reserve) {
        return
      }
      const existing = cart.lines.find((line) => line.productSlug === product.slug)
      if (existing && product.low_stock && product.low_stock_quantity && existing.quantity >= product.low_stock_quantity) {
        showToast(`Only ${product.low_stock_quantity} left at your branch.`)
        return
      }

      cart.addItem({
        productSlug: product.slug,
        name: product.name,
        sku: product.specs.find((spec) => spec.startsWith("Ref "))?.slice(4) ?? product.slug,
        priceValue: product.price_value ?? 0,
        currencyCode: product.currency_code,
        imageUrl: productImage(product),
        quantity: 1,
        maxStock: product.low_stock ? product.low_stock_quantity : null,
      })

      const inUtility = Boolean(button?.closest(".pairs") || button?.closest(".sug"))
      const finishAdd = () => {
        if (button) {
          flyCart(button.querySelector<HTMLElement>(".ti") ?? button)
        } else {
          flyCart()
        }
        if (inUtility) {
          showToast(`${product.name} added.`, true)
          return
        }
        showToast(`${product.name} added to your cart.`, true)
      }

      if (button && !inUtility) {
        const icon = button.querySelector<HTMLElement>(".ti")
        if (icon && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const area = button.getBoundingClientRect()
          const inside = icon.getBoundingClientRect()
          button.classList.add("slide")
          const animation = icon.animate(
            [{ transform: "none" }, { transform: `translateX(${Math.max(12, area.right - inside.right - 18)}px)` }],
            { duration: 420, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" },
          )
          animation.onfinish = finishAdd
          return
        }
      }
      finishAdd()
    },
    [cart, flyCart, showToast],
  )

  const goToShop = useCallback(() => {
    const term = query.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop")
  }, [navigate, query])

  const pickProduct = useCallback(
    (product: ProductSummary) => {
      setQuery("")
      setSuggestionsOpen(false)
      navigate(`/shop/${product.slug}`)
    },
    [navigate],
  )

  const openCart = useCallback(() => {
    openCartDrawer()
  }, [])

  const reserveCart = useCallback(async () => {
    if (cart.lines.length === 0 || checkoutPending) {
      return
    }
    setCheckoutPending(true)
    setCheckoutError("")
    try {
      const response = await placeStorefrontOrder(
        {
          lines: cart.lines.map((line) => ({ product_slug: line.productSlug, quantity: String(line.quantity) })),
        },
        orderKey,
      )
      setSaleNumber(response.order.sale_number)
      setOrderKey(newIdempotencyKey())
      cart.clearCart()
      await queryClient.invalidateQueries({ queryKey: storefrontAccountQueryKey })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`
        return
      }
      setCheckoutError(apiErrorMessage(error, "We could not place that order. Please try again."))
      setOrderKey(newIdempotencyKey())
    } finally {
      setCheckoutPending(false)
    }
  }, [cart, checkoutPending, orderKey, queryClient])

  const onImageError = (event: SyntheticEvent<HTMLImageElement>): void => {
    const image = event.currentTarget
    if (image.dataset.fallback === "1") {
      return
    }
    image.dataset.fallback = "1"
    image.src = imageFallback
    image.classList.add("ld")
  }

  const onImageLoad = (event: SyntheticEvent<HTMLImageElement>): void => {
    event.currentTarget.classList.add("ld")
  }

  const onPointerGlow = (event: MouseEvent<HTMLElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--x", `${((event.clientX - rect.left) / rect.width) * 100}%`)
    event.currentTarget.style.setProperty("--y", `${((event.clientY - rect.top) / rect.height) * 100}%`)
    event.currentTarget.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`)
    event.currentTarget.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`)
  }

  useEffect(() => {
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement("link")
      link.rel = "icon"
      document.head.appendChild(link)
    }
    link.href = logoUrl
  }, [logoUrl])

  useEffect(() => {
    if (heroImages.length < 2) {
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return
    }
    const timer = window.setInterval(() => setActiveBg((current) => current + 1), 6000)
    return () => window.clearInterval(timer)
  }, [heroImages.length])

  useEffect(() => {
    if (!toast.message) {
      return
    }
    const timer = window.setTimeout(() => setToast({ message: "", action: false }), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const node = productDialogRef.current
    if (!node) {
      return
    }
    if (dialogProduct && !node.open) {
      node.showModal()
    }
    if (!dialogProduct && node.open) {
      node.close()
    }
  }, [dialogProduct])

  useEffect(() => {
    const node = cartDialogRef.current
    if (!node) {
      return
    }
    if (cartOpen && !node.open) {
      node.showModal()
    }
    if (!cartOpen && node.open) {
      node.close()
    }
  }, [cartOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null
      const tag = active?.tagName ?? ""
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        event.preventDefault()
        window.scrollTo({ top: 0, behavior: "smooth" })
        searchRef.current?.focus()
      }
      if (event.key === "Escape") {
        setSuggestionsOpen(false)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    const onScroll = () => {
      upRef.current?.classList.toggle("show", window.scrollY > 700)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-up", {
          y: 22,
          opacity: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        })

        gsap.utils.toArray<HTMLElement>(".rvl").forEach((section) => {
          const words = section.querySelectorAll<HTMLElement>(".w")
          gsap.from(words.length > 0 ? words : section, {
            y: words.length > 0 ? 14 : 22,
            opacity: 0.6,
            duration: 0.45,
            stagger: words.length > 0 ? 0.025 : 0,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: section, start: "top 95%", once: true },
          })
        })

        if (products.length > 0) {
          gsap.from(".card", {
            y: 22,
            opacity: 0,
            duration: 0.55,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: "#grid", start: "top 85%", once: true },
          })
        }

        if (stepsRef.current && fillRef.current) {
          gsap.fromTo(
            fillRef.current,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: { trigger: stepsRef.current, start: "top 70%", end: "bottom 75%", scrub: 0.6 },
            },
          )
        }
      })
      return () => mm.revert()
    },
    { scope: rootRef, dependencies: [products], revertOnUpdate: true },
  )

  useEffect(() => {
    const backdrop = rootRef.current?.querySelector(".cupola-backdrop")
    if (!backdrop) return
    gsap.to(backdrop, {
      opacity: cupolaExpanded ? 1 : 0,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.6,
      ease: "power2.out",
      overwrite: true,
    })
  }, [cupolaExpanded])

  const detailProduct = detail?.slug === dialogProduct?.slug ? detail : undefined

  return (
    <PublicShell>
      <div className="homepage" ref={rootRef}>
        <div id="main">
        <section className="top-area" id="top" aria-labelledby="home-title">
          <div className="bgshow" id="bgshow" aria-hidden="true">
            {heroImages.map((slide, index) => (
              <img
                key={index}
                src={nearSlide(index, activeBg, heroImages.length) ? slide.url : undefined}
                alt=""
                width="1600"
                height="900"
                decoding="async"
                className={index === activeBg % heroImages.length ? "on" : ""}
                onError={onImageError}
              />
            ))}
            <div className="bgov" />
          </div>

          <div className="wrap hero">
            <div>
              <h1 id="home-title" className="rvl hero-up">
                <SplitWords text={cmsText("home_heading", "The right part.")} />
                <br />
                <span><SplitWords text={cmsText("home_heading_accent", "The right price.")} /></span>
              </h1>
              <p className="lede hero-up">
                {cmsText("home_intro", "Search motor spares, check fitment and reserve stock for collection at your branch in minutes.")}
              </p>

              <div className="finder hero-up" role="search">
                <div className="finder-bar">
                  <SearchGlyph />
                  <input
                    id="q"
                    ref={searchRef}
                    type="search"
                    value={query}
                    placeholder="Search brakes, filters, spark plugs..."
                    aria-label="Search motor spares"
                    autoComplete="off"
                    aria-controls="results"
                    aria-expanded={suggestionsOpen && suggestions.length > 0}
                    aria-autocomplete="list"
                    onChange={(event) => {
                      setQuery(event.target.value)
                      setSuggestionsOpen(true)
                      setActiveSuggestion(0)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        if (suggestions[activeSuggestion]) {
                          pickProduct(suggestions[activeSuggestion])
                        } else {
                          goToShop()
                        }
                      }
                      if (event.key === "ArrowDown") {
                        event.preventDefault()
                        setActiveSuggestion((current) => Math.min(current + 1, suggestions.length - 1))
                      }
                      if (event.key === "ArrowUp") {
                        event.preventDefault()
                        setActiveSuggestion((current) => Math.max(0, current - 1))
                      }
                    }}
                  />
                  <button id="go" type="button" className="btn cta" onClick={goToShop}>
                    <span className="tx">{cmsText("home_find_part", "FIND PART")}</span>
                  </button>
                </div>
                {suggestionsOpen && suggestions.length > 0 && (
                  <div className="results" id="results">
                    {suggestions.map((product, index) => (
                      <button
                        type="button"
                        key={product.slug}
                        className={index === activeSuggestion ? "on" : ""}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pickProduct(product)}
                      >
                        <span>{product.name}</span>
                        <small>{product.category_name ?? "Motor spare"} · {priceLabel(product)}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="hero-cta hero-up">
                <Link className="btn cta" to="/products">{cmsText("home_shop_now", "SHOP NOW")}</Link>
                <Link className="btn ol hero-secondary" to="/insurance">{cmsText("home_explore_insurance", "EXPLORE INSURANCE")}</Link>
                <Link className="btn ol hero-secondary" to="/login?redirect=/account">{cmsText("home_log_in", "LOG IN")}</Link>
              </div>
              <div className="hstats hero-up">
                <div><b>500+</b> {cmsText('home_stats_car_parts', 'car parts & accessories')}</div>
                <div><b>10+</b> {cmsText('home_stats_insurance_lines', 'insurance lines')}</div>
                <div><b>CredSure</b> insurance agent</div>
              </div>
            </div>

            <div
              className="cupola-stage"
              onPointerDown={(event) => {
                cupolaDown.current = { x: event.clientX, y: event.clientY, t: performance.now() }
              }}
              onPointerUp={(event) => {
                const down = cupolaDown.current
                cupolaDown.current = null
                if (!down) return
                if (Math.hypot(event.clientX - down.x, event.clientY - down.y) < 6 && performance.now() - down.t < 500) {
                  setCupolaExpanded((current) => !current)
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setCupolaExpanded(false)
              }}
            >
              <div className="cupola-backdrop" aria-hidden="true" />
              <AlbumCupola
                images={globePhotos}
                cards={10}
                cardHeight={130}
                scale={118}
                background="rgba(6, 38, 26, 0)"
                motion={{ speed: 3, dwell: 2.4 }}
              />
            </div>
          </div>
        </section>

        <div className="mq" aria-label="Vehicle makes we supply">
          <div className="trk">
            {[false, true].map((hidden) => (
              <div className="grp" key={String(hidden)} aria-hidden={hidden || undefined}>
                {MARQUEE_FITS.map((fit, index) => <BrandMark fit={fit} key={`${fit.slug}-${index}-${String(hidden)}`} />)}
              </div>
            ))}
          </div>
        </div>
        <div className="chev" aria-hidden="true" />

        <section className="s wrap rvl" id="categories" aria-labelledby="categories-title">
          <div className="sh">
            <h2 id="categories-title"><SplitWords text={cmsText("home_categories_heading", "Start with what you drive.")} /></h2>
            <p>{cmsText("home_categories_intro", "Shops, fleets and drivers rely on a quick match and a part they can trust. Pick a category and narrow it down.")}</p>
          </div>
          <div className="bento" id="bento">
            {tileNames.map((name, index) => {
              const meta = TILE_META[index] ?? TILE_META[TILE_META.length - 1]
              return (
                <button
                  type="button"
                  className={`tile img ${index === 0 ? "t1" : index === 1 ? "t2" : index === 2 ? "t3" : "t4"}`}
                  key={name}
                  onMouseMove={onPointerGlow}
                  onClick={() => {
                    const slug = site?.categories.find((item) => item.name === name)?.slug
                    navigate(slug ? `/shop/category/${slug}` : "/shop")
                  }}
                  style={{ backgroundImage: `linear-gradient(0deg, rgba(7,31,32,.78), rgba(7,31,32,.08) 62%), url("${tileSource(name, index)}")`, backgroundSize: "cover", backgroundPosition: "center" }}
                >
                  <span className="ct">{cmsText(meta.labelKey, meta.label)}</span>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                    <path d={index % 2 === 0 ? "m8 12 3 3 5-6" : "M12 7v10M7 12h10"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  <h3>{name}</h3>
                  <small>{cmsText(meta.noteKey, meta.note)}</small>
                </button>
              )
            })}
          </div>
        </section>

        <section className="s wrap rvl doc" id="symptoms" aria-labelledby="symptoms-title">
          <div className="sh" style={{ display: 'block' }}>
            <div>
              <span className="kicker">{cmsText("home_diagnose", "DIAGNOSE")}</span>
              <h2 id="symptoms-title"><SplitWords text={cmsText("home_symptom_heading", "What's your car doing?")} /></h2>
            </div>
            <p className="mt-3">{cmsText("home_symptom_intro", "Pick the symptom to see parts worth checking. A mechanic should confirm the fault before you buy.")}</p>
          </div>
          <div className="console">
            <div className="sym" role="group" aria-label="Symptoms">
              {SYMPTOMS.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={index === symptom}
                  onClick={() => setSymptom(index)}
                  onMouseEnter={() => prefetchSymptom(index)}
                  onFocus={() => prefetchSymptom(index)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">{SYMPTOM_ICONS[item.label]}</svg>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <div className="out" aria-live="polite">
              <h3>{SYMPTOMS[symptom]?.label}</h3>
              <p className="tip">{cmsText("home_symptom_order_note", "Parts worth checking, in order. Ask a mechanic to confirm the fault before you buy.")}</p>
              <ol className="fix">
                {symptomMatches.map((check, index) => (
                  <li key={check.part}>
                    <Link to={check.family ? `/shop/${check.family.slug}` : `/shop?q=${encodeURIComponent(check.part)}`}>
                      <span className="no" aria-hidden="true">{index + 1}</span>
                      <span className="ph">
                        <img
                          src={photoFor(check.family ?? { family_name: check.part, image_url: null }, index)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="nm">
                        <strong>{check.family?.family_name ?? check.part}</strong>
                        <small>{check.note}</small>
                      </span>
                      <span className="pr">
                        {check.pending || !check.family ? (
                          <small>{cmsText("home_loading", "Loading...")}</small>
                        ) : (
                          <><small>{cmsText("home_from", "from")}</small> {formatStorefrontMoney(check.family.from_price_value ?? 0, check.family.currency_code)}</>
                        )}
                      </span>
                      <span className="act">{cmsText("home_view_part", "View part")}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <div className="help">
                <span>{cmsText("home_symptom_help", "Not sure which part fits your car?")}</span>
                <Link to="/contact">{cmsText("home_ask_team", "Ask our team →")}</Link>
              </div>
            </div>
          </div>
        </section>


        <section className="s wrap rvl xray" id="problem" aria-labelledby="problem-title">
          <div className="sh">
            <div>
              <span className="kicker">{cmsText("home_find_by_area", "FIND BY AREA")}</span>
              <h2 id="problem-title"><SplitWords text={cmsText("home_problem_heading", "Where is the problem?")} /></h2>
            </div>
            <p>{cmsText("home_problem_intro", "Tap a spot on the car to see the parts we list for it.")}</p>
          </div>
          <div className="xray-stage">
            <div className="rig">
              <svg viewBox="0 0 800 360" aria-hidden="true">
                <path d="M60 270V205q5-30 60-40l105-15 85-75q15-12 40-12h150q30 0 55 22l80 70 80 20q35 10 35 45v50h-70M610 270H260M130 270H60" />
                <path d="M250 150l75-65h90v65zM440 85h60q20 0 35 14l60 51H440z" />
                <circle cx="195" cy="270" r="62" />
                <circle cx="195" cy="270" r="28" />
                <circle cx="675" cy="270" r="62" />
                <circle cx="675" cy="270" r="28" />
                <path d="M20 338h760" strokeDasharray="4 16" />
              </svg>
              {carSpots.map((spot) => (
                <button
                  key={spot.name}
                  type="button"
                  className="hot"
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-pressed={activeSpot === spot.name}
                  onClick={() => setCarSpot(spot.name)}
                >
                  {spot.short}
                </button>
              ))}
            </div>
            <div className="panel" aria-live="polite">
              <h3>{activeSpot || cmsText("home_pick_a_spot", "Pick a spot")}</h3>
              {spotQuery.isPending && spotSlugs.length > 0 ? <p className="text-sm text-brand-muted">{cmsText("home_loading_parts", "Loading parts...")}</p> : null}
              <ul>
                {(spotQuery.data?.data ?? []).slice(0, 5).map((family) => (
                  <li key={family.family_key}>
                    <Link to={`/shop/${family.slug}`}>{family.family_name}</Link>
                    <strong>
                      {family.from_price_value !== null
                        ? `from ${formatStorefrontMoney(family.from_price_value, family.currency_code)}`
                        : cmsText("home_quote", "Quote")}
                    </strong>
                  </li>
                ))}
              </ul>
              {spotSlugs.length > 0 ? (
                <Link className="btn cta" to={`/shop?categories=${spotSlugs.join(",")}`}>
                  {cmsText('home_see_all_parts', 'See all {n} parts').replace('{n}', String(spotQuery.data?.meta.total ?? 0))} {activeSpot.toLowerCase()} parts
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        {products.length > 0 && (
          <section className="s wrap rvl" id="shelf" aria-labelledby="shelf-title">
            <div className="sh">
              <div>
                <h2 id="shelf-title"><SplitWords text={cmsText("home_shelf_heading", "A look at what we stock.")} /></h2>
              </div>
              <div className="shelf-controls">
                <Link className="btn cta shop-now" to="/shop">{cmsText("home_shop_now", "SHOP NOW")}</Link>
              </div>
            </div>
            <div className="shelf-grainy overflow-hidden rounded-[22px] bg-brand-ink">
              <GrainyCarousel
                images={showcaseImages}
                background="transparent"
                cardWidth={300}
                cardHeight={210}
                gap={18}
                rounded={10}
                speed={35}
                scroll={{ mode: 'smooth', damping: 60 }}
                grain={{ amount: 6, scale: 220, speed: 30 }}
                style={{ minWidth: 0, minHeight: 0, height: 280 }}
              />
            </div>
          </section>
        )}

        <section className="wrap rvl" id="shop" aria-labelledby="shop-title">
          <div className="shoptease">
            <div className="shoptease-copy">
              <span className="kicker">{cmsText("home_full_catalogue", "THE FULL CATALOGUE")}</span>
              <h2 id="shop-title"><SplitWords text={cmsText("home_shop_heading", "Browse the whole shop.")} /></h2>
              <p>{cmsText("home_shop_intro", "Every part we list, in one place. Narrow it down by category, check fitment, choose collection or delivery, and keep your cart as you move around the site.")}</p>
              <div className="tease-actions">
                <Link className="btn cta" to="/shop">{cmsText("home_open_the_shop", "OPEN THE SHOP →")}</Link>
                <Link className="btn ol" to="/shop?in_stock=1">{cmsText("home_in_stock_only", "IN-STOCK ONLY")}</Link>
              </div>
              <ul className="shoptease-points">
                <li>{cmsText("home_shop_search", "Search by part name, reference or vehicle")}</li>
                <li>{cmsText("home_shop_reserve", "Reserve stock before you travel")}</li>
                <li>{cmsText("home_shop_quote", "Ask the branch for a quote")}</li>
              </ul>
            </div>
            {site?.categories && site.categories.length > 0 && (
              <div className="shoptease-cats">
                <p className="shoptease-cats-label">{cmsText("home_browse_heading", "Shop by category")}</p>
                <ul className="tease-list" aria-label="Shop categories">
                  {site.categories.slice(0, 8).map((item) => (
                    <li key={item.slug}>
                      <Link to={`/shop/category/${item.slug}`}>
                        <span>{item.name}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link className="shoptease-all" to="/shop">{cmsText("home_shop_see_all_categories", "See all categories →")}</Link>
              </div>
            )}
          </div>
        </section>

        <section className="wrap rvl" id="insurance" aria-labelledby="insurance-title">
          <div className="insure">
            <div>
              <h2 id="insurance-title"><SplitWords text={cmsText("home_insurance_heading", "Cover for your vehicle and business.")} /></h2>
              <p>{cmsText("home_insurance_intro", "Taziva Motor Spares is an insurance agent for CredSure. Ask the branch about cover for your vehicle, home, business, farm, cargo or health.")}</p>
              <div className="tease-actions">
                <Link className="btn cta" to="/insurance">{cmsText("home_explore_insurance", "EXPLORE INSURANCE")}</Link>
                <Link className="btn ol" to="/contact">{cmsText("home_insurance_talk_to_branch", "TALK TO THE BRANCH")}</Link>
              </div>
            </div>
            <div className="insure-cards" aria-label="Insurance lines">
              {insuranceProducts.slice(0, 6).map((item) => {
                const Icon = INSURANCE_ICONS[item.slug] ?? Car
                return (
                  <Link key={item.slug} to={`/insurance/${item.slug}`} className="insure-card">
                    <Icon aria-hidden="true" />
                    <h3>{item.name}</h3>
                    <p>{item.tagline}</p>
                    <span>{cmsText("home_insurance_ask_about", "Ask about this cover →")}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        <section className="proc" id="steps" aria-labelledby="steps-title">
          <div className="wrap">
            <h2 id="steps-title" className="rvl"><SplitWords text={cmsText("home_steps_heading", "From search to collection.")} /></h2>
            <div className="steps" ref={stepsRef}>
              <div className="rail" aria-hidden="true"><div className="fill" ref={fillRef} /></div>
              <article className="step rvl">
                <h3>{cmsText("home_step_search", "01 / Search")}</h3>
                <p>{cmsText("home_step_search_note", "Type a part name, reference or the symptoms you are chasing. We match against real catalogue entries.")}</p>
              </article>
              <article className="step rvl">
                <h3>{cmsText("home_step_check_fit", "02 / Check the fit")}</h3>
                <p>{cmsText("home_step_check_fit_note", "Open a part to see specifications, references and the vehicles it is commonly fitted to.")}</p>
              </article>
              <article className="step rvl">
                <h3>{cmsText("home_step_add_to_cart", "03 / Add to cart")}</h3>
                <p>{cmsText("home_step_add_to_cart_note", "Build your list with live prices. Low-stock items are flagged before you commit.")}</p>
              </article>
              <article className="step rvl">
                <h3>{cmsText("home_step_collect_at_branch", "04 / Collect at your branch")}</h3>
                <p>{cmsText("home_step_collect_at_branch_note", "Reserve your list and receive a real order reference. Your branch confirms the stock and holds it for you.")}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="s wrap qa" id="faq" aria-labelledby="faq-title">
          <FaqChat />
        </section>

        <section className="wrap rvl" id="contact" aria-labelledby="contact-title">
          <div className="band">
            <BrandBackdrop />
            <div>
              <h2 id="contact-title"><SplitWords text={cmsText("home_contact_heading", "Need a hand finding the right part?")} /></h2>
              <p>{cmsText("home_contact_intro", "Search by name, or browse the full catalogue.")}</p>
            </div>
            <div className="band-actions">
              <button
                type="button"
                className="btn cta"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" })
                  window.setTimeout(() => searchRef.current?.focus(), 320)
                }}
              >
                {cmsText("home_contact_search", "SEARCH PARTS")}
              </button>
              <Link className="btn ol" to="/shop">{cmsText("home_browse_all_parts", "BROWSE ALL PARTS")}</Link>
            </div>
          </div>
        </section>
        </div>

      <dialog
        id="dlg"
        aria-labelledby="dt"
        ref={productDialogRef}
        onClose={() => setDialogProduct(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close()
          }
        }}
      >
        <button type="button" className="x" aria-label="Close product details" onClick={() => setDialogProduct(null)}>×</button>
        <div id="dlgBody">
          {dialogProduct && (
            <>
              <div className="dimg pst noimg" data-c={dialogProduct.category_name ?? "Motor spares"}>
                <img
                  src={productImage(dialogProduct)}
                  alt={dialogProduct.image_alt ?? dialogProduct.name}
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                  onLoad={onImageLoad}
                  onError={onImageError}
                />
                {dialogProduct.low_stock && dialogProduct.low_stock_quantity !== null && (
                  <span className="st low">{cmsText("home_low_stock_left", "Only {n} left").replace("{n}", String(dialogProduct.low_stock_quantity))}</span>
                )}
              </div>
              <div className="dtxt">
                <span className="ck">{dialogProduct.category_name ?? "Motor spare"}</span>
                <h3 id="dt">{dialogProduct.name}</h3>
                <p>{detailProduct?.public_description ?? dialogProduct.short_description}</p>
                <div className="chips">
                  {dialogProduct.specs.map((spec) => <span className="chip" key={spec}>{spec}</span>)}
                </div>
                <div className="fits">
                  <h4>{cmsText("home_fits_heading", "Often fitted to")}</h4>
                  <div>
                    {FITS.map((fit) => <BrandMark fit={fit} key={`fit-${fit.slug}`} />)}
                  </div>
                  <small>{cmsText("home_fits_note", "Always confirm fitment with the branch before fitting.")}</small>
                </div>
                <div className="buy">
                  <span className="price">{priceLabel(dialogProduct)}</span>
                  {dialogProduct.can_reserve ? (
                    <button
                      type="button"
                      className="btn cta"
                      onClick={(event) => addToCart(dialogProduct, event.currentTarget)}
                    >
                      <CartGlyph /> {cmsText("home_add_to_cart", "ADD TO CART")}
                    </button>
                  ) : (
                    <Link className="btn ol" to="/contact">{cmsText("home_ask_your_branch", "ASK YOUR BRANCH")}</Link>
                  )}
                  {dialogProduct.can_reserve && (
                    <a className="btn ol" href={`/shop/${encodeURIComponent(dialogProduct.slug)}/reserve`}>
                      {cmsText("home_hold_one_part", "HOLD ONE PART")}
                    </a>
                  )}
                </div>
                <p className="note">{cmsText("home_reserve_collect_note", "Reserve your list and collect at your branch. Stock is confirmed before collection.")}</p>
                {related.length > 0 && (
                  <>
                    <h4>{cmsText("home_related_heading", "Often fitted together")}</h4>
                    <div className="pairs">
                      {related.map((pair) => (
                        <div className="pair" key={pair.slug}>
                          <img src={productImage(pair)} alt="" width="40" height="40" loading="lazy" decoding="async" onError={onImageError} />
                          <b>{pair.name}</b>
                          <span>{priceLabel(pair)}</span>
                          {pair.can_reserve && (
                            <button type="button" className="btn cta" onClick={(event) => addToCart(pair, event.currentTarget)}>ADD</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </dialog>

      <dialog
        id="cartDlg"
        className="drawer"
        aria-label={cmsText("cart_heading", "Your cart")}
        ref={cartDialogRef}
        onClose={() => setCartOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close()
          }
        }}
      >
        <div id="cartBody">
          <div className="dh">
            <h3>{cmsText("cart_heading", "Your cart")}</h3>
            <button type="button" className="x2" aria-label="Close cart" onClick={() => setCartOpen(false)}>×</button>
          </div>

          {saleNumber ? (
            <div className="empty">
              <span className="tick">✓</span>
              <h3>{cmsText("home_order_placed", "Order placed")}</h3>
              <p>{cmsText('home_order_reference', 'Your order reference is {n}. Your branch will confirm collection details.').replace('{n}', saleNumber)}</p>
              <button type="button" className="btn dk" onClick={() => setCartOpen(false)}>{cmsText("home_continue_browsing", "CONTINUE BROWSING")}</button>
            </div>
          ) : cart.lines.length === 0 ? (
            <div className="empty">
              <CartGlyph />
              <h3>{cmsText("home_cart_empty", "Your cart is empty")}</h3>
              <p>{cmsText("home_cart_empty_note", "Add a genuine part from the catalogue and reserve it for collection at your branch.")}</p>
              <button type="button" className="btn cta" onClick={() => { setCartOpen(false); goToShop() }}>{cmsText("home_find_a_part", "FIND A PART")}</button>
            </div>
          ) : (
            <>
              <ul className="lines">
                {cart.lines.map((line) => (
                  <li key={line.productSlug}>
                    <div className="th">
                      <img src={line.imageUrl || partFallback} alt="" width="64" height="64" loading="lazy" decoding="async" onError={onImageError} />
                    </div>
                    <div>
                      <b>{line.name}</b>
                      <small>{line.sku}</small>
                      <small>{formatStorefrontMoney(line.priceValue * line.quantity, line.currencyCode)}</small>
                      <div className="q">
                        <button type="button" aria-label={`Decrease ${line.name}`} onClick={() => cart.updateQuantity(line.productSlug, line.quantity - 1)}>−</button>
                        <span>{line.quantity}</span>
                        <button type="button" aria-label={`Increase ${line.name}`} onClick={() => cart.updateQuantity(line.productSlug, line.quantity + 1)}>+</button>
                        <button type="button" aria-label={`Remove ${line.name}`} onClick={() => cart.removeItem(line.productSlug)}>×</button>
                      </div>
                    </div>
                    <span>{formatStorefrontMoney(line.priceValue, line.currencyCode)}</span>
                  </li>
                ))}
              </ul>

              {cartSuggestions.length > 0 && (
                <div className="sug">
                  <h4>{cmsText("home_related_heading", "Often fitted together")}</h4>
                  <div className="pairs">
                    {cartSuggestions.map((product) => (
                      <div className="pair" key={product.slug}>
                        <img src={productImage(product)} alt="" width="40" height="40" loading="lazy" decoding="async" onError={onImageError} />
                        <b>{product.name}</b>
                        <span>{priceLabel(product)}</span>
                        <button type="button" className="btn cta" onClick={(event) => addToCart(product, event.currentTarget)}>ADD</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="df">
                <div className="sub"><span>{cmsText("home_subtotal", "Subtotal")}</span><b>{formatStorefrontMoney(cart.totalValue, currency)}</b></div>
                <p className="note">{cmsText('home_hold_minutes', 'Your branch confirms stock and collection details. Holds last {minutes} minutes.').replace('{minutes}', String(reservationMinutes))}</p>
                {checkoutError && <p className="cart-error" role="alert">{checkoutError}</p>}
                <button type="button" className="btn cta" disabled={checkoutPending} onClick={reserveCart}>
                  {checkoutPending ? <><i className="sp" /> {cmsText("home_placing_order", "PLACING ORDER")}</> : <>{cmsText("home_reserve_for_collection", "RESERVE FOR COLLECTION")} <span className="ti">→</span></>}
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>

      <button type="button" id="up" ref={upRef} aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>

      <div className="toast" id="toast" role="status" hidden={!toast.message}>
        <span>{toast.message}</span>
        {toast.action && <button type="button" onClick={openCart}>{cmsText("home_view_cart", "VIEW CART")}</button>}
      </div>
      </div>
    </PublicShell>
  )
}
