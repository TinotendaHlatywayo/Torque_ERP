import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { ArrowLeftRight, BarChart3, Bell, Boxes, CalendarClock, ChevronDown, ExternalLink, FileText, Gift, Hammer, LayoutDashboard, ListChecks, Menu, Moon, Package, PanelLeft, Receipt, RefreshCw, Search, ShoppingCart, UserCog, UserRound, Users, Wallet, Warehouse, Wrench, type LucideIcon } from "lucide-react"
import { CommandMenu, type CommandItem } from "@/components/ui/command-menu"
import { useActiveBranch } from "@/hooks/useActiveBranch"
import { useMe } from "@/hooks/useMe"
import { useTheme, type Theme } from "@/contexts/ThemeContext"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import { cn } from "@/lib/utils"
import { fetchDashboardOverview, type AttentionItem, type OverviewResponse } from "@/lib/dashboardOverview"
import { getPendingCount, OFFLINE_CHANGED_EVENT, SYNC_COMPLETE_EVENT } from "@/lib/offlineEngine"

type NavItem = { to: string; label: string; end?: boolean; icon: LucideIcon }

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { to: "/app", label: "Dashboard", end: true, icon: LayoutDashboard },
      { to: "/app/analytics", label: "Financial analytics", icon: BarChart3 },
      { to: "/app/inventory-intelligence", label: "Inventory intelligence", icon: Boxes },
    ],
  },
  {
    label: "Sales",
    items: [
      { to: "/app/pos", label: "POS", icon: ShoppingCart },
      { to: "/app/sales", label: "Sales history", icon: Receipt },
      { to: "/app/reservations", label: "Online reservations", icon: CalendarClock },
      { to: "/app/customer-requests", label: "Missed sales", icon: FileText },
      { to: "/app/customers", label: "Customers", icon: Users },
      { to: "/app/loyalty", label: "Loyalty and win-back", icon: Gift },
    ],
  },
  {
    label: "Stock",
    items: [
      { to: "/app/products", label: "Products", icon: Package },
      { to: "/app/catalogue-search", label: "Catalogue search", icon: Search },
      { to: "/app/stock", label: "Stock", icon: Warehouse },
      { to: "/app/transfers", label: "Stock transfers", icon: ArrowLeftRight },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/app/jobs", label: "Workshop jobs", icon: Wrench },
      { to: "/app/tasks", label: "Tasks", icon: ListChecks },
      { to: "/app/assets", label: "Assets and maintenance", icon: Hammer },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/app/employees", label: "Employees", icon: UserRound },
      { to: "/app/hr", label: "HR records", icon: FileText },
      { to: "/app/payroll", label: "Payroll", icon: Wallet },
    ],
  },
  {
    label: "System",
    items: [
      { to: "/app/users", label: "Users and roles", icon: UserCog },
      { to: "/app/sync", label: "Sync center", icon: RefreshCw },
    ],
  },
]

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "solarized", label: "Solarised" },
]

const ease = "cubic-bezier(.3,1.25,.4,1)"

const appChromeStyles = `
.dash-root{color-scheme:light;--bg:#edf2f2;--card:#fff;--ink:#0d2b2b;--mute:#45615f;--line:#d5e2e1;--teal:#0f7c78;--amber:#e08a0b;--red:#c7372b;--green:#178752;display:flex;min-height:100vh;background:var(--bg);color:var(--ink);font-family:Barlow,system-ui,sans-serif;font-size:17px}
.dash-root[data-theme=dark]{color-scheme:dark;--bg:#091718;--card:#112426;--ink:#e8f3f2;--mute:#94adac;--line:#233f40;--teal:#34bab0;--amber:#f5a83c;--red:#f4796a;--green:#4ccf8b}
.dash-root *{box-sizing:border-box}
.dash-root nav{width:215px;flex:none;background:#062524;color:#cde2e0;height:100vh;position:sticky;top:0;display:flex;flex-direction:column;transition:width .35s ${ease};z-index:20}
.dash-root nav::before{content:"";position:absolute;inset:0;background-image:url('/tms-logo-transparent.png');background-repeat:no-repeat;background-position:center 42%;background-size:120% auto;opacity:0.10;pointer-events:none;z-index:0}
.dash-root nav .brand,.dash-root nav .find{position:relative;z-index:1}
.dash-root nav .brand{display:flex;gap:10px;align-items:center;padding:14px 14px 10px;min-width:0}
.dash-root nav .logo{display:block;width:100%;max-height:52px;object-fit:contain;object-position:left center;flex:none}
.dash-root nav .brand strong{display:block;color:#fff;font-size:15px;line-height:1.2;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dash-root nav .brand small{display:block;opacity:.8;font-size:13px}
.dash-root nav .find{margin:0 12px 6px;padding:8px 12px;border-radius:9px;border:1px solid #ffffff1f;background:#ffffff0d;color:#fff;min-width:0;width:calc(100% - 24px);font:inherit}
.dash-root nav .find::placeholder{color:#8fb3b1}
.dash-root .tz-nav{flex:1;overflow:hidden auto;padding:4px 10px 16px;position:relative;scrollbar-width:thin;scrollbar-color:#ffffff22 transparent}
.dash-root .pill{position:absolute;left:10px;right:10px;top:0;height:38px;border-radius:10px;background:var(--teal);transition:transform .45s ${ease},opacity .2s;pointer-events:none;opacity:0}
.dash-root .pill::after{content:"";position:absolute;left:-10px;top:8px;bottom:8px;width:4px;border-radius:0 4px 4px 0;background:var(--amber)}
.dash-root .tz-group>button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;padding:14px 10px 6px;color:#7fa5a3;font-size:13.5px;font-weight:600;background:none;border:0;cursor:pointer;font-family:inherit}
.dash-root .tz-group>button svg{width:14px;height:14px;transition:transform .3s}
.dash-root .tz-group.shut>button svg{transform:rotate(-90deg)}
.dash-root .tz-list{display:grid;grid-template-rows:1fr;transition:grid-template-rows .3s}
.dash-root .tz-group.shut .tz-list{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .3s,visibility 0s .3s}
.dash-root .tz-list>div{overflow:hidden}
.dash-root .tz-item{position:relative;display:flex;align-items:center;gap:11px;width:100%;height:38px;padding:0 11px;border-radius:10px;text-align:left;white-space:nowrap;color:inherit;text-decoration:none;background:none;border:0;cursor:pointer;font:inherit;transition:background .2s,color .2s}
.dash-root .tz-item:hover{background:#ffffff0f;color:#fff}
.dash-root .tz-item.on{color:#fff;background:none}
.dash-root .tz-item svg{width:17px;height:17px;flex:none;stroke-width:1.8}
.dash-root .tz-item span{flex:1;overflow:hidden;text-overflow:ellipsis}
.dash-root .tz-item .badge{font:600 12.5px Barlow,sans-serif;font-style:normal;background:var(--amber);color:#1d1400;border-radius:20px;padding:1px 7px;flex:none}
.dash-root.mini nav{width:70px}
.dash-root.mini nav .brand{justify-content:center;padding:14px 8px 10px}
.dash-root.mini nav .brand div:not(.logo),.dash-root.mini nav .find,.dash-root.mini .tz-item span,.dash-root.mini .tz-group>button{display:none}
.dash-root.mini .tz-group{border-top:1px solid #ffffff14;padding-top:6px;margin-top:6px}
.dash-root.mini .tz-group.shut .tz-list,.dash-root.mini .tz-list{grid-template-rows:1fr;visibility:visible}
.dash-root.mini .tz-item .badge{position:absolute;top:3px;right:3px;width:8px;height:8px;padding:0;font-size:0;overflow:hidden}
.dash-root.mini .pill{left:8px;right:8px}
.dash-root .shade{position:fixed;inset:0;background:#0008;z-index:19;display:none}
.dash-root.drawer .shade{display:block}
.dash-root .dash-app{flex:1;min-width:0;display:flex;flex-direction:column}
.dash-root .app-main{width:100%;max-width:1400px;margin:0 auto;padding:12px 8px}
.dash-root .dash-header{background:#082f2e;color:#fff;padding:12px 22px 12px;--line:#3a6664}
.dash-root .dash-app > .dash-topbar{position:sticky;top:0;z-index:15}
.dash-root .bar{display:flex;align-items:center;gap:10px}
.dash-root .title{flex:1;min-width:0}
.dash-root .dash-header h1{font:700 27px/1.05 'Barlow Condensed',sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dash-root .title p{font-size:13px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dash-root .dash-btn{height:36px;min-width:36px;padding:0 10px;border:1px solid #ffffff30;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;gap:8px;position:relative;text-decoration:none;color:#fff;background:none;cursor:pointer;font:inherit;transition:background .2s,transform .15s}
.dash-root .dash-btn svg{width:18px;height:18px}
.dash-root .dash-btn:hover{background:#ffffff14}
.dash-root .dash-btn:active{transform:scale(.94)}
.dash-root .dash-btn select{background:none;border:0;color:#fff;font:inherit;padding:0;cursor:pointer}
.dash-root .dash-btn select option{color:#0d2b2b}
.dash-root .dash-btn kbd{font:13px Barlow,sans-serif;background:#ffffff1c;border-radius:5px;padding:1px 6px}
.dash-root .dash-btn .dot{position:absolute;top:-5px;right:-5px;background:var(--amber);color:#1d1400;border-radius:9px;font-size:11px;font-weight:600;padding:0 5px}
.dash-root .net{font-size:14px;display:flex;align-items:center;gap:6px;white-space:nowrap}
.dash-root .net::before{content:"";width:8px;height:8px;border-radius:50%;background:#5fe0c8}
.dash-root .net.off::before{background:var(--amber);box-shadow:0 0 0 4px #f0a02044}
.dash-root .sale{background:var(--amber);border-color:var(--amber);color:#1d1400;font-weight:600}
.dash-root .sale:hover{background:#ffb53d}
.dash-root .dash-menu{position:absolute;right:22px;top:64px;width:300px;max-width:calc(100vw - 32px);background:var(--card);color:var(--ink);border-radius:14px;padding:8px;box-shadow:0 18px 40px #0005;opacity:0;visibility:hidden;transform:translateY(-8px) scale(.97);transform-origin:top right;transition:.22s ${ease};z-index:30}
.dash-root .dash-menu.open{opacity:1;visibility:visible;transform:none}
.dash-root .dash-menu button{display:block;width:100%;text-align:left;padding:9px 10px;border-radius:8px;border:0;background:none;cursor:pointer;color:inherit;font:inherit}
.dash-root .dash-menu button:hover{background:#0f7c7826}
.dash-root .dash-menu button.urgent{box-shadow:inset 3px 0 #d8432f}
.dash-root .dash-menu button b{display:block;font-size:14px}
.dash-root .dash-menu button small{display:block;color:var(--mute);font-size:13px}
.dash-root .dash-menu p{padding:10px;color:var(--mute);font-size:14px}
.dash-root .dash-status{font-size:13px;color:#e1f0ef;padding:6px 8px}
.dash-root .burger,.dash-root .fold{display:none}
.dash-root :focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.dash-root .text-xs{font-size:14px}
.dash-root .text-sm{font-size:16px}
.dash-root .text-base{font-size:18px}
.dash-root .text-lg{font-size:20px}
.dash-root .text-xl{font-size:22px}
@media(max-width:1000px){.dash-root .net{display:none}}
@media(max-width:760px){
  .dash-root nav{position:fixed;transform:translateX(-100%);visibility:hidden;transition:transform .3s ${ease},visibility .3s}
  .dash-root.drawer nav{transform:none;visibility:visible}
  .dash-root .burger{display:inline-flex}
  .dash-root .fold,.dash-root .hide,.dash-root .dash-btn kbd{display:none}
  .dash-root .dash-header,.dash-root .dash-tabbar{padding:10px 12px 0}
  .dash-root .dash-menu{right:12px;top:56px}
}
@media(prefers-reduced-motion:reduce){.dash-root *{transition:none!important;animation:none!important}}
`

const dashboardShellStyles = `
.dash-root .dash-page *{margin:0}
.dash-root .dash-page h1,.dash-root .dash-page h2,.dash-root .dash-page .n{font-family:'Barlow Condensed',Barlow,sans-serif;font-weight:700;line-height:1.05}
.dash-root .dash-page h2{font-size:22px;margin-bottom:8px}
.dash-root .dash-page .row{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap}
.dash-root .dash-page button,.dash-root .dash-page input,.dash-root .dash-page select{font:inherit;color:inherit;background:none;border:1px solid var(--line);border-radius:6px;padding:6px 12px}
.dash-root .dash-page button{cursor:pointer}
.dash-root .dash-page .dash-btn,.dash-root .dash-page select.dash-btn{border:1px solid #ffffff30;border-radius:10px;padding:0 10px;height:36px}
.dash-root .dash-page select.dash-btn{display:inline-block}
.dash-root .dash-tabbar{background:#082f2e;color:#fff;padding:14px 22px 0;--line:#3a6664}
.dash-root .tabs{display:flex;align-items:flex-end}
.dash-root .tabs button{border:0;border-radius:8px 8px 0 0;padding:10px 18px;font-weight:600}
.dash-root .tabs .on{background:var(--bg);color:var(--ink)}
.dash-root .dash-page{max-width:1280px;margin:0 auto;padding:9px;width:100%}
.dash-root .dash-page .page{display:none;grid-template-columns:repeat(12,1fr);gap:14px}
.dash-root .dash-page .page.on{display:grid}
.dash-root .dash-page .c{grid-column:span 6;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;min-width:0;box-shadow:0 8px 24px -18px #0008}
.dash-root .dash-page .s3{grid-column:span 3}.dash-root .dash-page .s4{grid-column:span 4}.dash-root .dash-page .s5{grid-column:span 5}.dash-root .dash-page .s7{grid-column:span 7}.dash-root .dash-page .s8{grid-column:span 8}.dash-root .dash-page .s12{grid-column:span 12}
.dash-root .dash-page .hero{background:linear-gradient(135deg,#0f6f6b,#083c3a);color:#fff;border:0}
.dash-root .dash-page .bad{background:#a92d23;color:#fff;border:0}
.dash-root .dash-page .n{font-size:34px;font-variant-numeric:tabular-nums}.dash-root .dash-page .hero .n{font-size:68px}.dash-root .dash-page .big .n{font-size:52px}
.dash-root .dash-page small,.dash-root .dash-page .mute{color:var(--mute);font-size:14px}.dash-root .dash-page .hero small,.dash-root .dash-page .bad small{color:#e1f0ef}
.dash-root .dash-page .red{color:var(--red)}.dash-root .dash-page .green{color:var(--green)}
.dash-root .dash-page .b{display:grid;grid-template-columns:minmax(100px,1fr) 2fr 70px;gap:8px;align-items:center;margin-top:9px}
.dash-root .dash-page .b i{display:block;height:14px;border-radius:3px;background:var(--teal)}
.dash-root .dash-page svg{width:100%;height:auto;display:block}.dash-root .dash-page svg text{fill:var(--mute);font-size:12px}
.dash-root .dash-page .scroll{max-height:440px;overflow:auto}
.dash-root .dash-page table{width:100%;border-collapse:collapse;white-space:nowrap}
.dash-root .dash-page th,.dash-root .dash-page td{text-align:left;padding:8px;border-bottom:1px solid var(--line)}
.dash-root .dash-page th{position:sticky;top:0;background:var(--card);cursor:pointer}
.dash-root .dash-page .ctl{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:6px 0}
.dash-root .dash-page .ctl input{width:100%;border:0;padding:0;accent-color:var(--teal)}
.dash-root .dash-page .chip{padding:2px 9px;font-size:14px}.dash-root .dash-page .sel{background:var(--teal)!important;color:#fff}
.dash-root .dash-page .cols{display:flex;gap:5px;align-items:flex-end;height:250px;overflow-x:auto;margin-top:12px}
.dash-root .dash-page .cols button{flex:1;min-width:30px;height:100%;border:0;padding:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:13px}
.dash-root .dash-page .cols i{width:100%;background:var(--teal);border-radius:4px 4px 0 0}
.dash-root .dash-page .cols span{writing-mode:vertical-rl;height:62px;margin-top:4px}
.dash-root .dash-page .cols .sel i{background:var(--amber)}.dash-root .dash-page .cols .sel{background:none!important;color:var(--ink)}
.dash-root .dash-page .rv{display:grid;grid-template-columns:minmax(110px,1fr) 2fr 75px;gap:8px;align-items:center;width:100%;border:0;padding:3px;text-align:left}
.dash-root .dash-page .rv span:nth-child(2){display:flex;height:14px}.dash-root .dash-page .rv i{background:var(--teal)}.dash-root .dash-page .rv em{background:var(--green);opacity:.55}
.dash-root .dash-page .lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.dash-root .dash-page .lane{background:var(--bg);border-radius:10px;padding:10px;border-top:4px solid var(--u)}
.dash-root .dash-page .lane h3{font-size:16px;color:var(--u);margin:0 2px 8px}
.dash-root .dash-page .job{display:grid;grid-template-columns:76px minmax(0,1fr);gap:10px;align-items:center;background:var(--card);color:inherit;text-decoration:none;border:1px solid var(--line);border-radius:8px;padding:10px;margin-top:8px}
.dash-root .dash-page .job:hover{border-color:var(--u)}
.dash-root .dash-page .job .n{color:var(--u);text-align:center;font-size:30px}.dash-root .dash-page .job small{display:block}
.dash-root .dash-page .pips{display:flex;gap:3px;margin-top:6px}
.dash-root .dash-page .pips i{height:6px;flex:1;max-width:22px;border-radius:3px;background:var(--line)}
.dash-root .dash-page .pips .f{background:var(--u)}
@media(max-width:900px){.dash-root .dash-page .c{grid-column:span 12}.dash-root .dash-page .s3{grid-column:span 6}.dash-root .dash-page .hero .n{font-size:52px}.dash-root .dash-page .n{font-size:28px}.dash-root .dash-page .ctl{grid-template-columns:1fr}.dash-root .dash-page .lanes{grid-template-columns:1fr}.dash-root .dash-page{padding:7px}}
`

gsap.registerPlugin(useGSAP)

function readMini() {
  try {
    return localStorage.getItem("tms-mini") === "1" && window.innerWidth > 760
  } catch {
    return false
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const [logoutError, setLogoutError] = useState("")
  const [returnError, setReturnError] = useState("")
  const [commandOpen, setCommandOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [pendingOffline, setPendingOffline] = useState(getPendingCount)
  const [mini, setMini] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [filter, setFilter] = useState("")
  const [shutGroups, setShutGroups] = useState<string[]>([])
  const [alertsOpen, setAlertsOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const { activeBranch, branches, setActiveBranch } = useActiveBranch()
  const { theme, setTheme } = useTheme()
  const hasPlatformAccess = Boolean(meQuery.data?.user.is_platform_admin) || (meQuery.data?.platform_permissions.length ?? 0) > 0
  const isDashboard = location.pathname === "/app"
  const listRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMini(readMini())
  }, [])

  useEffect(() => {
    const title = navGroups.flatMap((group) => group.items).find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)))?.label
    document.title = `${title ?? "Workspace"} | TMS`
  }, [location.pathname])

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

  const toggleMini = useCallback(() => {
    setMini((current) => {
      const next = !current
      try {
        localStorage.setItem("tms-mini", next ? "1" : "")
      } catch {
        /* storage unavailable */
      }
      return next
    })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen(true)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault()
        toggleMini()
      }
      if (event.key === "Escape") {
        setAlertsOpen(false)
        setDrawer(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [toggleMini])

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

  const overviewQuery = useQuery({
    queryKey: ['dashboard-overview', activeBranch?.id],
    queryFn: async () => {
      if (!activeBranch) throw new Error('No active branch')
      return fetchDashboardOverview(activeBranch.id)
    },
    enabled: Boolean(activeBranch),
    retry: false,
    staleTime: 60_000,
  })

  const overview: OverviewResponse | undefined = overviewQuery.data

  const alerts = useMemo<AttentionItem[]>(() => {
    if (!overview) return []
    return [...overview.attention.do_today, ...overview.attention.this_week]
  }, [overview])

  const navBadges = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of alerts) {
      const amount = typeof item.count === 'number' && item.count > 0 ? item.count : 1
      counts.set(item.href, (counts.get(item.href) ?? 0) + amount)
    }
    return counts
  }, [alerts])

  const visibleGroups = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    if (!needle) return navGroups
    return navGroups
      .map((group) => ({ ...group, items: group.items.filter((item) => item.label.toLowerCase().includes(needle)) }))
      .filter((group) => group.items.length > 0)
  }, [filter])

  const movePill = useCallback(() => {
    const list = listRef.current
    const pill = pillRef.current
    if (!list || !pill) return
    const active = list.querySelector<HTMLElement>(".tz-item.on")
    if (!active || mini || !active.getClientRects().length) {
      pill.style.opacity = "0"
      return
    }
    const listRect = list.getBoundingClientRect()
    const rect = active.getBoundingClientRect()
    pill.style.opacity = "1"
    pill.style.height = `${rect.height}px`
    pill.style.transform = `translateY(${rect.top - listRect.top + list.scrollTop}px)`
  }, [mini])

  useEffect(() => {
    movePill()
    window.addEventListener("resize", movePill)
    const list = listRef.current
    list?.addEventListener("scroll", movePill, { passive: true })
    document.fonts?.ready.then(() => movePill()).catch(() => undefined)
    return () => {
      window.removeEventListener("resize", movePill)
      list?.removeEventListener("scroll", movePill)
    }
  }, [movePill, location.pathname, filter, shutGroups, drawer, alerts.length])

  useEffect(() => {
    if (!alertsOpen) return
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target?.closest(".dash-menu,.dash-alert-trigger")) setAlertsOpen(false)
    }
    document.addEventListener("click", onDocumentClick)
    return () => document.removeEventListener("click", onDocumentClick)
  }, [alertsOpen])

  const shellRef = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.tz-item', { x: -8, opacity: 0, duration: 0.3, stagger: 0.015, ease: 'power2.out', clearProps: 'all' })
        gsap.from('.bar > *', { y: -8, opacity: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'all' })
      })
    },
    { scope: shellRef },
  )

  const commandItems: CommandItem[] = [
    ...navGroups.flatMap((group) => group.items.map((item) => ({ label: item.label, href: item.to, group: group.label }))),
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

  const dashTheme = theme === 'dark' ? 'dark' : 'light'

  return (
    <>
      <style>{appChromeStyles}{isDashboard ? dashboardShellStyles : ""}</style>
      <div className={cn("dash-root", mini && "mini", drawer && "drawer")} data-theme={dashTheme} ref={shellRef}>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:border focus:bg-card focus:px-4 focus:py-2">
          Skip to main content
        </a>
        <div
          className="fixed inset-x-0 top-0 z-[60] h-1 bg-brand-signal transition-[width] duration-150 motion-reduce:transition-none"
          style={{ width: `${scrollProgress}%` }}
          aria-hidden="true"
        />
        <nav aria-label="Main">
          <div className="brand">
            <img className="logo" src="/tms-logo-transparent.png" alt="Taziva Motor Spares" />
          </div>
          <input
            className="find"
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter menu"
            aria-label="Filter menu"
          />
          <div className="tz-nav" ref={listRef}>
            <div className="pill" ref={pillRef} aria-hidden="true" />
            {visibleGroups.map((group) => {
              const shut = shutGroups.includes(group.label)
              return (
                <div key={group.label} className={cn("tz-group", shut && "shut")}>
                  <button
                    type="button"
                    aria-expanded={!shut}
                    onClick={() => setShutGroups((current) => (current.includes(group.label) ? current.filter((label) => label !== group.label) : [...current, group.label]))}
                  >
                    {group.label}
                    <ChevronDown aria-hidden="true" />
                  </button>
                  <div className="tz-list">
                    <div>
                      {group.items.map((item) => {
                        const Icon = item.icon
                        const badge = navBadges.get(item.to)
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            title={mini ? item.label : undefined}
                            onClick={() => setDrawer(false)}
                            className={({ isActive }) => cn("tz-item", isActive && "on")}
                          >
                            <Icon aria-hidden="true" />
                            <span>{item.label}</span>
                            {badge ? <i className="badge">{badge}</i> : null}
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
            {visibleGroups.length === 0 ? <p style={{ padding: "10px 12px", color: "#7fa5a3", fontSize: "13px" }}>No page matches. Try a shorter word.</p> : null}
          </div>
        </nav>
        <div className="shade" onClick={() => setDrawer(false)} aria-hidden="true" />
        <div className="dash-app">
          <header className="dash-header dash-topbar">
            <div className="bar">
              <button type="button" className="dash-btn burger" aria-label="Open menu" onClick={() => setDrawer(true)}>
                <Menu aria-hidden="true" />
              </button>
              <button type="button" className="dash-btn fold" aria-label="Collapse sidebar" title="Collapse sidebar (Ctrl+B)" onClick={toggleMini}>
                <PanelLeft aria-hidden="true" />
              </button>
              <div className="title" aria-hidden="true" />
              <span className={cn("net", !online && "off")} role="status">{online ? "Online" : "Offline"}</span>
              <Link to="/app/pos" className="dash-btn sale" onClick={() => setDrawer(false)}>
                + <span className="hide">New sale</span>
              </Link>
              <button type="button" className="dash-btn" onClick={() => setCommandOpen(true)} aria-label="Jump to a page">
                <Search aria-hidden="true" />
                <span className="hide">Jump to...</span>
                <kbd className="hide">Ctrl K</kbd>
              </button>
              <button
                type="button"
                className={cn("dash-btn", "dash-alert-trigger")}
                aria-label="Alerts"
                aria-expanded={alertsOpen}
                onClick={() => setAlertsOpen((open) => !open)}
              >
                <Bell aria-hidden="true" />
                {alerts.length > 0 ? <span className="dot">{alerts.length}</span> : null}
              </button>
              <button
                type="button"
                className="dash-btn"
                aria-label={`Display mode: ${THEME_OPTIONS.find((option) => option.value === theme)?.label ?? theme}. Switch display mode`}
                title="Switch display mode"
                onClick={() => {
                  const index = THEME_OPTIONS.findIndex((option) => option.value === theme)
                  setTheme(THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length].value)
                }}
              >
                <Moon aria-hidden="true" />
              </button>
              {branches.length > 1 && activeBranch ? (
                <select
                  aria-label="Active branch"
                  className="dash-btn hide"
                  value={activeBranch.id}
                  onChange={(event) => setActiveBranch(event.target.value)}
                >
                  {branches.map((option) => (
                    <option key={option.id} value={option.id}>{option.name}</option>
                  ))}
                </select>
              ) : null}
              <a className="dash-btn hide" href="/">Website <ExternalLink aria-hidden="true" /></a>
              {meQuery.data?.impersonation.active ? (
                <button type="button" className="dash-btn hide" disabled={returnMutation.isPending} onClick={() => { setReturnError(""); returnMutation.mutate() }}>
                  {returnMutation.isPending ? "Returning..." : "Back to platform"}
                </button>
              ) : null}
              <button type="button" className="dash-btn hide" disabled={logoutMutation.isPending} onClick={() => { setLogoutError(""); logoutMutation.mutate() }}>
                {logoutMutation.isPending ? "Signing out..." : "Sign out"}
              </button>
            </div>
            <div className={cn("dash-menu", alertsOpen && "open")} id="alerts">
              {alerts.length > 0 ? (
                alerts.map((alert) => (
                  <button
                    key={alert.key}
                    type="button"
                    className={cn(alert.lane === "do_today" && "urgent")}
                    onClick={() => {
                      setAlertsOpen(false)
                      navigate(alert.href)
                    }}
                  >
                    <b>{alert.title}</b>
                    <small>{alert.detail}</small>
                  </button>
                ))
              ) : (
                <p>{overviewQuery.isLoading ? "Loading alerts..." : "Nothing needs your attention right now."}</p>
              )}
            </div>
            {(logoutError || returnError) ? (
              <div role="alert" style={{ color: '#f4796a', padding: '6px 0', fontSize: '13px' }}>{logoutError || returnError}</div>
            ) : null}
            {meQuery.data?.impersonation.active ? (
              <div className="dash-status">Viewing {activeBranch?.name ?? "a branch workspace"} through platform access.</div>
            ) : null}
            {(!online || pendingOffline > 0) ? (
              <div className="dash-status" role="status">
                {online
                  ? `Syncing ${pendingOffline} offline operation${pendingOffline === 1 ? "" : "s"}...`
                  : `Offline mode — ${pendingOffline} operation${pendingOffline === 1 ? "" : "s"} saved on this device will sync when you reconnect.`}
              </div>
            ) : null}
          </header>
          {isDashboard ? children : <main id="main-content" tabIndex={-1} className="app-main animate-fade-up">{children}</main>}
        </div>
        <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />
      </div>
    </>
  )
}
