import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatStorefrontMoney } from '@/lib/storefront'
import { getPublicProducts, normalisePublicImageUrl, type ProductFamily } from '@/lib/publicApi'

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

export function useRotatingCatalogue() {
  const homeQuery = useQuery({
    queryKey: ['public', 'products', 'home'],
    queryFn: () => getPublicProducts({ per_page: 24, sort: 'newest' }),
    staleTime: 1000 * 60 * 5,
  })
  const catalogQuery = useQuery({
    queryKey: ['public', 'products', 'curated'],
    queryFn: async (): Promise<ProductFamily[]> => {
      const [first, second] = await Promise.all([
        getPublicProducts({ page: 1, per_page: 48, sort: 'name' }),
        getPublicProducts({ page: 2, per_page: 48, sort: 'name' }),
      ])
      return [...first.data, ...second.data]
    },
    staleTime: 1000 * 60 * 5,
  })

  const { slides, globePool } = useMemo(() => {
    const families = [...(homeQuery.data?.data ?? []), ...(catalogQuery.data ?? [])]
    const seen = new Set<string>()
    const byName = new Map<string, CatalogueSlide>()
    const items: CatalogueSlide[] = []

    for (const family of families) {
      const image = normalisePublicImageUrl(family.image_url)
      if (!image || seen.has(image)) continue
      seen.add(image)
      const slide: CatalogueSlide = {
        name: family.family_name,
        price: formatStorefrontMoney(family.from_price_value ?? 0, family.currency_code),
        image,
        slug: family.highlight_slug ?? family.variants[0]?.slug ?? '',
      }
      if (!byName.has(family.family_name)) byName.set(family.family_name, slide)
      items.push(slide)
    }

    const curated = GLOBE_PRIORITY.map((name) => byName.get(name)).filter((item): item is CatalogueSlide => Boolean(item))
    const curatedImages = new Set(curated.map((item) => item.image))
    const rest = items.filter((item) => !curatedImages.has(item.image))
    const pool = [...curated, ...rest].slice(0, Math.max(GLOBE_SLOTS * 2, curated.length))

    return { slides: [...curated, ...rest], globePool: pool }
  }, [homeQuery.data, catalogQuery.data])

  const [globeOffset, setGlobeOffset] = useState(0)
  const [cardOffset, setCardOffset] = useState(0)

  useEffect(() => {
    if (globePool.length <= GLOBE_SLOTS) return
    const timer = window.setInterval(() => {
      setGlobeOffset((value) => (value + GLOBE_SLOTS) % globePool.length)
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

  const globePhotos = useMemo(
    () =>
      Array.from({ length: Math.min(GLOBE_SLOTS, globePool.length) }, (_, index) => {
        const s = globePool[(globeOffset + index) % globePool.length]
        return { src: s.image, name: s.name, price: s.price, slug: s.slug }
      }),
    [globePool, globeOffset],
  )

  const featured = useMemo(
    () =>
      Array.from({ length: Math.min(CARD_SLOTS, slides.length) }, (_, index) => slides[(cardOffset + index) % slides.length]),
    [slides, cardOffset],
  )

  return { slides, globePhotos, featured, total: slides.length }
}
