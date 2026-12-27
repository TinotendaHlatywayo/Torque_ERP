import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { ExternalLink, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { useLocale } from "@/contexts/LocaleContext"
import { useTheme, type Theme } from "@/contexts/ThemeContext"
import { useMe } from "@/hooks/useMe"
import { usePageMeta } from "@/hooks/usePageMeta"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import { cn } from "@/lib/utils"

const platformNavItems = [
  { to: "/platform", label: "Overview", end: true },
  { to: "/platform/branches", label: "Branches", end: false },
  { to: "/platform/analytics", label: "Analytics", end: false },
  { to: "/platform/content", label: "Content studio", end: false },
  { to: "/platform/audit", label: "Audit log", end: false },
]

const platformTitles: Record<string, string> = {
  "/platform": "Platform console | TMS",
  "/platform/branches": "Branches | TMS",
  "/platform/analytics": "Analytics | TMS",
  "/platform/content": "Content studio | TMS",
  "/platform/audit": "Audit log | TMS",
}

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "solarized", label: "Solarised" },
]

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors duration-200",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2",
    isActive
      ? "bg-brand-ink text-white shadow-sm"
      : "text-brand-muted hover:bg-brand-surface hover:text-brand-ink",
  )
}

export function PlatformShell() {
  const { t } = useLocale()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const { theme, setTheme } = useTheme()
  const [logoutError, setLogoutError] = useState("")

  usePageMeta(platformTitles[location.pathname] ?? "Platform console | TMS", "Taziva Motor Spares platform console for branch, analytics, and public website management.")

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

  const isAdmin = Boolean(meQuery.data?.user.is_platform_admin)
  const permissions = meQuery.data?.platform_permissions ?? []
  const visibleNavItems = platformNavItems.filter((item) => {
    if (item.to === "/platform" || item.to === "/platform/branches") return isAdmin || permissions.includes("platform.branches.view")
    if (item.to === "/platform/analytics") return isAdmin || permissions.includes("platform.reports.view")
    if (item.to === "/platform/content") return isAdmin || permissions.includes("platform.content.manage")
    if (item.to === "/platform/audit") return isAdmin || permissions.includes("platform.audit.view")
    return true
  })

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-brand-line bg-card/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/platform" className="inline-flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              <img src="/tms-logo-transparent.png" alt="Taziva Motor Spares" className="h-14 w-auto max-w-[190px] object-contain" />
            </Link>
            <span className="hidden h-8 w-px bg-brand-line lg:block" aria-hidden="true" />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Platform navigation">
              {visibleNavItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select id="platform-theme-select" value={theme} onChange={(event) => setTheme(event.target.value as Theme)} aria-label="Display mode" className="h-11 w-36">
              {THEME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </Select>
            <Link to="/app" className="hidden min-h-11 items-center rounded-md px-3 text-sm font-bold text-brand-muted transition-colors hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal sm:inline-flex">
              {t("Workspace")}
            </Link>
            <Link to="/" className="hidden min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-muted transition-colors hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal md:inline-flex">
              Website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <div className="flex items-center gap-3 border-l border-brand-line pl-3 sm:pl-4">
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
        <nav className="flex gap-1 overflow-x-auto border-t border-brand-line px-3 py-2 lg:hidden" aria-label="Platform navigation">
          {visibleNavItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        {logoutError ? (
          <div role="alert" className="mx-auto max-w-[1800px] px-4 pb-3 text-sm font-bold text-destructive sm:px-6">
            {logoutError}
          </div>
        ) : null}
      </header>
      <Outlet />
    </div>
  )
}
