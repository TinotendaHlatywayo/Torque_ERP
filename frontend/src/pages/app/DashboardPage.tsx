import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { AppShell } from '@/components/layout/AppShell'
import { LoadingState, ErrorState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { useActiveBranch } from '@/hooks/useActiveBranch'
import { fetchDashboardOverview, type AttentionItem } from '@/lib/dashboardOverview'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'

type SalesItem = {
  product_id: string
  sku: string
  name: string
  category: string | null
  units: number
  revenue_minor: number | null
  profit_minor: number | null
  quantity_available: number | null
}

type SalesResponse = {
  days: number
  limit: number
  capabilities: { finance: boolean }
  items: SalesItem[]
  daily_sales: { date: string; revenue_minor: number }[]
  payment_mix: { method: string; label: string; currency_code: string; amount_minor: number; payments_count: number; is_base_currency: boolean; percent: number }[]
  vehicles: { vehicle: string; asks: number }[]
  missed_sales: { part: string; asks: number }[]
  profit_unavailable_products: number
}

type InventoryResponse = {
  as_of: string
  selling: { sold_products: number; tracked_products: number; percent: number; reorder_point_days: number }
  category_units: { category: string; units: number }[]
  recent_products: { product_id: string; sku: string; name: string; available: number; sold_30_days: number; days_of_stock: number; status: string }[]
}

const money = (minor: number | null | undefined) => {
  if (minor === null || minor === undefined) return '—'
  const sign = minor < 0 ? '-' : ''
  return sign + '$' + (Math.abs(minor) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const shortDate = (iso: string | null | undefined) => {
  if (!iso) return null
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return iso
  const label = new Date(Date.UTC(year, month - 1, day)).toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return `${label} ${year}`
}

const ratioPercent = (numerator: number, denominator: number) =>
  denominator > 0 ? ((numerator / denominator) * 100).toFixed(2) : '0.00'

const metricValue = (item: SalesItem, mode: 'rev' | 'pro') =>
  mode === 'rev' ? item.revenue_minor : item.profit_minor

function BarList({ rows, tint }: { rows: { label: string; value: number; display: string }[]; tint?: string }) {
  const max = Math.max(...rows.map((row) => row.value), 1)
  if (rows.length === 0) {
    return <small>Nothing to show yet.</small>
  }
  return (
    <div>
      {rows.map((row) => (
        <div key={row.label} className="b">
          <span>{row.label}</span>
          <span><i style={{ width: `${(row.value / max) * 100}%`, background: tint }} /></span>
          <b>{row.display}</b>
        </div>
      ))}
    </div>
  )
}

gsap.registerPlugin(useGSAP)

const moneyPattern = /^-?\$[\d,]+\.\d{2}$/

function countUpMoney(element: HTMLElement) {
  const finalText = element.textContent ?? ''
  if (!moneyPattern.test(finalText.trim())) return
  const negative = finalText.trim().startsWith('-')
  const digits = finalText.replace(/[^0-9.]/g, '')
  const target = Number(digits)
  if (!Number.isFinite(target) || target === 0) return
  const decimals = (digits.split('.')[1] ?? '').length
  const state = { value: 0 }
  gsap.to(state, {
    value: target,
    duration: 0.7,
    ease: 'power1.out',
    onUpdate: () => {
      const body = state.value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      element.textContent = `${negative && state.value > 0 ? '-' : ''}$${body}`
    },
    onComplete: () => {
      element.textContent = finalText
    },
  })
}

export default function DashboardPage() {
  const { activeBranch } = useActiveBranch()
  const branchId = activeBranch?.id
  const fallbackFinance = activeBranch?.permissions.includes('branch.finance.view') ?? false
  const fallbackInventory = activeBranch?.permissions.includes('branch.inventory.view') ?? false

  const [activeTab, setActiveTab] = useState(0)
  const [cashAdj, setCashAdj] = useState(0)
  const [onlyInvoiced, setOnlyInvoiced] = useState(false)
  const [topCount, setTopCount] = useState(15)
  const [topDays, setTopDays] = useState(30)
  const [topMode, setTopMode] = useState<'rev' | 'pro'>('rev')
  const [selectedColIndex, setSelectedColIndex] = useState(0)
  const [productSearch, setProductSearch] = useState('')
  const [sortKey, setSortKey] = useState<'c' | 'n' | 'a' | 's' | 'd'>('d')
  const [sortDir, setSortDir] = useState<1 | -1>(1)
  const [hoverDay, setHoverDay] = useState<number | null>(null)
  const [hoverBar, setHoverBar] = useState<string | null>(null)
  const [showWorking, setShowWorking] = useState(false)
  const rootRef = useRef<HTMLElement | null>(null)

  const overviewQuery = useQuery({
    queryKey: ['dashboard-overview', branchId],
    queryFn: async () => {
      if (!branchId) throw new Error('No active branch')
      return fetchDashboardOverview(branchId)
    },
    enabled: Boolean(branchId),
    retry: false,
    staleTime: 60_000,
  })

  const overview = overviewQuery.data ?? null
  const canViewFinance = overview?.capabilities.finance ?? fallbackFinance
  const canViewInventory = overview?.capabilities.inventory ?? fallbackInventory
  const effectiveTab = activeTab === 2 && !canViewInventory ? 0 : activeTab

  const salesQuery = useQuery({
    queryKey: ['dashboard-sales', branchId, topDays, topCount],
    queryFn: async () => {
      const response = await api.get<{ data: SalesResponse }>(`/api/branches/${branchId}/dashboard/sales`, {
        params: { days: topDays, limit: topCount },
      })
      return response.data.data
    },
    enabled: Boolean(branchId && effectiveTab === 1),
  })

  const inventoryQuery = useQuery({
    queryKey: ['dashboard-inventory', branchId],
    queryFn: async () => {
      const response = await api.get<{ data: InventoryResponse }>(`/api/branches/${branchId}/dashboard/inventory`)
      return response.data.data
    },
    enabled: Boolean(branchId && canViewInventory && effectiveTab === 2),
  })

  const forecastData = canViewFinance ? (overviewQuery.data?.cash_forecast ?? null) : null
  const series = forecastData?.series ?? []
  const startCashMinor = series[0]?.projected_cash_minor ?? forecastData?.beginning_cash_minor ?? 0
  const dailyInflowMinor = onlyInvoiced
    ? (forecastData?.average_daily_invoiced_revenue_minor ?? 0)
    : (forecastData?.average_daily_inflow_minor ?? 0)
  const dailyNetMinor = (dailyInflowMinor - (forecastData?.average_daily_outflow_minor ?? 0)) * (1 + cashAdj / 100)
  const adjustedSeries = useMemo(
    () => Array.from({ length: Math.max(series.length, 31) }, (_, d) => startCashMinor + dailyNetMinor * d),
    [series.length, startCashMinor, dailyNetMinor],
  )

  const orderedSalesItems = useMemo(
    () => [...(salesQuery.data?.items ?? [])].sort((a, b) => b.units - a.units || a.sku.localeCompare(b.sku)),
    [salesQuery.data?.items],
  )
  const topEarners = useMemo(
    () => [...(salesQuery.data?.items ?? [])].sort((a, b) => (metricValue(b, topMode) ?? -1) - (metricValue(a, topMode) ?? -1) || a.sku.localeCompare(b.sku)),
    [salesQuery.data?.items, topMode],
  )
  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase()
    return (inventoryQuery.data?.recent_products ?? [])
      .filter((item) => `${item.sku} ${item.name}`.toLowerCase().includes(query))
      .sort((a, b) => {
        const keyA = sortKey === 'c' ? a.sku : sortKey === 'n' ? a.name : sortKey === 'a' ? a.available : sortKey === 's' ? a.sold_30_days : a.days_of_stock
        const keyB = sortKey === 'c' ? b.sku : sortKey === 'n' ? b.name : sortKey === 'a' ? b.available : sortKey === 's' ? b.sold_30_days : b.days_of_stock
        if (keyA < keyB) return -sortDir
        if (keyA > keyB) return sortDir
        return 0
      })
  }, [inventoryQuery.data?.recent_products, productSearch, sortKey, sortDir])

  const introReady = Boolean(overview)

  useGSAP(
    () => {
      if (!introReady) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(rootRef)
        gsap.from(q('.page.on .c'), { y: 20, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', clearProps: 'all' })
        gsap.from(q('.b i'), { scaleX: 0, transformOrigin: 'left center', duration: 0.7, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' })
        gsap.from(q('[data-animate="bar"]'), { scaleX: 0, transformOrigin: 'left center', duration: 0.8, ease: 'power3.out', clearProps: 'transform' })
        gsap.from(q('.cols i'), { scaleY: 0, transformOrigin: '50% 100%', duration: 0.6, stagger: 0.02, ease: 'power2.out', clearProps: 'transform' })
        gsap.from(q('[data-animate="bridge"] rect'), { scaleY: 0, transformOrigin: '50% 100%', duration: 0.7, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' })
        q('.n').forEach((element) => countUpMoney(element))
      })
    },
    { scope: rootRef, dependencies: [introReady], revertOnUpdate: true },
  )

  if (!overviewQuery.data && overviewQuery.isLoading) {
    return (
      <AppShell>
        <main id="main-content" className="dash-page"><LoadingState text="Loading command centre..." /></main>
      </AppShell>
    )
  }

  if (overviewQuery.isError) {
    return (
      <AppShell>
        <main id="main-content" className="dash-page"><ErrorState title="Could not load command centre" description={apiErrorMessage(overviewQuery.error)} retry={() => void overviewQuery.refetch()} /></main>
      </AppShell>
    )
  }

  if (!activeBranch) {
    return (
      <AppShell>
        <main id="main-content" className="dash-page"><PermissionDeniedState title="No branch membership" description="Your account is active but is not assigned to a branch. Ask a platform administrator for access." /></main>
      </AppShell>
    )
  }

  if (!overview) {
    return (
      <AppShell>
        <main id="main-content" className="dash-page"><LoadingState text="Loading command centre..." /></main>
      </AppShell>
    )
  }

  const metrics = canViewFinance ? overview.finance_metrics : null
  const forecast = canViewFinance ? overview.cash_forecast : null

  const cashOnHand = metrics?.cash_position_minor ?? 0
  const openingBalance = metrics?.opening_balance_minor ?? 0
  const billsDue = forecast?.known_bills_due_minor ?? 0
  const invoicedSales = metrics?.invoiced_revenue_monthly_minor ?? 0
  const bridgeRevenue = metrics?.invoiced_revenue_monthly_minor ?? 0
  const bridgeCogs = metrics?.monthly_cogs_minor ?? 0
  const bridgeExpenses = metrics?.monthly_expenses_incurred_minor ?? 0
  const profitBasis = metrics?.monthly_profit_minor ?? bridgeRevenue - bridgeCogs - bridgeExpenses
  const cogsComplete = metrics?.monthly_cogs_complete ?? true
  const isLoss = profitBasis < 0
  const moneyIn = metrics?.money_in_minor ?? 0
  const moneyOut = metrics?.money_out_minor ?? 0
  const moneyInFrom = shortDate(metrics?.money_flow_period_from)
  const moneyInTo = shortDate(metrics?.money_flow_period_to)
  const moneyPeriod = moneyInFrom && moneyInTo ? `Since opening · ${moneyInFrom} → ${moneyInTo}` : 'Since opening'
  const stockValue = metrics?.inventory_value_minor ?? 0
  const stockCostValue = metrics?.inventory_value_at_cost_minor ?? 0
  const stockTracked = metrics?.stock_products_tracked ?? overview.tracked_product_count
  const stockWithCost = metrics?.stock_products_with_cost ?? 0
  const salesVsStock = ratioPercent(bridgeRevenue, stockValue)
  const customersOwe = metrics?.money_owed_to_us_minor ?? 0
  const target = metrics?.monthly_sales_target_minor ?? null
  const targetPercent = metrics?.monthly_sales_target_progress_percent ?? null
  const periodLabel = metrics?.monthly_window_label ?? 'this month'
  const breakdown = forecast?.breakdown ?? null

  const endDayValue = adjustedSeries[30] ?? startCashMinor
  const maxY = Math.max(
    1600000,
    Math.ceil((Math.max(...adjustedSeries, forecast?.cash_target_minor ?? 0) * 1.1) / 500000) * 500000,
  )
  const X = (d: number) => 45 + d * 18
  const Y = (v: number) => 190 - (v / maxY) * 180
  const polylinePoints = adjustedSeries.map((v, d) => `${X(d)},${Y(v)}`).join(' ')
  const activeHoverDay = hoverDay ?? 30
  const activeHoverValue = adjustedSeries[activeHoverDay] ?? endDayValue

  const sales = salesQuery.data ?? null
  const selectedSalesItem = orderedSalesItems[Math.min(selectedColIndex, Math.max(orderedSalesItems.length - 1, 0))] ?? null
  const topEarnersTotal = topEarners.reduce((sum, item) => sum + (metricValue(item, topMode) ?? 0), 0)
  const topEarnersMax = Math.max(...topEarners.map((item) => metricValue(item, topMode) ?? 0), 1)
  const dailySalesMax = Math.max(...(sales?.daily_sales ?? []).map((day) => day.revenue_minor), 1)

  const inventory = inventoryQuery.data ?? null

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) {
      setSortDir((dir) => (dir === 1 ? -1 : 1))
    } else {
      setSortKey(key)
      setSortDir(1)
    }
  }

  const lanes: { title: string; color: string; items: AttentionItem[] }[] = [
    { title: 'Do today', color: 'var(--red)', items: overview.attention.do_today },
    { title: 'This week', color: 'var(--amber)', items: overview.attention.this_week },
    { title: 'On track', color: 'var(--green)', items: overview.attention.on_track },
  ]

  return (
    <AppShell>
      <div className="dash-tabbar">
        <div className="tabs" style={{ marginTop: '12px' }} role="tablist" aria-label="Dashboard sections">
          {[
            { label: 'Overview', index: 0 },
            { label: 'Sales and demand', index: 1 },
            ...(canViewInventory ? [{ label: 'Inventory', index: 2 }] : []),
          ].map((tab) => (
            <button
              key={tab.index}
              type="button"
              role="tab"
              aria-selected={effectiveTab === tab.index}
              className={effectiveTab === tab.index ? 'on' : ''}
              onClick={() => setActiveTab(tab.index)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <main id="main-content" className="dash-page" ref={rootRef}>
        <div className={`page ${effectiveTab === 0 ? 'on' : ''}`}>
          {canViewFinance && (
            <>
              <section className="c hero s5">
                <div>Cash on hand</div>
                <div className="n">{money(cashOnHand)}</div>
                <small id="after">Projected in 30 days: {money(endDayValue)}</small>
                <div style={{ marginTop: '14px' }}>Bills due within 30 days: <b>{money(billsDue)}</b></div>
                <small style={{ display: 'block', marginTop: '6px' }}>
                  Opening {money(openingBalance)} + money in {money(moneyIn)} − money out {money(moneyOut)}
                </small>
              </section>

              <section className="c big s4">
                <div>Invoiced sales</div>
                <div className="n">{money(invoicedSales)}</div>
                {target !== null && target > 0 && targetPercent !== null ? (
                  <div style={{ marginTop: '10px' }}>
                    <div style={{ height: '10px', background: 'var(--line)', borderRadius: '5px' }}>
                      <i data-animate="bar" style={{ display: 'block', height: '10px', width: `${Math.min(100, Math.max(0, targetPercent))}%`, background: 'var(--amber)', borderRadius: '5px' }} />
                    </div>
                    <small>{Math.round(targetPercent)}% of a {money(target)} target{metrics?.monthly_window_label ? ` for ${metrics.monthly_window_label}` : ''}</small>
                  </div>
                ) : (
                  <small style={{ display: 'block', marginTop: '10px' }}>No sales target set for this branch.</small>
                )}
                <small style={{ display: 'block', marginTop: '6px' }}>
                  {periodLabel} (month to date, after approved returns)
                </small>
              </section>

              <section className={`c big s3 ${isLoss ? 'bad' : ''}`}>
                <div>{isLoss ? 'Loss' : 'Net Profit'}</div>
                <div className="n">{money(profitBasis)}</div>
                <small>
                  {periodLabel} (month to date): {money(bridgeRevenue)} sales − {money(bridgeCogs)} cost of goods − {money(bridgeExpenses)} expenses.
                </small>
                {!cogsComplete ? (
                  <small style={{ display: 'block', marginTop: '6px' }}>Cost price is missing on some sale lines, so this figure may be understated.</small>
                ) : null}
              </section>

              <section className="c s3">
                <div>Money in</div>
                <div className="n green">{money(moneyIn)}</div>
                <small>{moneyPeriod}{overview.reconciliation.matches ? '' : ' · does not match the ledger, see below'}</small>
              </section>

              <section className="c s3">
                <div>Money out</div>
                <div className="n red">{money(moneyOut)}</div>
                <small>{moneyPeriod}</small>
              </section>
            </>
          )}

          {canViewInventory && (
            <section className="c s3">
              <div>Stock value</div>
              <div className="n">{money(stockValue)}</div>
              <div style={{ height: '10px', background: 'var(--line)', borderRadius: '5px', marginTop: '10px' }} title={`${money(bridgeRevenue)} invoiced sales ÷ ${money(stockValue)} stock value`}>
                <i
                  data-animate="bar"
                  style={{ display: 'block', height: '10px', minWidth: salesVsStock === '0.00' ? '2px' : '4px', width: `${Math.min(100, Math.max(0, Number(salesVsStock)))}%`, background: 'var(--teal)', borderRadius: '5px' }}
                />
              </div>
              <small style={{ display: 'block', marginTop: '6px' }}>
                Sales vs stock value: <b>{salesVsStock}%</b> ({money(bridgeRevenue)} of {money(stockValue)}, {periodLabel} to date)
              </small>
              <small style={{ display: 'block', marginTop: '4px' }}>
                {stockTracked} products, valued at selling price{stockTracked > 0 ? ` · cost price on ${stockWithCost} of ${stockTracked}` : ''}
                {stockCostValue > 0 ? ` · ${money(stockCostValue)} at cost` : ''}
              </small>
            </section>
          )}

          {canViewFinance && (
            <section className="c s3">
              <div>Customers owe you</div>
              <div className="n green">{money(customersOwe)}</div>
              <small>{customersOwe > 0 ? 'Outstanding balances' : 'Nothing outstanding'}</small>
            </section>
          )}

          <section className="c s12">
            <h2>What needs your attention</h2>
            <div className="lanes">
              {lanes.map((lane) => (
                <div key={lane.title} className="lane" style={{ '--u': lane.color } as CSSProperties}>
                  <h3>{lane.title}</h3>
                  {lane.items.length === 0 ? (
                    <small style={{ display: 'block', padding: '10px 2px' }}>Nothing needs action here.</small>
                  ) : lane.items.map((item) => (
                    <Link key={item.key} className="job" to={item.href}>
                      <b className="n">{item.count}</b>
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                        {item.pips ? (
                          <span className="pips" aria-hidden="true">
                            {Array.from({ length: Math.min(item.pips.total, 12) }, (_, index) => (
                              <i key={index} className={index < item.pips!.filled ? 'f' : ''} />
                            ))}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {canViewFinance && forecast && (
            <>
              <section className="c s7">
                <div className="row">
                  <h2>Cash in 30 days</h2>
                  <label><input type="checkbox" checked={onlyInvoiced} onChange={(event) => setOnlyInvoiced(event.target.checked)} /> Count invoiced sales only</label>
                </div>
                <div className="row">
                  <div className="n">{money(endDayValue)}</div>
                  <small id="tip" aria-live="polite">Day {activeHoverDay}: {money(activeHoverValue)}</small>
                </div>
                <svg
                  viewBox="0 0 600 210"
                  role="img"
                  aria-label="Projected cash for 30 days"
                  onPointerMove={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect()
                    const day = Math.max(0, Math.min(30, Math.round(((event.clientX - rect.left) / rect.width * 600 - 45) / 18)))
                    setHoverDay(day)
                  }}
                  onPointerLeave={() => setHoverDay(null)}
                >
                  {[0, 1, 2, 3, 4].map((step) => {
                    const value = (maxY / 4) * step
                    return (
                      <g key={step}>
                        <line x1="45" x2="585" y1={Y(value)} y2={Y(value)} stroke="var(--line)" />
                        <text x="4" y={Y(value) + 4}>${Math.round(value / 100000)}k</text>
                      </g>
                    )
                  })}
                  <polygon points={`45,190 ${polylinePoints} 585,190`} fill="var(--teal)" opacity=".18" />
                  <polyline points={polylinePoints} fill="none" stroke="var(--teal)" strokeWidth="3" />
                  {forecast.cash_target_minor !== null && (
                    <line x1="45" x2="585" y1={Y(forecast.cash_target_minor)} y2={Y(forecast.cash_target_minor)} stroke="var(--amber)" strokeDasharray="6 4" />
                  )}
                  {[0, 10, 20, 30].map((day) => (
                    <text key={day} x={X(day) - (day === 30 ? 24 : 12)} y="206">Day {day}</text>
                  ))}
                  <circle r="5" fill="var(--teal)" cx={X(activeHoverDay)} cy={Y(activeHoverValue)} />
                </svg>
                <label>What if daily money in changes by <b>{cashAdj > 0 ? `+${cashAdj}` : cashAdj}%</b>
                  <input type="range" min="-100" max="100" step="10" value={cashAdj} onChange={(event) => setCashAdj(Number(event.target.value))} style={{ width: '100%' }} />
                </label>
                <small>Straight-line estimate with {money(billsDue)} bills deducted at the start. Dashed line: {money(forecast.cash_target_minor)} cash target.</small>
                <div className="row" style={{ marginTop: '10px' }}>
                  <button type="button" className="chip" aria-expanded={showWorking} onClick={() => setShowWorking((value) => !value)}>
                    {showWorking ? 'Hide working' : 'Show working'}
                  </button>
                  {breakdown ? <small>{breakdown.history_window_days}-day history ({shortDate(breakdown.history_from)} → {shortDate(breakdown.history_to)}) · {breakdown.horizon_days}-day horizon</small> : null}
                </div>
                {showWorking && breakdown ? (
                  <div style={{ marginTop: '10px', border: '1px solid var(--line)', borderRadius: '8px', padding: '12px' }}>
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr><th>Step</th><th>How it is worked out</th><th>Amount</th></tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Beginning cash</td>
                            <td>Cash position on {shortDate(breakdown.history_to)}</td>
                            <td>{money(forecast.beginning_cash_minor)}</td>
                          </tr>
                          <tr>
                            <td>Money in per day</td>
                            <td>{money(breakdown.inflow.paid_sales_minor)} paid sales + {money(breakdown.inflow.manual_money_in_minor)} other money in, ÷ {breakdown.history_window_days} days. {breakdown.inflow.excludes}</td>
                            <td>{money(breakdown.inflow.average_daily_minor)}</td>
                          </tr>
                          <tr>
                            <td>Money out per day</td>
                            <td>{money(breakdown.outflow.money_out_minor)} out, ÷ {breakdown.history_window_days} days. {breakdown.outflow.excludes}</td>
                            <td>{money(breakdown.outflow.average_daily_minor)}</td>
                          </tr>
                          <tr>
                            <td>Bills due in {breakdown.horizon_days} days</td>
                            <td>Deducted once at the start of the projection</td>
                            <td>−{money(breakdown.bills_within_horizon_minor)}</td>
                          </tr>
                          <tr>
                            <td>Overdue bills</td>
                            <td>Past their due date, so not inside the {breakdown.horizon_days}-day figure above. Chase them separately.</td>
                            <td>{money(breakdown.bills_overdue_minor)}</td>
                          </tr>
                          <tr>
                            <td>Cash target</td>
                            <td>{money(breakdown.bills_to_pay_minor)} unpaid bills + {money(breakdown.unpaid_expenses_minor)} unpaid expenses</td>
                            <td>{money(breakdown.cash_target_minor)}</td>
                          </tr>
                          <tr>
                            <td>Projected in {breakdown.horizon_days} days</td>
                            <td>{breakdown.projection_formula}</td>
                            <td>{money(endDayValue)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    {breakdown.bills.length > 0 ? (
                      <div className="scroll" style={{ marginTop: '10px' }}>
                        <table>
                          <thead>
                            <tr><th>Bill</th><th>Supplier</th><th>Due</th><th>Outstanding</th><th>In the projection</th></tr>
                          </thead>
                          <tbody>
                            {breakdown.bills.map((bill) => (
                              <tr key={bill.bill_number}>
                                <td>{bill.bill_number}</td>
                                <td>{bill.supplier_name}</td>
                                <td>{shortDate(bill.due_date)}</td>
                                <td>{money(bill.outstanding_minor)}</td>
                                <td style={{ color: bill.state === 'overdue' ? 'var(--red)' : bill.state === 'within_horizon' ? 'var(--amber)' : 'var(--mute)' }}>
                                  {bill.state === 'overdue' ? 'No — past due' : bill.state === 'within_horizon' ? 'Yes — deducted' : 'No — after the horizon'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>

              <section className="c s5">
                <h2>Why there is a {isLoss ? 'loss' : 'profit'}</h2>
                <svg
                  viewBox="0 0 360 210"
                  role="img"
                  aria-label={`${periodLabel}: ${money(bridgeRevenue)} sales less ${money(bridgeCogs)} cost of goods and ${money(bridgeExpenses)} expenses gives ${money(profitBasis)}`}
                >
                  {(() => {
                    const scale = Math.max(bridgeRevenue, bridgeCogs, bridgeExpenses, Math.abs(profitBasis), 1)
                    const height = (value: number) => Math.max(6, (Math.abs(value) / scale) * 130)
                    const bars = [
                      { x: 14, value: bridgeRevenue, fill: 'var(--teal)', label: 'Sales', caption: money(bridgeRevenue) },
                      { x: 102, value: bridgeCogs, fill: 'var(--amber)', label: 'Cost', caption: '−' + money(bridgeCogs) },
                      { x: 190, value: bridgeExpenses, fill: 'var(--mute)', label: 'Expenses', caption: '−' + money(bridgeExpenses) },
                      { x: 278, value: profitBasis, fill: isLoss ? 'var(--red)' : 'var(--green)', label: isLoss ? 'Loss' : 'Profit', caption: money(profitBasis) },
                    ]
                    return (
                      <>
                        {bars.map((bar) => {
                          const barHeight = height(bar.value)
                          return (
                            <g key={bar.label} data-animate="bridge">
                              <rect x={bar.x} y={166 - barHeight} width="68" height={barHeight} fill={bar.fill} />
                              <text x={bar.x + 34} y={Math.max(14, 158 - barHeight)} textAnchor="middle">{bar.caption}</text>
                              <text x={bar.x + 34} y={194} textAnchor="middle">{bar.label}</text>
                            </g>
                          )
                        })}
                        <line x1="8" x2="352" y1="166" y2="166" stroke="var(--mute)" />
                        <text x="8" y="208">{periodLabel} · revenue − cost of goods sold − expenses = {isLoss ? 'loss' : 'profit'}</text>
                      </>
                    )
                  })()}
                </svg>
              </section>
            </>
          )}
        </div>

        <div className={`page ${effectiveTab === 1 ? 'on' : ''}`}>
          {salesQuery.isLoading && <section className="c s12"><LoadingState text="Loading sales and demand..." /></section>}
          {salesQuery.isError && <section className="c s12"><ErrorState title="Could not load sales" description={apiErrorMessage(salesQuery.error)} retry={() => void salesQuery.refetch()} /></section>}
          {sales && (
            <>
              <section className="c s12">
                <h2>Most sold items</h2>
                <div className="ctl">
                  <label>Show top <b>{topCount}</b> items<input type="range" min="5" max="20" value={topCount} onChange={(event) => { setTopCount(Number(event.target.value)); setSelectedColIndex(0) }} />
                    <span>{[5, 8, 15, 20].map((value) => (
                      <button key={value} type="button" className="chip" onClick={() => { setTopCount(value); setSelectedColIndex(0) }}>Top {value}</button>
                    ))}</span>
                  </label>
                  <label>Over the past <b>{topDays}</b> days<input type="range" min="1" max="365" value={topDays} onChange={(event) => { setTopDays(Number(event.target.value)); setSelectedColIndex(0) }} />
                    <span>{[7, 10, 22, 30, 90, 365].map((value) => (
                      <button key={value} type="button" className="chip" onClick={() => { setTopDays(value); setSelectedColIndex(0) }}>{value === 365 ? '1 year' : `${value} days`}</button>
                    ))}</span>
                  </label>
                </div>
                {orderedSalesItems.length === 0 ? (
                  <small>No sales recorded in this window.</small>
                ) : (
                  <>
                    <div className="cols">
                      {orderedSalesItems.map((item, index) => {
                        const maxUnits = Math.max(...orderedSalesItems.map((candidate) => candidate.units), 1)
                        return (
                          <button
                            key={item.product_id}
                            type="button"
                            className={index === selectedColIndex ? 'sel' : ''}
                            title={`${item.name}: ${item.units} units`}
                            onClick={() => setSelectedColIndex(index)}
                          >
                            {item.units}
                            <i style={{ height: `${(item.units / maxUnits) * 68}%` }} />
                            <span>{item.sku}</span>
                          </button>
                        )
                      })}
                    </div>
                    <p aria-live="polite" style={{ marginTop: '10px' }}>
                      {selectedSalesItem ? (
                        <><b>{selectedSalesItem.sku} {selectedSalesItem.name}</b>: {selectedSalesItem.units} units ({(selectedSalesItem.units / Math.max(topDays, 1)).toFixed(1)} a day), {money(selectedSalesItem.revenue_minor)} revenue, {money(selectedSalesItem.profit_minor)} profit, {selectedSalesItem.quantity_available ?? 0} in stock.</>
                      ) : 'Select a column for details.'}
                    </p>
                  </>
                )}
                <small>Select a column for details. The controls also change the chart of top earners.</small>
              </section>

              <section className="c s12">
                <div className="row">
                  <h2>Top earners</h2>
                  <div>
                    <button type="button" className={`chip ${topMode === 'rev' ? 'sel' : ''}`} onClick={() => setTopMode('rev')}>Revenue</button>{' '}
                    <button type="button" className={`chip ${topMode === 'pro' ? 'sel' : ''}`} onClick={() => setTopMode('pro')}>Profit</button>
                  </div>
                </div>
                <small>Top {topCount} over {topDays} days: {money(topEarnersTotal)} {topMode === 'rev' ? 'revenue' : 'profit'}</small>
                <div style={{ marginTop: '10px' }}>
                  {topEarners.length === 0 ? <small>No sales recorded in this window.</small> : topEarners.map((item) => {
                    const revenue = item.revenue_minor ?? 0
                    const profit = item.profit_minor ?? 0
                    const cost = Math.max(0, revenue - profit)
                    const metric = metricValue(item, topMode) ?? 0
                    return (
                      <button
                        key={item.product_id}
                        type="button"
                        className="rv"
                        title={`Revenue ${money(item.revenue_minor)}, profit ${money(item.profit_minor)}, margin ${revenue > 0 ? Math.round(profit / revenue * 100) : 0}%`}
                        onClick={() => { setActiveTab(2); setProductSearch(item.sku) }}
                      >
                        <span>{item.name}</span>
                        <span>
                          {topMode === 'rev' ? (
                            <><i style={{ width: `${(cost / topEarnersMax) * 100}%` }} /><em style={{ width: `${(Math.max(profit, 0) / topEarnersMax) * 100}%` }} /></>
                          ) : (
                            <em style={{ width: `${(Math.max(metric, 0) / Math.max(topEarnersMax, 1)) * 100}%` }} />
                          )}
                        </span>
                        <b>{money(metric)}</b>
                      </button>
                    )
                  })}
                </div>
                <small>Dark is cost, light is profit. Select a row to find the product in inventory.</small>
              </section>

              <section className="c s7">
                <h2>Daily sales, last 14 days</h2>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '150px' }}>
                  {(sales.daily_sales ?? []).map((day) => (
                    <i
                      key={day.date}
                      title={`${day.date}: ${money(day.revenue_minor)}`}
                      onPointerEnter={() => setHoverBar(`${day.date}: ${money(day.revenue_minor)}`)}
                      style={{ flex: 1, height: `${(day.revenue_minor / dailySalesMax) * 100}%`, background: 'var(--teal)', borderRadius: '4px 4px 0 0' }}
                    />
                  ))}
                </div>
                <small aria-live="polite">{hoverBar ?? 'Point at a bar for its value'}</small>
              </section>

              <section className="c s5">
                <h2>How customers pay</h2>
                <BarList rows={(sales.payment_mix ?? []).map((row) => ({ label: row.label, value: row.percent, display: `${Math.round(row.percent)}%` }))} />
              </section>

              <section className="c">
                <h2>Vehicles asked about most</h2>
                <BarList rows={(sales.vehicles ?? []).map((row) => ({ label: row.vehicle, value: row.asks, display: String(row.asks) }))} />
              </section>

              <section className="c">
                <h2>Missed sales: asked for, not in stock</h2>
                <BarList rows={(sales.missed_sales ?? []).map((row) => ({ label: row.part, value: row.asks, display: `${row.asks} asks` }))} tint="var(--amber)" />
                <small style={{ display: 'block', marginTop: '8px' }}><Link to="/app/customer-requests" style={{ color: 'var(--teal)', fontWeight: 600 }}>View logged customer requests</Link></small>
              </section>
            </>
          )}
        </div>

        {canViewInventory && (
          <div className={`page ${effectiveTab === 2 ? 'on' : ''}`}>
            {inventoryQuery.isLoading && <section className="c s12"><LoadingState text="Loading inventory..." /></section>}
            {inventoryQuery.isError && <section className="c s12"><ErrorState title="Could not load inventory" description={apiErrorMessage(inventoryQuery.error)} retry={() => void inventoryQuery.refetch()} /></section>}
            {inventory && (
              <>
                <section className="c s4">
                  <h2>Stock that is selling</h2>
                  <svg viewBox="0 0 42 42" style={{ maxWidth: '190px', margin: 'auto' }} role="img" aria-label={`${inventory.selling.sold_products} of ${inventory.selling.tracked_products} products sold`}>
                    <circle cx="21" cy="21" r="16" fill="none" stroke="var(--line)" strokeWidth="6" />
                    <circle cx="21" cy="21" r="16" fill="none" stroke="var(--teal)" strokeWidth="6" pathLength="100" strokeDasharray={`${inventory.selling.percent} ${100 - inventory.selling.percent}`} strokeDashoffset="25" />
                    <text x="21" y="23" textAnchor="middle" style={{ fontSize: '7px', fill: 'var(--ink)' }}>{inventory.selling.percent}%</text>
                  </svg>
                  <p style={{ marginTop: '12px', textAlign: 'center' }}><b>{inventory.selling.sold_products} of {inventory.selling.tracked_products}</b> products sold in 30 days. <b className="red">{inventory.selling.tracked_products - inventory.selling.sold_products} did not.</b></p>
                  <small style={{ display: 'block', textAlign: 'center', marginTop: '6px' }}>Check slow lines before buying more.</small>
                </section>

                <section className="c s8">
                  <h2>Units sold by category</h2>
                  <BarList rows={(inventory.category_units ?? []).map((row) => ({ label: row.category, value: row.units, display: `${row.units} units` }))} />
                </section>

                <section className="c s12">
                  <div className="row">
                    <h2>Products with recent sales</h2>
                    <input type="search" placeholder="Search code or name" aria-label="Search products" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
                  </div>
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          <th onClick={() => toggleSort('c')}>Code</th>
                          <th onClick={() => toggleSort('n')}>Product</th>
                          <th onClick={() => toggleSort('a')}>Available</th>
                          <th onClick={() => toggleSort('s')}>Sold, 30 days</th>
                          <th onClick={() => toggleSort('d')}>Days of stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((item) => (
                          <tr key={item.product_id}>
                            <td>{item.sku}</td>
                            <td>{item.name}</td>
                            <td>{item.available}</td>
                            <td>{item.sold_30_days}</td>
                            <td style={{ fontWeight: 600, color: `var(--${item.status === 'Reorder' ? 'red' : item.status === 'Excess' ? 'amber' : 'green'})` }}>{item.days_of_stock}</td>
                          </tr>
                        ))}
                        {filteredProducts.length === 0 && (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>No products match. Clear the search.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <small style={{ display: 'block', marginTop: '8px' }}>Red: below the {inventory.selling.reorder_point_days}-day reorder point. Amber: more than 180 days of stock. Select a heading to sort.</small>
                </section>
              </>
            )}
          </div>
        )}
      </main>
    </AppShell>
  )
}
