import { cmsText } from '@/lib/cmsText'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Car, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/StateComponents'
import { PublicShell } from '@/components/layout/PublicShell'
import { ProductCard } from '@/components/public/ProductCard'
import { FamilyTypeModal, ProductFamilyCard } from '@/components/public/ProductFamily'
import { usePageMeta } from '@/hooks/usePageMeta'
import { apiErrorMessage } from '@/lib/apiErrors'
import { getPublicProducts, getPublicSite, getPublicVehicleOptions, type ProductFamily, type PublicProductsParams } from '@/lib/publicApi'
import { cn } from '@/lib/utils'

const PAGE_CONTAINER = 'mx-auto w-full max-w-[110rem] px-3 sm:px-4 lg:px-5'
const SELECT_CLASS =
  'mt-1 h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-semibold text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal'

export default function ShopPage() {
  const { categorySlug } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const categoryParam = searchParams.get('category') ?? ''
  const category = categorySlug ?? categoryParam
  const categoriesParam = searchParams.get('categories') ?? ''
  const parsedPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const sort = (searchParams.get('sort') ?? 'name') as NonNullable<PublicProductsParams['sort']>
  const inStock = searchParams.get('in_stock') === '1'
  const make = searchParams.get('make') ?? ''
  const model = searchParams.get('model') ?? ''
  const year = searchParams.get('year') ?? ''
  const [searchInput, setSearchInput] = useState(query)
  const [activeFamily, setActiveFamily] = useState<ProductFamily | null>(null)
  const lastAutoOpened = useRef<string | null>(null)

  useEffect(() => {
    setSearchInput(query)
  }, [query])

  useEffect(() => {
    if (!categorySlug || categoryParam === categorySlug) {
      return
    }
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('category', categorySlug)
      next.delete('page')
      return next
    }, { replace: true })
  }, [categoryParam, categorySlug, setSearchParams])

  const productsQuery = useQuery({
    queryKey: ['public', 'products', { query, category, categoriesParam, page, sort, inStock, make, model, year, per_page: 30 }],
    queryFn: () => getPublicProducts({ q: query, category, categories: categoriesParam, page, sort, in_stock: inStock, make, model, year, per_page: 30 }),
    staleTime: 1000 * 60,
    placeholderData: keepPreviousData,
  })
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const vehiclesQuery = useQuery({ queryKey: ['public', 'vehicle-options'], queryFn: getPublicVehicleOptions, staleTime: 1000 * 60 * 10 })
  const text = (key: string, fallback: string) => siteQuery.data?.content.text[key] || fallback

  const hrefWithQuery = (path: string) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    const suffix = params.toString()
    return suffix ? `${path}?${suffix}` : path
  }

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(window.location.search)
    mutate(next)
    setSearchParams(next)
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = searchInput.trim()
    updateParams((next) => {
      if (value) next.set('q', value)
      else next.delete('q')
      next.delete('page')
    })
  }

  const setFilter = (key: string, value: string | null) => {
    updateParams((next) => {
      if (value) next.set(key, value)
      else next.delete(key)
      next.delete('page')
    })
  }

  const setVehicle = (key: 'make' | 'model' | 'year', value: string) => {
    updateParams((next) => {
      if (value) next.set(key, value)
      else next.delete(key)
      if (key === 'make') {
        next.delete('model')
        next.delete('year')
      }
      if (key === 'model') {
        next.delete('year')
      }
      next.delete('page')
    })
  }

  const clearVehicle = () => {
    updateParams((next) => {
      next.delete('make')
      next.delete('model')
      next.delete('year')
      next.delete('page')
    })
  }

  const goToPage = (nextPage: number) => {
    updateParams((next) => {
      if (nextPage > 1) next.set('page', String(nextPage))
      else next.delete('page')
    })
  }

  const vehicles = vehiclesQuery.data?.vehicles ?? []
  const makes = Array.from(new Set(vehicles.map((item) => item.make))).sort()
  const models = Array.from(
    new Set(vehicles.filter((item) => !make || item.make === make).map((item) => item.model)),
  ).sort()
  const yearPool = vehicles.filter((item) => (!make || item.make === make) && (!model || item.model === model))
  const yearStarts = yearPool.map((item) => item.year_from ?? 0).filter((value) => value > 0)
  const yearEnds = yearPool.map((item) => item.year_to ?? 0).filter((value) => value > 0)
  const minYear = yearStarts.length > 0 ? Math.min(...yearStarts) : 0
  const maxYear = yearEnds.length > 0 ? Math.max(...yearEnds) : new Date().getFullYear()
  const years = minYear > 0 && maxYear >= minYear
    ? Array.from({ length: Math.min(maxYear - minYear + 1, 40) }, (_, index) => String(maxYear - index))
    : []
  const vehicleLabel = [make, model, year].filter(Boolean).join(' ')

  useEffect(() => {
    const family = productsQuery.data?.data.find((item) => item.highlight_slug)
    if (!family) {
      return
    }
    const key = `${query}|${family.family_key}`
    if (lastAutoOpened.current === key) {
      return
    }
    lastAutoOpened.current = key
    setActiveFamily(family)
  }, [productsQuery.data, query])

  const meta = productsQuery.data?.meta
  const products = productsQuery.data?.data ?? []
  const categories = productsQuery.data?.categories ?? []
  const activeCategory = categories.find((item) => item.slug === category)?.name
  const lastPage = Math.max(1, meta?.last_page ?? 1)

  usePageMeta(
    activeCategory ? `${activeCategory} | ${text('brand_name', cmsText("brand_name", "Taziva Motor Spares"))}` : text('products_meta_title', 'Motor Spares Catalogue | Taziva Motor Spares'),
    text('products_meta_description', 'Browse motor spares with photos, descriptions and prices, then order online or reserve stock.'),
  )

  return (
    <PublicShell>
      <section className="border-b border-brand-line bg-white">
        <div className="mx-auto grid w-full max-w-[110rem] gap-6 px-3 py-6 sm:px-4 lg:grid-cols-[1fr_380px] lg:items-end lg:px-5">
          <div>
            <p className="editorial-kicker">{activeCategory ? cmsText("shop_category_catalogue", "Category catalogue") : cmsText("shop_taziva_marketplace", "Taziva marketplace")}</p>
            <h1 className="display-title mt-3 text-4xl sm:text-5xl">
              {activeCategory ?? text('products_heading', cmsText("products_heading", "Motor spares in stock"))}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
              {text('products_intro', 'Browse genuine parts with clear photos, descriptions and prices. Add what you need to your cart and collect from the branch.')}
            </p>
          </div>
          <form onSubmit={submitSearch} role="search" className="w-full">
            <label htmlFor="shop-search" className="data-label mb-2 block">{cmsText("shop_search_label", "Search the catalogue")}</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
              <input
                id="shop-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Part name, number or keyword"
                maxLength={80}
                className="h-12 w-full rounded-lg border border-brand-line bg-white pl-10 pr-24 text-sm text-brand-ink placeholder:text-brand-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 inline-flex h-10 items-center rounded-md bg-brand-green px-4 text-xs font-bold text-brand-green-ink transition-colors hover:bg-brand-green-deep hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
              >
                {cmsText("shop_find", "Find")}
              </button>
            </div>
          </form>
        </div>
      </section>

      <div className={cn(PAGE_CONTAINER, 'py-4 lg:py-6')}>
        <nav aria-label="Breadcrumb" className="text-xs text-brand-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link to="/" className="rounded hover:text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">{cmsText("nav_home", "Home")}</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to={hrefWithQuery('/shop')} className="rounded hover:text-brand-signal-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">{cmsText("nav_shop", "Shop")}</Link></li>
            {activeCategory ? (
              <>
                <li aria-hidden="true">/</li>
                <li className="font-bold text-brand-ink" aria-current="page">{activeCategory}</li>
              </>
            ) : null}
          </ol>
        </nav>

        <section aria-label={cmsText("shop_find_parts_heading", "Find parts for your vehicle")} className="mt-4 rounded-2xl border border-brand-line bg-white p-4 shadow-inset">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="flex items-center gap-2 text-brand-signal-deep">
              <Car className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-[0.16em]">{cmsText("shop_find_parts_heading", "Find parts for your vehicle")}</span>
            </div>
            <div className="grid min-w-[260px] flex-1 gap-2 sm:grid-cols-3">
              <label className="text-xs font-bold text-brand-ink">
                Make
                <select className={SELECT_CLASS} value={make} onChange={(event) => setVehicle('make', event.target.value)}>
                  <option value="">{cmsText("shop_any_make", "Any make")}</option>
                  {makes.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-brand-ink">
                {cmsText("contact_model", "Model")}
                <select className={SELECT_CLASS} value={model} onChange={(event) => setVehicle('model', event.target.value)} disabled={models.length === 0}>
                  <option value="">{cmsText("shop_any_model", "Any model")}</option>
                  {models.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-brand-ink">
                Year
                <select className={SELECT_CLASS} value={year} onChange={(event) => setVehicle('year', event.target.value)} disabled={years.length === 0}>
                  <option value="">{cmsText("shop_any_year", "Any year")}</option>
                  {years.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
            </div>
            {vehicleLabel ? (
              <button
                type="button"
                onClick={clearVehicle}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-brand-line px-3 text-xs font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" /> {cmsText("shop_clear", "Clear")}
              </button>
            ) : null}
          </div>
          {vehicleLabel ? (
            <p className="mt-3 text-xs font-semibold text-brand-green-deep" role="status">
              {cmsText('shop_vehicle_note', 'Showing parts that fit {vehicleLabel}. Change or clear the vehicle at any time.').replace('{vehicleLabel}', vehicleLabel)}
            </p>
          ) : (
            <p className="mt-3 text-xs text-brand-muted">{cmsText("shop_select_vehicle_hint", "Select make, model and year to narrow the catalogue to parts that fit.")}</p>
          )}
        </section>

        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter by category">
          <Link
            to={hrefWithQuery('/shop')}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal',
              !category ? 'border-brand-ink bg-brand-ink text-white' : 'border-brand-line bg-white text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep',
            )}
          >
            {cmsText("shop_all_products", "All products")}
          </Link>
          {categories.map((item) => (
            <Link
              key={item.slug}
              to={hrefWithQuery(`/shop/category/${item.slug}`)}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal',
                item.slug === category ? 'border-brand-ink bg-brand-ink text-white' : 'border-brand-line bg-white text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep',
              )}
            >
              {item.name}
            </Link>
          ))}
        </div>

        <section aria-label="Products" className="mt-4 min-w-0">
          {productsQuery.isPending ? <LoadingState text="Loading products..." /> : null}

          {productsQuery.isError ? (
            <ErrorState
              title="Products could not be loaded"
              description={apiErrorMessage(productsQuery.error, 'Please try again in a moment.')}
              retry={() => void productsQuery.refetch()}
            />
          ) : null}

          {productsQuery.isSuccess ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line bg-white px-4 py-2.5">
                <p className="text-sm font-bold text-brand-ink" role="status">
                  {meta?.total ?? 0} {cmsText(meta?.total === 1 ? 'shop_result' : 'shop_results', meta?.total === 1 ? 'result' : 'results')}
                  {query ? cmsText("shop_query_note", " for “{query}”").replace("{query}", query) : null}
                  {vehicleLabel ? cmsText("shop_fitting_vehicle", " fitting {vehicleLabel}").replace("{vehicleLabel}", vehicleLabel) : null}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-ink">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={inStock}
                      onChange={(event) => setFilter('in_stock', event.target.checked ? '1' : null)}
                    />
                    {cmsText("shop_in_stock_only", "In stock only")}
                  </label>
                  <label className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-ink">
                    {cmsText("shop_sort", "Sort")}
                    <select
                      className="h-10 rounded-lg border border-brand-line bg-white px-2 text-sm font-medium text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                      value={sort}
                      onChange={(event) => setFilter('sort', event.target.value === 'name' ? null : event.target.value)}
                    >
                      <option value="name">{cmsText("shop_sort_name_az", "Name A-Z")}</option>
                      <option value="price_asc">{cmsText("shop_sort_price_low_high", "Price low-high")}</option>
                      <option value="price_desc">{cmsText("shop_sort_price_high_low", "Price high-low")}</option>
                      <option value="newest">{cmsText("shop_sort_newest", "Newest")}</option>
                    </select>
                  </label>
                </div>
              </div>

              {products.length === 0 ? (
                <div className="mt-4 rounded-xl border border-brand-line bg-white">
                  <EmptyState
                    title="No products found"
                    description={vehicleLabel ? `No parts matched ${vehicleLabel}. Try clearing the vehicle or another search term.` : 'Try a different search term or browse the full catalogue.'}
                    action={
                      <Link to="/shop" className="inline-flex min-h-11 items-center rounded-lg bg-brand-ink px-5 text-sm font-bold text-white hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2">
                        Browse all products
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1600px]:grid-cols-6">
                  {products.map((family, index) => (
                    family.variant_count > 1
                      ? <ProductFamilyCard key={family.family_key} family={family} onChooseType={setActiveFamily} priority={index < 6} />
                      : <ProductCard key={family.family_key} product={family.variants[0]} priority={index < 6} />
                  ))}
                </div>
              )}

              {lastPage > 1 ? (
                <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line bg-white px-4 py-3" aria-label="Pagination">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => goToPage(page - 1)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line px-4 text-sm font-bold text-brand-ink hover:border-brand-signal disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" /> {cmsText("shop_previous", "Previous")}
                  </button>
                  <span className="text-sm font-semibold text-brand-muted">{cmsText('shop_page_of', 'Page {page} of {lastPage}').replace('{page}', String(page)).replace('{lastPage}', String(lastPage))}</span>
                  <button
                    type="button"
                    disabled={page >= lastPage}
                    onClick={() => goToPage(page + 1)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line px-4 text-sm font-bold text-brand-ink hover:border-brand-signal disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                  >
                    {cmsText("shop_next", "Next")} <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </nav>
              ) : null}
            </>
          ) : null}
        </section>

        <FamilyTypeModal family={activeFamily} onClose={() => setActiveFamily(null)} />
      </div>
    </PublicShell>
  )
}
