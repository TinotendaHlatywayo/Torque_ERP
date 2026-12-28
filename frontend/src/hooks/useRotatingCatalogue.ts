import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatStorefrontMoney } from '@/lib/storefront'
import { getPublicProducts, getPublicSite, normalisePublicImageUrl, type ProductFamily } from '@/lib/publicApi'

export type CatalogueSlide = {
  name: string
  price: string
  image: string
  slug: string
}

const GLOBE_SLOTS = 12
const CARD_SLOTS = 4

const GLOBE_PRIORITY = [
  'Brake Pad Set',
  'Oil Filter',
  'Spark Plug',
  'Brake Disc',
  'Shock Absorber',
  'Alternator',
  'Alloy Wheel',
  'Air Filter',
  'Car Battery',
  'Turbocharger',
  'Brake Caliper',
  'Water Pump',
  'Radiator',
  'Clutch Kit',
  'Headlamp Assembly',
  'Starter Motor',
  'Fuel Filter',
  'Tyre',
  'Cabin / Pollen Filter',
  'Catalytic Converter',
  'Wiper Blades',
  'Thermostat',
  'Fuel Pump',
  'Engine Oil',
  'Brake Fluid',
  'Coolant',
  'Coil Spring',
  'Timing Belt Kit',
  'Oxygen Sensor',
  'Side Mirror',
  'Cooling Fan Motor',
  'Fuel Injector',
]

function parseSelectedSlugs(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean)
  if (typeof value !== 'string') return []
  return value.split(/[\n,]+/).map((v) => v.trim()).filter(Boolean)
}

export function useRotatingCatalogue() {
  const siteQuery = useQuery({
    queryKey: ['public', 'site'],
    queryFn: getPublicSite,
    staleTime: 1000 * 60 * 5,
  })
  const homeQuery = useQuery({
    queryKey: ['public', 'products', 'home'],
    queryFn: () => getPublicProducts({ per_page: 24, sort: 'newest' }),
    staleTime: 1000 * 60 * 5,
  })
  const catalogQuery = useQuery({
    queryKey: ['public', 'products', 'curated'],
    queryFn: async (): Promise<ProductFamily[]> => {
      const first = await getPublicProducts({ page: 1, per_page: 24, sort: 'name' })
      return first.data
    },
    staleTime: 1000 * 60 * 5,
  })

  const selectedSlugs = useMemo(
    () => parseSelectedSlugs(siteQuery.data?.content?.text?.home_globe_product_slugs),
    [siteQuery.data],
  )

  const { slides, globePool } = useMemo(() => {
    const families = [...(homeQuery.data?.data ?? []), ...(catalogQuery.data ?? [])]
    const seenFamily = new Set<string>()
    const uniqueFamilies: ProductFamily[] = []
    for (const family of families) {
      const key = String(family.family_key || family.family_name)
      if (seenFamily.has(key)) continue
      seenFamily.add(key)
      uniqueFamilies.push(family)
    }

    const toSlide = (family: ProductFamily): CatalogueSlide | null => {
      const image = normalisePublicImageUrl(family.image_url)
      if (!image) return null
      const variant = family.variants?.find((v) => v.slug === family.highlight_slug) ?? family.variants?.[0]
      return {
        name: family.family_name,
        price: formatStorefrontMoney((variant?.price_value ?? family.from_price_value) ?? 0, family.currency_code),
        image,
        slug: variant?.slug ?? family.highlight_slug ?? '',
      }
    }

    const byName = new Map<string, ProductFamily>()
    const bySlug = new Map<string, ProductFamily>()
    for (const family of uniqueFamilies) {
      byName.set(family.family_name.toLowerCase(), family)
      bySlug.set(String(family.family_key).toLowerCase(), family)
      for (const v of family.variants ?? []) bySlug.set(v.slug.toLowerCase(), family)
      if (family.highlight_slug) bySlug.set(family.highlight_slug.toLowerCase(), family)
    }

    const selectedFamilies: ProductFamily[] = []
    const selectedSeen = new Set<string>()
    for (const raw of selectedSlugs) {
      const key = raw.toLowerCase()
      const match = bySlug.get(key) ?? byName.get(key)
      if (!match) continue
      const id = String(match.family_key || match.family_name)
      if (selectedSeen.has(id)) continue
      selectedSeen.add(id)
      selectedFamilies.push(match)
    }

    const curated = GLOBE_PRIORITY.map((name) => byName.get(name.toLowerCase())).filter((item): item is ProductFamily => Boolean(item))
    const curatedIds = new Set(curated.map((f) => String(f.family_key || f.family_name)))
    const rest = uniqueFamilies.filter((f) => !curatedIds.has(String(f.family_key || f.family_name)))

    const basePoolSource = selectedFamilies.length > 0 ? selectedFamilies : [...curated, ...rest]
    const basePool = basePoolSource.map(toSlide).filter((s): s is CatalogueSlide => Boolean(s && s.image && s.slug))
    // de-dupe by slug/image to keep labels/images aligned to a real product
    const seenSlide = new Set<string>()
    const globePool: CatalogueSlide[] = []
    for (const s of basePool) {
      const k = s.slug || s.image
      if (seenSlide.has(k)) continue
      seenSlide.add(k)
      globePool.push(s)
    }

    const slideItems = [...curated, ...rest].map(toSlide).filter((s): s is CatalogueSlide => Boolean(s && s.image))
    return { slides: slideItems, globePool }
  }, [homeQuery.data, catalogQuery.data, selectedSlugs])

  const [globeOffset, setGlobeOffset] = useState(0)
  const [cardOffset, setCardOffset] = useState(0)

  useEffect(() => { setGlobeOffset(0) }, [globePool.map((s) => s.slug).join('|')])

  useEffect(() => {
    if (globePool.length <= GLOBE_SLOTS) return
    const timer = window.setInterval(() => {
      setGlobeOffset((value) => {
        const next = value + GLOBE_SLOTS
        // finish the full pool before repeating
        return next >= globePool.length ? 0 : next
      })
    }, 9000)
    return () => window.clearInterval(timer)
  }, [globePool.length])

  useEffect(() => {
    if (slides.length <= CARD_SLOTS) return
    const timer = window.setInterval(() => {
      setCardOffset((value) => (value + CARD_SLOTS) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [slides.length])

  const globePhotos = useMemo(() => {
    if (globePool.length === 0) return []
    const remaining = globePool.length - globeOffset
    const count = Math.min(GLOBE_SLOTS, remaining > 0 ? remaining : globePool.length)
    const start = remaining > 0 ? globeOffset : 0
    return Array.from({ length: count }, (_, index) => {
      const s = globePool[start + index]
      return { src: s.image, name: s.name, price: s.price, slug: s.slug }
    })
  }, [globePool, globeOffset])

  const featured = useMemo(
    () =>
      Array.from({ length: Math.min(CARD_SLOTS, slides.length) }, (_, index) => slides[(cardOffset + index) % slides.length]),
    [slides, cardOffset],
  )

  return { slides, globePhotos, featured, total: slides.length, allFamilies: [...(homeQuery.data?.data ?? []), ...(catalogQuery.data ?? [])] }
}
