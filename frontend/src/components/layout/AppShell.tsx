import { useEffect, useState, type ReactNode } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { ArrowLeftRight, BarChart3, Boxes, CalendarClock, ExternalLink, FileText, Gift, Hammer, LayoutDashboard, ListChecks, LogOut, Package, Receipt, RefreshCw, Search, ShoppingCart, UserCog, UserRound, Users, Wallet, Warehouse, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CommandMenu, type CommandItem } from "@/components/ui/command-menu"
import { Select } from "@/components/ui/select"
import { useMe } from "@/hooks/useMe"
import { useTheme, type Theme } from "@/contexts/ThemeContext"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import { cn } from "@/lib/utils"
import { getPendingCount, OFFLINE_CHANGED_EVENT, SYNC_COMPLETE_EVENT } from "@/lib/offlineEngine"


const baseNavItems = [
  { to: "/app", label: "Dashboard", end: true, icon: LayoutDashboard },
  { to: "/app/analytics", label: "Financial analytics", end: false, icon: BarChart3 },
  { to: "/app/inventory-intelligence", label: "Inventory intelligence", end: false, icon: Boxes },
  { to: "/app/products", label: "Products", end: false, icon: Package },
  { to: "/app/catalogue-search", label: "Catalogue search", end: false, icon: Search },
  { to: "/app/customers", label: "Customers", end: false, icon: Users },
  { to: "/app/loyalty", label: "Loyalty and win-back", end: false, icon: Gift },
  { to: "/app/stock", label: "Stock", end: false, icon: Warehouse },
  { to: "/app/transfers", label: "Stock transfers", end: false, icon: ArrowLeftRight },
  { to: "/app/pos", label: "POS", end: false, icon: ShoppingCart },
  { to: "/app/sales", label: "Sales history", end: false, icon: Receipt },
  { to: "/app/reservations", label: "Online reservations", end: false, icon: CalendarClock },
  { to: "/app/sync", label: "Sync center", end: false, icon: RefreshCw },
  { to: "/app/users", label: "Users and roles", end: false, icon: UserCog },
  { to: "/app/employees", label: "Employees", end: false, icon: UserRound },
  { to: "/app/hr", label: "HR records", end: false, icon: FileText },
  { to: "/app/payroll", label: "Payroll", end: false, icon: Wallet },
  { to: "/app/tasks", label: "Tasks", end: false, icon: ListChecks },
  { to: "/app/jobs", label: "Workshop jobs", end: false, icon: Wrench },
  { to: "/app/assets", label: "Assets and maintenance", end: false, icon: Hammer },
]

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "group flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2",
    isActive
      ? "bg-brand-ink text-white shadow-sm"
      : "text-brand-muted hover:bg-brand-surface hover:text-brand-ink",
  )
}

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "solarized", label: "Solarised" },
]

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.title = 'Workspace | TMS'
  }, [])

  const [logoutError, setLogoutError] = useState("")
  const [returnError, setReturnError] = useState("")
  const [commandOpen, setCommandOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [pendingOffline, setPendingOffline] = useState(getPendingCount)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const { theme, setTheme } = useTheme()
  const activeBranch = meQuery.data?.branches[0] ?? null
  const hasPlatformAccess = Boolean(meQuery.data?.user.is_platform_admin) || (meQuery.data?.platform_permissions.length ?? 0) > 0

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(scrollable > 0 ? Math.min(100, (window.scrollY / scrollable) * 100) : 0)
    }

    updateProgress()
    window.addEventListener("scroll", updateProgress, { passive: true })
    window.addEventListener("resize", updateProgress)
    return () => {
      window.removeEventListener("scroll", updateProgress)
      window.removeEventListener("resize", updateProgress)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true)
      void queryClient.invalidateQueries()
    }
    const handleOffline = () => setOnline(false)
    const refreshPending = () => setPendingOffline(getPendingCount())
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener(OFFLINE_CHANGED_EVENT, refreshPending)
    window.addEventListener(SYNC_COMPLETE_EVENT, refreshPending)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener(OFFLINE_CHANGED_EVENT, refreshPending)
      window.removeEventListener(SYNC_COMPLETE_EVENT, refreshPending)
    }
  }, [queryClient])

  const navItems = baseNavItems

  const commandItems: CommandItem[] = [
    ...navItems.map((item) => ({ label: item.label, href: item.to, group: "Workspace" })),
    ...(hasPlatformAccess ? [{ label: "Platform console", href: "/platform", group: "System", keywords: "admin branches users settings" }] : []),
    { label: "Public website", href: "/", group: "System", keywords: "storefront shop" },
  ]

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.post("/logout")
    },
    onSuccess: () => {
      queryClient.clear()
      navigate("/login", { replace: true })
    },
    onError: (error: unknown) => {
      setLogoutError(apiErrorMessage(error, "Could not sign out. Please try again."))
    },
  })

  const returnMutation = useMutation({
    mutationFn: async () => {
      await api.post("/api/platform/branch-session/return")
    },
    onSuccess: () => {
      queryClient.clear()
      void queryClient.invalidateQueries({ queryKey: ["me"] })
      navigate("/platform", { replace: true })
    },
    onError: (error: unknown) => {
      setReturnError(apiErrorMessage(error, "Could not return to the platform. Please try again."))
    },
  })

  return (
    <div className="min-h-screen bg-background">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:border focus:bg-card focus:px-4 focus:py-2">
        Skip to main content
      </a>
      <div
        className="fixed inset-x-0 top-0 z-[60] h-1 bg-brand-signal transition-[width] duration-150 motion-reduce:transition-none"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />
      <header className="sticky top-0 z-50 border-b border-brand-line bg-card/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              <img src="/tms-logo-transparent.png" alt="Taziva Motor Spares" className="h-14 w-auto max-w-[190px] object-contain" />
            </Link>
            <Link to="/" className="hidden items-center gap-1.5 text-sm font-semibold text-brand-muted transition-colors hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:inline-flex">
              Website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" className="hidden min-h-11 min-w-[220px] justify-between gap-3 px-4 sm:inline-flex" onClick={() => setCommandOpen(true)}>
              <span className="inline-flex items-center gap-2 text-brand-muted">
                <Search className="h-4 w-4" aria-hidden="true" />
                Jump to...
              </span>
              <kbd className="rounded border border-brand-line bg-brand-surface px-1.5 py-0.5 text-[10px] font-bold text-brand-muted">⌘K</kbd>
            </Button>
            <Select id="theme-select" value={theme} onChange={(event) => setTheme(event.target.value as Theme)} aria-label="Display mode" className="h-11 w-36">
              {THEME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </Select>
            {activeBranch ? (
              <div className="hidden min-h-11 items-center rounded-xl border border-brand-line bg-brand-surface/70 px-3 py-1.5 lg:flex">
                <p className="max-w-[220px] truncate text-sm font-semibold text-brand-ink">{activeBranch.name}</p>
              </div>
            ) : null}
        {(!online || pendingOffline > 0) ? (
          <div role="status" className="border-b border-brand-signal/30 bg-brand-signal/10 px-4 py-2 text-center text-sm font-semibold text-brand-signal-deep">
            {online
              ? `Syncing ${pendingOffline} offline operation${pendingOffline === 1 ? '' : 's'}...`
              : `Offline mode — the interface stays available; ${pendingOffline} operation${pendingOffline === 1 ? '' : 's'} saved on this device and will sync automatically when you reconnect.`}
          </div>
        ) : null}
        {meQuery.data?.impersonation.active ? (

              <Button
                type="button"
                variant="signal"
                className="min-h-11"
                disabled={returnMutation.isPending}
                onClick={() => {
                  setReturnError("")
                  returnMutation.mutate()
                }}
              >
                {returnMutation.isPending ? "Returning..." : "Back to platform"}
              </Button>
            ) : null}
            {hasPlatformAccess ? (
              <Link to="/platform" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-bold text-brand-signal-deep hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                Platform
              </Link>
            ) : null}
            <div className="ml-4 flex items-center gap-3 border-l border-brand-line pl-4 sm:ml-8 sm:pl-6">
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 gap-2 px-3 text-brand-muted hover:text-brand-ink"
                disabled={logoutMutation.isPending}
                onClick={() => {
                  setLogoutError("")
                  logoutMutation.mutate()
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{logoutMutation.isPending ? "Signing out..." : "Sign out"}</span>
              </Button>
            </div>
          </div>
        </div>
        {(logoutError || returnError) ? (
          <div role="alert" className="container mx-auto px-4 pb-3 text-sm font-bold text-destructive">
            {logoutError || returnError}
          </div>
        ) : null}
        {meQuery.data?.impersonation.active ? (
          <div className="border-b border-brand-signal/30 bg-brand-signal/10 px-4 py-2 text-center text-sm font-bold text-brand-signal-deep">
            Viewing {activeBranch?.name ?? "a branch workspace"} through platform access.
          </div>
        ) : null}
      </header>

      <div className="flex flex-col md:flex-row">
        <aside className="w-full border-b border-brand-line bg-card md:sticky md:top-[73px] md:h-[calc(100vh-73px)] md:w-64 md:shrink-0 md:self-start md:overflow-y-auto md:border-b-0 md:border-r" aria-label="Sidebar">
          <div className="px-4 pb-4 pt-5">
            {activeBranch ? (
              <div className="mt-4">
                <p className="truncate text-sm font-semibold text-brand-ink">{activeBranch.name}</p>
                <p className="mt-0.5 text-xs font-medium text-brand-muted">{activeBranch.code}</p>
              </div>
            ) : null}
          </div>
          <nav className="flex gap-1.5 overflow-x-auto px-3 pb-3 md:flex-col md:gap-0.5 md:overflow-visible md:px-2 md:pb-4">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap md:truncate">{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </aside>
        <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>
          <div className="mx-auto w-full max-w-[1400px] animate-fade-up px-4 py-6 sm:px-6">{children}</div>
        </main>
      </div>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />
    </div>
  )
}
