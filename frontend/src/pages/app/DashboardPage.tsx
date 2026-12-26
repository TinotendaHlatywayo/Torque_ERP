import { Suspense, lazy, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { EmptyState, ErrorState, LoadingState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { StatCard } from '@/components/ui/stat-card'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/ui/Reveal'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'
import type { DashboardV2Response } from '@/lib/dashboard'

const IntelligenceCharts = lazy(async () => {
  const module = await import('@/components/ui/IntelligenceCharts')
  return { default: module.IntelligenceCharts }
})

export default function DashboardPage() {
  const queryClient = useQueryClient()
  const [isProcessing, setIsProcessing] = useState(false)
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false)

  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id
  const canViewReports = branch?.permissions.includes('branch.reports.view') ?? false
  const canViewFinance = branch?.permissions.includes('branch.finance.view') ?? false
  const canViewInventory = branch?.permissions.includes('branch.inventory.view') ?? false
  const canManageDemoData = meQuery.data?.platform_permissions.includes('platform.settings.manage') ?? false

  const metricsQuery = useQuery({
    queryKey: ['dashboard-v2', branchId],
    queryFn: async () => {
      const response = await api.get<DashboardV2Response>(`/api/branches/${branchId}/dashboard/v2`)
      return response.data.data
    },
    enabled: Boolean(branchId && (canViewFinance || canViewInventory)),
  })

  const invalidateBranchData = async () => {
    if (!branchId) return
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['catalogue', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['stock-products', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['pos-products', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['customers', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['stock-levels', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['stock-movements', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['catalogue-search', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['sales', branchId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-v2', branchId] }),
    ])
  }

  const handleSeedDemoData = async () => {
    if (!branchId || !canManageDemoData) return
    setIsProcessing(true)
    try {
      const response = await api.post(`/api/branches/${branchId}/demo/seed`)
      toast.success('Demo data seeded', { description: response.data.message || undefined })
      await invalidateBranchData()
    } catch (error: unknown) {
      toast.error('Demo seed failed', { description: apiErrorMessage(error) })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleWipeDemoData = async () => {
    if (!branchId || !canManageDemoData) return
    setIsProcessing(true)
    try {
      const response = await api.post(`/api/branches/${branchId}/demo/wipe`)
      toast.success('Demo data wiped', { description: response.data.message || undefined })
      setConfirmWipeOpen(false)
      await invalidateBranchData()
    } catch (error: unknown) {
      toast.error('Demo wipe failed', { description: apiErrorMessage(error) })
    } finally {
      setIsProcessing(false)
    }
  }

  if (!meQuery.data) {
    return (
      <AppShell>
        <LoadingState text="Loading branch access..." />
      </AppShell>
    )
  }

  if (!branch) {
    return (
      <AppShell>
        <PermissionDeniedState
          title="No branch membership"
          description="Your account is active but is not assigned to a branch. Ask a platform administrator for access."
        />
      </AppShell>
    )
  }

  const dashboardData = metricsQuery.data ?? null
  const metrics = dashboardData?.finance_metrics ?? null
  const reorderSuggestions = dashboardData?.inventory_intelligence?.reorder?.suggestions ?? []
  const topReorder = [...reorderSuggestions]
    .sort((a, b) => {
      if (a.needs_reorder !== b.needs_reorder) return a.needs_reorder ? -1 : 1
      return b.suggested_order_units - a.suggested_order_units
    })
    .slice(0, 5)
  const money = (minor: number) => {
    const code = metrics?.currency_code ?? 'USD'
    const value = Math.abs(minor) / 100
    const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const sign = minor < 0 ? '-' : ''
    const upper = code.trim().toUpperCase()
    return !upper || upper === 'USD' || upper === '$' ? `${sign}$${formatted}` : `${sign}${upper} ${formatted}`
  }
  const metricCards = metrics
    ? [
        { label: 'Money in', value: money(metrics.money_in_minor), to: '/app/analytics', detail: 'Cash received · View analytics' },
        { label: 'Money out', value: money(metrics.money_out_minor), to: '/app/analytics', detail: 'Cash paid out · View analytics' },
        { label: 'Invoiced revenue', value: money(metrics.invoiced_revenue_minor), to: '/app/sales', detail: 'Sales invoiced · View sales' },
        { label: 'Money owed to us', value: money(metrics.money_owed_to_us_minor), to: '/app/customers', detail: 'Outstanding receivables · View customers' },
        { label: 'Bills to pay', value: money(metrics.bills_to_pay_minor), to: '/app/analytics', detail: 'Outstanding payables · View analytics' },
        { label: 'Cash position', value: money(metrics.cash_position_minor), to: '/app/analytics', detail: 'Cash on hand · View analytics' },
        { label: 'Inventory value', value: money(metrics.inventory_value_minor), to: '/app/inventory-intelligence', detail: 'Stock on hand · View inventory' },
        { label: 'Profit basis', value: money(metrics.profit_basis_minor), to: '/app/analytics', detail: 'Revenue minus expenses · View analytics' },
      ].filter((card) => (card.to === '/app/inventory-intelligence' ? canViewInventory : true))
    : []

  return (
    <AppShell>
      <div className="space-y-8 pb-12">
        <Reveal>
          <div className="rounded-3xl border border-brand-line/70 bg-card p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-green">Live operations</p>
                <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">Workspace overview</h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                  Real-time performance for <span className="font-semibold text-foreground">{branch.name}</span>. Track sales, stock, and cash at a glance.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live data
                  </span>
                  <span className="inline-flex items-center rounded-full border border-brand-line bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground">{branch.code}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {canManageDemoData ? (
                  <>
                    <Button variant="outline" className="min-h-11 rounded-xl" onClick={() => setConfirmWipeOpen(true)} disabled={isProcessing}>Wipe demo data</Button>
                    <Button className="min-h-11 rounded-xl bg-brand-green text-white hover:bg-brand-green-deep" onClick={() => void handleSeedDemoData()} disabled={isProcessing}>Seed demo data</Button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </Reveal>

        {!canViewFinance && !canViewInventory ? (
          <PermissionDeniedState description="Your role does not include permission to view finance or inventory metrics." />
        ) : null}

        {canViewFinance || canViewInventory ? metricsQuery.isLoading ? <LoadingState text="Loading metrics..." /> : null : null}
        {canViewFinance || canViewInventory ? metricsQuery.isError ? (
          <ErrorState
            title="Metrics could not be loaded"
            description={apiErrorMessage(metricsQuery.error)}
            retry={() => void metricsQuery.refetch()}
          />
        ) : null : null}

        {canViewFinance && metrics ? (
          <Reveal delay={80}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {metricCards.map((card) => (
                <StatCard key={card.label} label={card.label} value={card.value} detail={card.detail} to={card.to} />
              ))}
            </div>
          </Reveal>
        ) : null}

        {dashboardData?.inventory_intelligence?.reorder ? (
          <Reveal delay={120}>
            <div className="rounded-3xl border border-brand-line/70 bg-card p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-green">Inventory intelligence</p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">Top items to reorder</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {dashboardData?.inventory_intelligence?.reorder?.needs_reorder_count ?? 0} item(s) need reordering.
                  </p>
                </div>
                <Link
                  to="/app/inventory-intelligence"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-line bg-background px-4 text-sm font-semibold text-brand-ink shadow-sm transition-colors hover:border-brand-green/40 hover:text-brand-green"
                >
                  View all <span aria-hidden="true">→</span>
                </Link>
              </div>
              {topReorder.length > 0 ? (
                <div className="mt-4 divide-y divide-brand-line/70">
                  {topReorder.map((suggestion) => (
                    <div key={suggestion.product_id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-brand-ink">{suggestion.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {suggestion.sku} · available {suggestion.quantity_on_hand} · suggested order {suggestion.suggested_order_units}
                        </p>
                      </div>
                      <span className="rounded-full border border-brand-line bg-background px-3 py-1 text-xs font-semibold text-brand-muted">
                        {suggestion.urgency}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </Reveal>
        ) : null}

        {metricsQuery.data ? (
          <Suspense fallback={<LoadingState text="Loading charts..." />}>
            <IntelligenceCharts data={metricsQuery.data} />
          </Suspense>
        ) : null}

        {!canViewReports && !canViewFinance && !canViewInventory ? (
          <EmptyState title="No report access" description="Your role does not include report, finance or inventory permissions." />
        ) : null}

        <ConfirmDialog
          open={confirmWipeOpen}
          onOpenChange={setConfirmWipeOpen}
          title="Wipe demo data?"
          description="This clears demo business data, including the demo destination branch. Your main branch, admin login and audit history remain."
          confirmLabel="Wipe demo data"
          destructive
          pending={isProcessing}
          onConfirm={() => void handleWipeDemoData()}
        />
      </div>
    </AppShell>
  )
}
