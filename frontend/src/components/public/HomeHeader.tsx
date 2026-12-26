import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useTheme } from "@/contexts/ThemeContext"
import { CartIcon, CloseIcon, MenuIcon, UserIcon } from "@/components/public/icons"

type HomeHeaderProps = {
  cartCount: number
  onCartClick: () => void
}

const NAV_LINKS = [
  { href: "#results", label: "SHOP PARTS" },
  { href: "#about", label: "ABOUT US" },
  { href: "#services", label: "SERVICES" },
  { href: "#contact", label: "CONTACT" },
]

function ThemeIcon({ dark }: { dark: boolean }) {
  return dark ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="home-icon">
      <path d="M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a6.8 6.8 0 0 0 10.8 10.8Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="home-icon">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export function HomeHeader({ cartCount, onCartClick }: HomeHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const isDark = theme === "dark"

  useEffect(() => {
    if (!menuOpen) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  return (
    <header className="home-header">
      <div className="home-header-inner">
        <a className="home-skip-link" href="#main">
          Skip to content
        </a>
        <Link to="/" className="home-logo" aria-label="Taziva Motor Spares home">
          <span className="home-logo-mark" aria-hidden="true">
            TMS
          </span>
          <span>
            <strong>TAZIVA MOTOR SPARES</strong>
            <small>GENUINE PARTS. LOCAL SUPPORT.</small>
          </span>
        </Link>

        <nav className="home-nav" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="home-header-actions">
          <button
            type="button"
            className="home-icon-button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
          >
            <ThemeIcon dark={isDark} />
          </button>
          <Link className="home-icon-button" to="/account" aria-label="My account">
            <UserIcon className="home-icon" />
          </Link>
          <button type="button" className="home-cart-button" onClick={onCartClick} aria-label={`Open cart, ${cartCount} items`}>
            <CartIcon className="home-icon" />
            <span>CART</span>
            <span className="home-cart-count" aria-hidden="true">
              {cartCount}
            </span>
          </button>
          <button
            type="button"
            className="home-icon-button home-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="home-mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <CloseIcon className="home-icon" /> : <MenuIcon className="home-icon" />}
          </button>
        </div>
      </div>

      <div id="home-mobile-nav" className={`home-mobile-nav ${menuOpen ? "is-open" : ""}`} ref={menuRef}>
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
            {link.label}
          </a>
        ))}
        <Link to="/account" onClick={() => setMenuOpen(false)}>
          MY ACCOUNT
        </Link>
      </div>
    </header>
  )
}
