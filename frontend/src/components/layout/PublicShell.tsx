import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, ChevronDown, ChevronRight, MapPin, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { useCart } from '@/hooks/useCart'
import { openCartDrawer } from '@/lib/cartDrawer'
import { useStorefrontAccount } from '@/hooks/useStorefrontAccount'
import { getPublicBranches, getPublicSite } from '@/lib/publicApi'
import { cn } from '@/lib/utils'

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    'inline-flex min-h-10 items-center rounded-md px-3 text-sm font-bold transition-colors duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2',
    isActive ? 'bg-brand-ink text-white' : 'text-brand-ink/75 hover:bg-white hover:text-brand-signal-deep',
  )
}

function StorefrontSearch({ id, className }: { id: string; className?: string }) {
  const [value, setValue] = useState('')
  const navigate = useNavigate()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = value.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
  }

  return (
    <form role="search" onSubmit={submit} className={cn('flex w-full', className)}>
      <label htmlFor={id} className="sr-only">Search products</label>
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search by part, filter or brake..."
          maxLength={80}
          className="h-11 w-full rounded-l-lg border border-brand-line bg-white pl-10 pr-3 text-sm text-brand-ink placeholder:text-brand-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:h-12"
        />
      </div>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-2 rounded-r-lg bg-brand-green px-4 text-sm font-bold text-brand-green-ink transition-colors hover:bg-brand-green-deep hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 sm:min-h-12 sm:px-6"
        aria-label="Search products"
      >
        <Search className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">Find</span>
      </button>
    </form>
  )
}

export function PublicShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sparesOpen, setSparesOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const sparesRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const { itemCount } = useCart()
  const accountQuery = useStorefrontAccount()
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const branchesQuery = useQuery({ queryKey: ['public', 'branches'], queryFn: getPublicBranches, staleTime: 1000 * 60 * 5 })
  const signedIn = Boolean(accountQuery.data?.user)
  const categories = siteQuery.data?.categories ?? []
  const branch = siteQuery.data?.branch
  const siteText = siteQuery.data?.content.text
  const siteImages = siteQuery.data?.content.images
  const logoImage = siteImages?.logo_media_id
  const branches = (branchesQuery.data?.branches ?? []).filter((b) => b.name && b.code)
  const text = (key: string, fallback: string) => siteText?.[key] || fallback

  useEffect(() => {
    setMobileOpen(false)
    setSparesOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!sparesOpen) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!sparesRef.current?.contains(event.target as Node)) {
        setSparesOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSparesOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [sparesOpen])

  useEffect(() => {
    const favicon = siteImages?.favicon_media_id?.url
    if (!favicon) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.removeAttribute('type')
    link.href = favicon
  }, [siteImages?.favicon_media_id?.url])

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0)
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col bg-brand-pale text-brand-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-brand-ink focus:shadow-lg focus:ring-2 focus:ring-brand-signal"
      >
        Skip to content
      </a>

      <div
        className="fixed inset-x-0 top-0 z-[60] h-1 bg-brand-signal transition-[width] duration-150 motion-reduce:transition-none"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      <header className="sticky top-0 z-50 border-b border-brand-line bg-brand-pale/95 backdrop-blur-sm">
        <div className="public-container flex items-center gap-2 py-2 lg:gap-4">
          <Link
            to="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            aria-label={`${text('brand_name', 'Taziva Motor Spares')} home`}
          >
            <span className="flex h-11 items-center px-1">
              <img src="/tms-logo-transparent.png" alt={logoImage?.alt ?? text('logo_alt', 'Taziva Motor Spares')} width={360} height={153} className="h-12 sm:h-14 w-auto max-w-[180px] object-contain" />
            </span>
          </Link>

          <StorefrontSearch id="storefront-search-desktop" className="hidden flex-1 md:flex" />

          {!signedIn ? (
            <Link
              to="/login?redirect=/account"
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-white px-4 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2 md:inline-flex"
            >
              <UserRound className="h-5 w-5" aria-hidden="true" />
              <span>Log in</span>
            </Link>
          ) : (
            <Link
              to="/account"
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-brand-line bg-white px-4 text-sm font-bold text-brand-ink transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2 md:inline-flex"
            >
              <UserRound className="h-5 w-5" aria-hidden="true" />
              <span className="flex flex-col items-start leading-tight">
                <span>My account</span>
                <span className="max-w-[9rem] truncate text-[10px] font-semibold text-brand-muted">
                  @{accountQuery.data?.user?.username || accountQuery.data?.user?.name}
                </span>
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={openCartDrawer}
            className="relative inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-bold text-brand-ink transition-colors hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
            aria-label={`Cart with ${itemCount} item${itemCount === 1 ? '' : 's'}`}
          >
            <span className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-brand-line bg-white">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {itemCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-signal px-1 text-[10px] font-black text-white" aria-hidden="true">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              ) : null}
            </span>
            <span className="hidden text-sm font-bold lg:inline">Cart</span>
          </button>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-brand-line bg-white text-brand-ink hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2 md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-nav"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        <nav className="hidden border-t border-brand-line bg-white md:block" aria-label="Store categories">
          <div className="public-container flex flex-wrap items-center gap-1 py-1.5">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/products" className={navClass}>Products</NavLink>
            <NavLink to="/insurance" className={navClass}>Insurance</NavLink>
            <NavLink to="/services" className={navClass}>Services</NavLink>
            <NavLink to="/about" className={navClass}>About</NavLink>
            <NavLink to="/contact" className={navClass}>Contact</NavLink>
            <span className="mx-1 h-5 w-px shrink-0 bg-brand-line" aria-hidden="true" />
            <div ref={sparesRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setSparesOpen((open) => !open)}
                aria-expanded={sparesOpen}
                aria-controls="spares-menu"
                className="inline-flex min-h-10 items-center gap-1 rounded px-3 text-xs font-bold text-brand-ink hover:bg-white hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                All spares
                <ChevronDown className={cn('h-4 w-4 transition-transform', sparesOpen && 'rotate-180')} aria-hidden="true" />
              </button>
              {sparesOpen ? (
                <div
                  id="spares-menu"
                  className="animate-menu-in absolute left-0 top-full z-50 mt-1 max-h-[min(70vh,520px)] w-56 overflow-y-auto rounded-xl border border-brand-line bg-white p-2 shadow-editorial"
                >
                  <Link
                    to="/shop"
                    className="flex min-h-10 items-center justify-between rounded-lg px-3 text-sm font-bold text-brand-ink hover:bg-brand-surface hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                  >
                    All spares <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {categories.map((category) => (
                    <Link
                      key={category.slug}
                      to={`/shop/category/${category.slug}`}
                      className="flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-brand-muted hover:bg-brand-surface hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <Link to="/account" className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-1 rounded px-3 text-xs font-bold text-brand-signal-deep hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              Orders &amp; reservations <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </nav>

        {mobileOpen ? (
          <nav id="public-mobile-nav" className="border-t border-brand-line bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
              <StorefrontSearch id="storefront-search-mobile" />
              <div className="flex flex-col gap-1">
                <NavLink to="/" end className={navClass}>Home</NavLink>
                <NavLink to="/products" className={navClass}>Products</NavLink>
                <NavLink to="/insurance" className={navClass}>Insurance</NavLink>
                <NavLink to="/services" className={navClass}>Services</NavLink>
                <NavLink to="/about" className={navClass}>About us</NavLink>
                <NavLink to="/contact" className={navClass}>Contact us</NavLink>
                <NavLink to="/shop" className={navClass}>All spares</NavLink>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    openCartDrawer()
                  }}
                  className="inline-flex min-h-10 items-center rounded-md px-3 text-left text-sm font-bold text-brand-ink/75 transition-colors hover:bg-white hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
                >
                  Cart ({itemCount})
                </button>
                <NavLink to={signedIn ? '/account' : '/signup'} className={navClass}>{signedIn ? 'My account' : 'Create account'}</NavLink>
                {categories.map((category) => (
                  <NavLink key={category.slug} to={`/shop/category/${category.slug}`} className={navClass}>{category.name}</NavLink>
                ))}
                <NavLink to="/login" className={navClass}>{text('team_login_label', 'Team sign in')}</NavLink>
              </div>
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <div key={location.pathname} className="animate-fade-up">
          {children}
        </div>
      </main>

      <footer className="relative overflow-hidden border-t border-brand-line bg-brand-ink text-white">
        <div className="public-container relative py-12">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link
                to="/"
                aria-label={`${text('brand_name', 'Taziva Motor Spares')} home`}
                className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
              >
                <img
                  src={logoImage?.url ?? '/tms-logo-transparent.png'}
                  alt={logoImage?.alt ?? text('logo_alt', 'Taziva Motor Spares')}
                  width={360}
                  height={153}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-auto max-w-[180px] object-contain"
                />
              </Link>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
                {text('footer_about', 'Browse genuine motor spares, reserve short-stock parts, and order online for collection from our Rusape branch.')}
              </p>
              <div className="mt-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">Available branches</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(branches.length > 0 ? branches : (branch ? [{ name: branch.name, code: branch.code }] : [])).map((b) => (
                    <span key={`${b.name}-${b.code}`} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-brand-mint">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      {b.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <FooterGroup title="Shop" links={[
              { to: '/shop', label: 'All spares' },
              { to: '/products', label: 'Products' },
              { to: '/cart', label: 'Your cart', onClick: openCartDrawer },
              { to: '/account', label: 'Orders & reservations' },
            ]} />
            <FooterGroup title="Company" links={[
              { to: '/about', label: 'About us' },
              { to: '/services', label: 'Services' },
              { to: '/insurance', label: 'Insurance' },
              { to: '/contact', label: 'Contact us' },
            ]} />
            <FooterGroup title="Account" links={[
              { to: '/signup', label: 'Create account' },
              { to: '/login', label: text('team_login_label', 'Team sign in') },
            ]} />
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/55">
            <p>© {new Date().getFullYear()} {text('footer_copyright', 'Taziva Motor Spares')}. All rights reserved.</p>
            <p>{text('header_promo', 'Pay on collection · Live catalogue')}</p>
            <SocialBar text={text} />
          </div>
        </div>
      </footer>
    </div>
  )
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.39 0 .02 5.37.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.13-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.37 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.64.95.97-3.55-.24-.37A9.86 9.86 0 0 1 2.12 12c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9A9.82 9.82 0 0 1 21.91 12c0 5.45-4.44 9.8-9.89 9.8Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  )
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.07C24 5.41 18.63.04 11.97.04 5.31.04-.06 5.41-.06 12.07c0 6 4.4 10.97 10.14 11.86v-8.39H7.03v-3.47h3.05V9.41c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.24 2.69.24v2.96h-1.52c-1.49 0-1.95.92-1.95 1.87v2.26h3.32l-.53 3.47h-2.79v8.39C19.6 23.04 24 18.07 24 12.07Z" />
    </svg>
  )
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm10.25 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
    </svg>
  )
}

function SocialBar({ text }: { text: (key: string, fallback: string) => string }) {
  const [open, setOpen] = useState(false)
  const links = [
    { key: 'social_whatsapp_url', label: 'WhatsApp', icon: WhatsAppIcon, href: (v: string) => v.startsWith('http') ? v : `https://wa.me/${v.replace(/[^\d+]/g, '')}` },
    { key: 'social_facebook_url', label: 'Facebook', icon: FacebookIcon, href: (v: string) => v },
    { key: 'social_instagram_url', label: 'Instagram', icon: InstagramIcon, href: (v: string) => v },
  ].map((item) => ({ ...item, value: text(item.key, '').trim() })).filter((item) => item.value)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Social links"
        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
      >
        <span className="flex items-center -space-x-1" aria-hidden="true">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366]"><WhatsAppIcon className="h-3 w-3" /></span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2]/20 text-[#7db3ff]"><FacebookIcon className="h-3 w-3" /></span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E1306C]/20 text-[#f08bb0]"><InstagramIcon className="h-3 w-3" /></span>
        </span>
        <span>Follow us</span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open ? (
        <div className="absolute right-0 bottom-full z-20 mb-2 flex min-w-[190px] flex-col gap-1 rounded-xl border border-white/10 bg-brand-graphite p-2 shadow-xl">
          {links.length === 0 ? (
            <p className="px-3 py-2 text-xs text-white/60">Social links coming soon.</p>
          ) : links.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.key}
                href={item.href(item.value)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </a>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function FooterGroup({ title, links }: { title: string; links: { to: string; label: string; external?: boolean; onClick?: () => void }[] }) {
  const className = "inline-flex min-h-10 items-center rounded-md text-left text-sm font-semibold text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"

  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-mint">{title}</p>
      <div className="mt-3 flex flex-col gap-1">
        {links.map((link) =>
          link.onClick ? (
            <button key={link.to} type="button" onClick={link.onClick} className={className}>
              {link.label}
            </button>
          ) : (
            <Link
              key={link.to}
              to={link.to}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className={className}
            >
              {link.label}
            </Link>
          ),
        )}
      </div>
    </div>
  )
}
