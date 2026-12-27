import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRight, Database, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { useMe } from "@/hooks/useMe"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import { fetchPlatformBranchReport, fetchPlatformBranches } from "@/lib/platform"

function formatMoney(minor: number | undefined, currency: string): string {
  if (minor === undefined) {
    return "—"
  }

  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

function statusVariant(status: string): "success" | "signal" | "neutral" {
  if (status === "active") return "success"
  if (status === "suspended") return "signal"
  return "neutral"
}

export default function PlatformLandingPage() {
  const queryClient = useQueryClient()
  const { data: me } = useMe()
  const isAdmin = Boolean(me?.user.is_platform_admin)
  const canViewBranches = isAdmin || (me?.platform_permissions.includes("platform.branches.view") ?? false)
  const canViewAudit = isAdmin || (me?.platform_permissions.includes("platform.audit.view") ?? false)
  const canViewReports = isAdmin || (me?.platform_permissions.includes("platform.reports.view") ?? false)
  const canManageDemoData = isAdmin || (me?.platform_permissions.includes("platform.settings.manage") ?? false)

  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false)
  const [demoFeedback, setDemoFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null)

  const branchesQuery = useQuery({
    queryKey: ["platform", "branches"],
    queryFn: fetchPlatformBranches,
    enabled: canViewBranches,
  })

  const platformId = branchesQuery.data?.[0]?.platform_id
  const reportQuery = useQuery({
    queryKey: ["platform", "branch-report", platformId],
    queryFn: () => fetchPlatformBranchReport(platformId ?? ""),
    enabled: canViewReports && Boolean(platformId),
  })

  const branches = branchesQuery.data ?? []
  const activeCount = branches.filter((branch) => branch.status === "active").length
  const currency = reportQuery.data?.overall.currency_codes[0] ?? "USD"
  const firstName = me?.user.name?.split(" ")[0] ?? "admin"

  const refreshAfterDemoChange = () => {
    void queryClient.invalidateQueries()
  }

  const seedDemoMutation = useMutation({
    mutationFn: () => api.post("/api/demo/seed"),
    onSuccess: (response) => {
      setDemoFeedback({ type: "success", message: response.data.message || "System demo data seeded." })
      refreshAfterDemoChange()
    },
    onError: (error: unknown) => setDemoFeedback({ type: "error", message: apiErrorMessage(error, "Could not seed system demo data.") }),
  })

  const wipeDemoMutation = useMutation({
    mutationFn: () => api.post("/api/demo/wipe"),
    onSuccess: (response) => {
      setDemoFeedback({ type: "success", message: response.data.message || "System demo data wiped." })
      setConfirmWipeOpen(false)
      refreshAfterDemoChange()
    },
    onError: (error: unknown) => setDemoFeedback({ type: "error", message: apiErrorMessage(error, "Could not wipe system demo data.") }),
  })

  const demoSeeded = branches.some((branch) => branch.demo_seeded)
  const demoPending = seedDemoMutation.isPending || wipeDemoMutation.isPending

  const actions = [
    {
      title: "Branches and analytics",
      description: "Manage lifecycle, compare branch finances and open any active workspace.",
      to: "/platform/branches",
      linkLabel: "Open branch console",
      visible: canViewBranches,
    },
    {
      title: "Portfolio forecasting",
      description: "Compare backtested revenue models, branch accuracy and currency-group forecasts.",
      to: "/platform/analytics",
      linkLabel: "Open forecasting",
      visible: canViewReports,
    },
    {
      title: "Public website",
      description: "Prepare images, edit shared copy and publish approved public pages.",
      to: "/platform/content",
      linkLabel: "Open content studio",
      visible: true,
    },
    {
      title: "Audit log",
      description: "Review platform-level and cross-branch activity recorded by the system.",
      to: "/platform/audit",
      linkLabel: "Open audit log",
      visible: canViewAudit,
    },
  ].filter((action) => action.visible)

  return (
    <div className="min-h-screen bg-brand-surface p-3 md:p-5">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="animate-fade-up relative overflow-hidden rounded-2xl border border-white/10 bg-brand-ink text-white shadow-editorial">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-signal" aria-hidden="true" />
          <PageHeader
            className="border-b-0 px-6 py-7 text-white sm:px-8"
            eyebrow="Platform console"
            title={`Welcome back, ${firstName}.`}
            description="One place to monitor every branch, manage the public storefront and review platform activity. Branch isolation stays enforced while you work."
            actions={
              <>
                <Link
                  to="/platform/branches"
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-green px-4 text-sm font-bold text-brand-green-ink transition-colors hover:bg-brand-green-deep hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
                >
                  Branch console
                </Link>
                {canViewReports ? (
                  <Link
                    to="/platform/analytics"
                    className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-4 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
                  >
                    Forecasting
                  </Link>
                ) : null}
                <Link
                  to="/platform/content"
                  className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-4 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
                >
                  Content studio
                </Link>
              </>
            }
          />
        </section>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total branches" value={canViewBranches ? String(branches.length) : "—"} />
          <StatCard label="Active branches" value={canViewBranches ? String(activeCount) : "—"} tone="accent" />
          <StatCard label="Invoiced revenue" value={formatMoney(reportQuery.data?.overall.invoiced_revenue_minor, currency)} />
          <StatCard label="Cash position" value={formatMoney(reportQuery.data?.overall.cash_position_minor, currency)} tone="signal" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {actions.map((action) => (
            <article key={action.title} className="hairline-card flex flex-col rounded-xl p-6">
              <h2 className="font-display text-2xl font-bold text-brand-ink">{action.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-muted">{action.description}</p>
              <Link
                to={action.to}
                className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-lg bg-brand-ink px-4 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                {action.linkLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>

        {canManageDemoData ? (
          <section className="hairline-card rounded-xl p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-green/15 text-brand-green-deep" aria-hidden="true">
                  <Database className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="section-title">System demo data</h2>
                    <Badge variant={demoSeeded ? "success" : "neutral"}>{demoSeeded ? "Seeded" : "Not seeded"}</Badge>
                  </div>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-brand-muted">
                    Seed or wipe demo data for the whole system at once. When no branches exist, seeding creates the two demo branches (Rusape and Mutare); otherwise it populates every registered branch with demo data, catalogue and product images. Wiping clears demo data across all branches and removes any demo-created branches.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 gap-2"
                  disabled={demoPending}
                  onClick={() => setConfirmWipeOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Wipe demo data
                </Button>
                <Button
                  type="button"
                  className="min-h-11 gap-2 bg-brand-green-deep text-white hover:bg-brand-green-deep/90"
                  disabled={demoPending}
                  onClick={() => {
                    setDemoFeedback(null)
                    seedDemoMutation.mutate()
                  }}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  {seedDemoMutation.isPending ? "Seeding..." : "Seed demo data"}
                </Button>
              </div>
            </div>
            {demoFeedback ? (
              <div
                role={demoFeedback.type === "error" ? "alert" : "status"}
                className={`mt-4 rounded-lg px-4 py-3 text-sm font-semibold ${demoFeedback.type === "error" ? "bg-destructive/10 text-destructive" : "bg-brand-green/10 text-brand-green-deep"}`}
              >
                {demoFeedback.message}
              </div>
            ) : null}
          </section>
        ) : null}

        {canViewBranches ? (
          <section className="hairline-card rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line px-6 py-5">
              <h2 className="section-title">Branch snapshot</h2>
              <Link to="/platform/branches" className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-bold text-brand-signal-deep hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="px-6 py-2">
              {branches.length === 0 ? (
                <p className="py-6 text-sm text-brand-muted">No branches registered yet.</p>
              ) : (
                <ul className="divide-y divide-brand-line">
                  {branches.slice(0, 4).map((branch) => {
                    const finance = reportQuery.data?.data.find((row) => row.branch_id === branch.id)
                    return (
                      <li key={branch.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-bold text-brand-ink">{branch.name}</p>
                          <p className="text-xs text-brand-muted">{branch.code} · {branch.currency_code}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={statusVariant(branch.status)}>{branch.status}</Badge>
                          <span className="text-sm font-bold text-brand-ink">{formatMoney(finance?.invoiced_revenue_minor, branch.currency_code)}</span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        ) : null}

        <ConfirmDialog
          open={confirmWipeOpen}
          onOpenChange={setConfirmWipeOpen}
          title="Wipe system demo data?"
          description="This clears demo business data across every branch and removes branches that were created by demo seeding. Your platform administrator login and manually created branches stay intact."
          confirmLabel="Wipe demo data"
          destructive
          pending={wipeDemoMutation.isPending}
          onConfirm={() => {
            setDemoFeedback(null)
            wipeDemoMutation.mutate()
          }}
        />
      </div>
    </div>
  )
}
