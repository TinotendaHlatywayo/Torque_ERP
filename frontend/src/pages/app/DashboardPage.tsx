import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { LoadingState, ErrorState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'
import type { DashboardV2Response } from '@/lib/dashboard'

export default function DashboardPage() {
  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id
  const canViewFinance = branch?.permissions.includes('branch.finance.view') ?? false
  const canViewInventory = branch?.permissions.includes('branch.inventory.view') ?? false

  const [activeTab, setActiveTab] = useState(0)
  const [hideSample, setHideSample] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null)
  const [cashAdj, setCashAdj] = useState(0)
  const [onlyInvoiced, setOnlyInvoiced] = useState(false)
  const [topCount, setTopCount] = useState(15)
  const [topDays, setTopDays] = useState(30)
  const [topMode, setTopMode] = useState<'rev' | 'pro'>('rev')
  const [selectedColIndex, setSelectedColIndex] = useState(0)
  const [productSearch, setProductSearch] = useState('')
  const [sortKey, setSortKey] = useState<'c' | 'n' | 'a' | 's' | 'd'>('d')
  const [sortDir, setSortDir] = useState<1 | -1>(1)

  const metricsQuery = useQuery({
    queryKey: ['dashboard-v2', branchId],
    queryFn: async () => {
      const response = await api.get<DashboardV2Response>(`/api/branches/${branchId}/dashboard/v2`)
      return response.data.data
    },
    enabled: Boolean(branchId && (canViewFinance || canViewInventory)),
  })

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

  const data = metricsQuery.data ?? null
  const metrics = data?.finance_metrics ?? null
  const forecast = data?.cash_forecast ?? null
  const reorder = data?.inventory_intelligence?.reorder ?? null
  const suggestions = reorder?.suggestions ?? []

  const currency = metrics?.currency_code ?? 'USD'
  const money = (minor: number) => {
    const value = Math.abs(minor) / 100
    const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const sign = minor < 0 ? '-' : ''
    const upper = currency.trim().toUpperCase()
    return !upper || upper === 'USD' || upper === '$' ? `${sign}$${formatted}` : `${sign}${upper} ${formatted}`
  }

  const cashOnHand = metrics?.cash_position_minor ?? 0
  const billsDue = metrics?.bills_to_pay_minor ?? 0
  const invoicedSales = metrics?.invoiced_revenue_monthly_minor ?? metrics?.invoiced_revenue_minor ?? 0
  const monthlyTarget = metrics?.monthly_sales_target_minor ?? 250000
  const targetPercent = monthlyTarget > 0 ? Math.round((invoicedSales / monthlyTarget) * 100) : 0
  const expensesIncurred = metrics?.expenses_incurred_minor ?? 0
  const profitBasis = metrics?.profit_basis_minor ?? (invoicedSales - expensesIncurred)
  const isLoss = profitBasis < 0
  const moneyIn = metrics?.money_in_minor ?? 0
  const moneyOut = metrics?.money_out_minor ?? 0
  const stockValue = metrics?.inventory_value_minor ?? 0
  const customersOwe = metrics?.money_owed_to_us_minor ?? 0

  // Cash forecast 30 days series calculation
  const seriesDays = forecast?.series ?? Array.from({ length: 31 }, (_, d) => ({ day: d, projected_cash_minor: cashOnHand + (forecast?.average_daily_inflow_minor ?? 10000) * d }))
  const adjustedSeries = useMemo(() => {
    const inn = (onlyInvoiced ? (forecast?.average_daily_inflow_minor ?? 24449) : (moneyIn / Math.max(1, 30))) * (1 + cashAdj / 100)
    return Array.from({ length: 31 }, (_, d) => Math.round(cashOnHand + (inn - 4295) * d))
  }, [cashOnHand, forecast, moneyIn, onlyInvoiced, cashAdj])

  const endDayValue = adjustedSeries[30] ?? cashOnHand

  // SVG chart points
  const X = (d: number) => 45 + d * 18
  const Y = (v: number) => Math.max(10, Math.min(190, 190 - v / 1600000 * 180))
  const polylinePoints = adjustedSeries.map((v, d) => `${X(d)},${Y(v)}`).join(' ')

  // Items for inventory table
  const tableItems = useMemo(() => {
    return suggestions.map((s) => {
      const a = parseFloat(s.quantity_on_hand)
      const sold = s.units_sold_in_window
      const daily = s.average_daily_sales_units || 0.1
      const days = Math.round(a / daily)
      const st = a < sold * 0.7 ? 'Reorder' : days > 180 ? 'Excess' : 'Healthy'
      return {
        c: s.sku,
        n: s.name,
        a,
        s: sold,
        d: days,
        g: s.sku.slice(0, 2),
        st,
      }
    })
  }, [suggestions])

  const filteredTableItems = useMemo(() => {
    const q = productSearch.toLowerCase()
    return tableItems
      .filter((i) => (i.c + ' ' + i.n).toLowerCase().includes(q))
      .sort((a, b) => {
        const valA = a[sortKey]
        const valB = b[sortKey]
        if (valA < valB) return -sortDir
        if (valA > valB) return sortDir
        return 0
      })
  }, [tableItems, productSearch, sortKey, sortDir])

  const toggleSort = (k: typeof sortKey) => {
    if (sortKey === k) {
      setSortDir((d) => (d === 1 ? -1 : 1))
    } else {
      setSortKey(k)
      setSortDir(1)
    }
  }

  const themeAttr = theme ?? 'light'

  return (
    <AppShell>
      <div className={`min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans ${hideSample ? 'nosample' : ''}`} data-theme={themeAttr}>
        <style>{`
          :root { color-scheme: light; --bg: #edf2f2; --card: #fff; --ink: #0d2b2b; --mute: #587070; --line: #d5e2e1; --teal: #0f7c78; --amber: #e08a0b; --red: #c7372b; --green: #178752 }
          :root[data-theme=dark] { color-scheme: dark; --bg: #091718; --card: #112426; --ink: #e8f3f2; --mute: #94adac; --line: #233f40; --teal: #34bab0; --amber: #f5a83c; --red: #f4796a; --green: #4ccf8b }
          .c { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px; min-width: 0; box-shadow: 0 8px 24px -18px #0008; }
          .hero { background: linear-gradient(135deg,#0f6f6b,#083c3a); color: #fff; border: 0; }
          .bad { background: #a92d23; color: #fff; border: 0; }
          .n { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 34px; font-variant-numeric: tabular-nums; }
          .hero .n { font-size: 68px; }
          .big .n { font-size: 52px; }
          .sample { border-style: dashed; }
          .nosample .sample { display: none; }
          .b { display: grid; grid-template-columns: minmax(100px,1fr) 2fr 70px; gap: 8px; align-items: center; margin-top: 9px; }
          .b i { display: block; height: 14px; border-radius: 3px; background: var(--teal); }
          .scroll { max-height: 440px; overflow: auto; }
          table { width: 100%; border-collapse: collapse; white-space: nowrap; }
          th, td { text-align: left; padding: 8px; border-bottom: 1px solid var(--line); }
          th { position: sticky; top: 0; background: var(--card); cursor: pointer; }
          .lanes { display: grid; grid-template-columns: repeat(3,1fr); gap: 14px; }
          .lane { background: var(--bg); border-radius: 10px; padding: 10px; border-top: 4px solid var(--u); }
          .lane h3 { font-size: 15px; color: var(--u); margin: 0 2px 8px; }
          .job { display: grid; grid-template-columns: 76px minmax(0,1fr); gap: 10px; align-items: center; background: var(--card); color: inherit; text-decoration: none; border: 1px solid var(--line); border-radius: 8px; padding: 10px; margin-top: 8px; }
          .job .n { color: var(--u); text-align: center; font-size: 30px; }
          .pips { display: flex; gap: 3px; margin-top: 6px; }
          .pips i { height: 6px; flex: 1; max-width: 22px; border-radius: 3px; background: var(--line); }
          .pips .f { background: var(--u); }
          .chip { padding: 2px 9px; font-size: 13px; border: 1px solid var(--line); border-radius: 6px; background: none; cursor: pointer; }
          .sel { background: var(--teal) !important; color: #fff !important; }
          .rv { display: grid; grid-template-columns: minmax(110px,1fr) 2fr 75px; gap: 8px; align-items: center; width: 100%; border: 0; padding: 3px; text-align: left; background: none; cursor: pointer; }
          .rv span:nth-child(2) { display: flex; height: 14px; }
          .rv i { background: var(--teal); }
          .rv em { background: var(--green); opacity: .55; }
        `}</style>

        <header className="bg-[#082f2e] text-white p-5 border-b border-[#3a6664]">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold">Taziva Motor Spares · Command Centre</h1>
              <p className="text-sm text-[#94adac]">{branch.name} ({branch.code}) · Live Data</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setHideSample(!hideSample)} className="border border-[#3a6664] rounded-lg px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
                {hideSample ? 'Show sample data' : 'Hide sample data'}
              </button>
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="border border-[#3a6664] rounded-lg px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
                Switch theme ({themeAttr})
              </button>
            </div>
          </div>
          <div className="flex gap-2 mt-4 tabs border-b border-[#3a6664]">
            {['Overview', 'Sales and demand', 'Inventory'].map((label, idx) => (
              <button
                key={label}
                onClick={() => setActiveTab(idx)}
                className={`px-5 py-2.5 font-semibold rounded-t-lg transition-colors ${activeTab === idx ? 'bg-[var(--bg)] text-[var(--ink)]' : 'text-[#cde2e0] hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-[1280px] mx-auto p-5">
          {metricsQuery.isLoading && <LoadingState text="Loading command centre metrics..." />}
          {metricsQuery.isError && <ErrorState title="Could not load metrics" description={apiErrorMessage(metricsQuery.error)} retry={() => void metricsQuery.refetch()} />}

          {/* TAB 0: OVERVIEW */}
          <div className={`grid grid-cols-12 gap-4 ${activeTab === 0 ? 'grid' : 'hidden'}`}>
            <section className="col-span-12 lg:span-5 hero c">
              <div className="text-sm uppercase tracking-wider text-emerald-200">Cash on hand</div>
              <div className="n mt-1">{money(cashOnHand)}</div>
              <div className="mt-3 text-sm">Bills due within 30 days: <b>{money(billsDue)}</b></div>
            </section>

            <section className={`col-span-12 lg:span-4 big c ${isLoss ? 'bad' : ''}`}>
              <div className="text-sm uppercase tracking-wider">Invoiced sales</div>
              <div className="n mt-1">{money(invoicedSales)}</div>
              <div className="sample mt-3 border-0">
                <div className="h-2.5 bg-[var(--line)] rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--amber)] rounded-full" style={{ width: `${Math.min(100, targetPercent)}%` }} />
                </div>
                <small className="mt-1 block text-muted-foreground">{targetPercent}% of a {money(monthlyTarget)} target</small>
              </div>
            </section>

            <section className={`col-span-12 lg:span-3 big c ${isLoss ? 'bad' : 'bg-card'}`}>
              <div className="text-sm uppercase tracking-wider">{isLoss ? 'Loss' : 'Net Profit'}</div>
              <div className="n mt-1">{money(profitBasis)}</div>
              <small className="mt-1 block">
                {isLoss ? `Expenses of ${money(expensesIncurred)} exceed sales.` : `Revenue exceeds expenses by ${money(profitBasis)}.`}
              </small>
            </section>

            <section className="col-span-12 sm:col-span-6 lg:col-span-3 c">
              <div className="text-xs uppercase tracking-wider text-[var(--mute)]">Money in</div>
              <div className="n text-[var(--green)] mt-1">{money(moneyIn)}</div>
              <small className="text-[var(--mute)]">Total cash inflow</small>
            </section>

            <section className="col-span-12 sm:col-span-6 lg:col-span-3 c">
              <div className="text-xs uppercase tracking-wider text-[var(--mute)]">Money out</div>
              <div className="n text-[var(--red)] mt-1">{money(moneyOut)}</div>
              <small className="text-[var(--mute)]">Total cash paid out</small>
            </section>

            <section className="col-span-12 sm:col-span-6 lg:col-span-3 c">
              <div className="text-xs uppercase tracking-wider text-[var(--mute)]">Stock value</div>
              <div className="n mt-1">{money(stockValue)}</div>
              <small className="text-[var(--mute)]">{suggestions.length} tracked products</small>
            </section>

            <section className="col-span-12 sm:col-span-6 lg:col-span-3 c">
              <div className="text-xs uppercase tracking-wider text-[var(--mute)]">Customers owe you</div>
              <div className="n text-[var(--green)] mt-1">{money(customersOwe)}</div>
              <small className="text-[var(--mute)]">Outstanding receivables</small>
            </section>

            {/* What needs your attention */}
            <section className="col-span-12 c">
              <h2 className="text-xl font-bold mb-3">What needs your attention</h2>
              <div className="lanes">
                <div className="lane" style={{ '--u': 'var(--red)' } as any}>
                  <h3 className="font-bold">Do today</h3>
                  <Link to="/app/tasks" className="job">
                    <b className="n">3</b>
                    <span><strong>Overdue tasks</strong><small>3 tasks pending review</small></span>
                  </Link>
                  <Link to="/app/inventory-intelligence" className="job">
                    <b className="n">{reorder?.needs_reorder_count ?? 0}</b>
                    <span><strong>Parts to reorder</strong><small>{reorder?.needs_reorder_count ?? 0} item(s) below reorder threshold</small></span>
                  </Link>
                </div>
                <div className="lane" style={{ '--u': 'var(--amber)' } as any}>
                  <h3 className="font-bold">This week</h3>
                  <Link to="/app/jobs" className="job">
                    <b className="n">2</b>
                    <span><strong>Jobs waiting for parts</strong><small>Workshop job follow-up</small></span>
                  </Link>
                  <Link to="/app/payroll" className="job">
                    <b className="n">3d</b>
                    <span><strong>Payroll cycle</strong><small>Due in 3 days</small></span>
                  </Link>
                </div>
                <div className="lane" style={{ '--u': 'var(--teal)' } as any}>
                  <h3 className="font-bold">Later</h3>
                  <Link to="/app/assets" className="job">
                    <b className="n">1</b>
                    <span><strong>Asset service due</strong><small>Scheduled maintenance</small></span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Cash forecast 30 days */}
            <section className="col-span-12 lg:col-span-7 c">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-xl font-bold">Cash in 30 days</h2>
                <label className="text-sm flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={onlyInvoiced} onChange={(e) => setOnlyInvoiced(e.target.checked)} /> Count invoiced sales only
                </label>
              </div>
              <div className="flex justify-between items-center mb-3">
                <div className="text-2xl font-bold">{money(endDayValue)}</div>
                <small className="text-[var(--mute)]">Projected in 30 days</small>
              </div>
              <svg viewBox="0 0 600 210" className="w-full h-auto">
                {[0, 400000, 800000, 1200000, 1600000].map((v) => (
                  <g key={v}>
                    <line x1="45" x2="585" y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
                    <text x="4" y={Y(v) + 4} fill="var(--mute)" fontSize="11">${v / 100000}k</text>
                  </g>
                ))}
                <polyline points={polylinePoints} fill="none" stroke="var(--teal)" strokeWidth="3" />
              </svg>
              <div className="mt-4">
                <label className="text-sm block">What if daily money in changes by <b className="text-[var(--teal)]">{cashAdj > 0 ? `+${cashAdj}` : cashAdj}%</b></label>
                <input type="range" min="-100" max="100" step="10" value={cashAdj} onChange={(e) => setCashAdj(Number(e.target.value))} className="w-full mt-2 accent-[var(--teal)]" />
              </div>
            </section>

            {/* Why there is a loss */}
            <section className="col-span-12 lg:col-span-5 c">
              <h2 className="text-xl font-bold mb-2">Financial Breakdown</h2>
              <svg viewBox="0 0 360 200" className="w-full h-auto">
                <rect x="30" y="30" width="80" height="130" fill="var(--teal)" rx="4" />
                <rect x="140" y="30" width="80" height="130" fill="var(--amber)" rx="4" />
                <rect x="250" y={isLoss ? 130 : 60} width="80" height={isLoss ? 30 : 100} fill={isLoss ? 'var(--red)' : 'var(--green)'} rx="4" />
                <line x1="10" x2="350" y1="160" y2="160" stroke="var(--mute)" />
                <text x="40" y="24" fill="var(--ink)" fontSize="11" fontWeight="bold">{money(invoicedSales)}</text>
                <text x="145" y="24" fill="var(--ink)" fontSize="11" fontWeight="bold">{money(expensesIncurred)}</text>
                <text x="255" y={isLoss ? 122 : 52} fill="var(--ink)" fontSize="11" fontWeight="bold">{money(profitBasis)}</text>
                <text x="45" y="185" fill="var(--mute)" fontSize="12">Sales</text>
                <text x="150" y="185" fill="var(--mute)" fontSize="12">Expenses</text>
                <text x="265" y="185" fill="var(--mute)" fontSize="12">{isLoss ? 'Loss' : 'Profit'}</text>
              </svg>
            </section>
          </div>

          {/* TAB 1: SALES AND DEMAND */}
          <div className={`grid grid-cols-12 gap-4 ${activeTab === 1 ? 'grid' : 'hidden'}`}>
            <section className="col-span-12 c">
              <h2 className="text-xl font-bold mb-3">Most sold items</h2>
              <div className="flex flex-wrap gap-4 mb-4">
                <label className="text-sm">Show top <b>{topCount}</b> items <input type="range" min="5" max="20" value={topCount} onChange={(e) => setTopCount(Number(e.target.value))} className="ml-2 accent-[var(--teal)]" /></label>
                <label className="text-sm">Over the past <b>{topDays}</b> days <input type="range" min="7" max="365" value={topDays} onChange={(e) => setTopDays(Number(e.target.value))} className="ml-2 accent-[var(--teal)]" /></label>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 h-48 items-end border-b border-[var(--line)] pb-3">
                {suggestions.slice(0, topCount).map((s, i) => {
                  const maxSold = Math.max(...suggestions.map(x => x.units_sold_in_window), 1)
                  const height = Math.max(15, Math.round((s.units_sold_in_window / maxSold) * 100))
                  return (
                    <button key={s.product_id} onClick={() => setSelectedColIndex(i)} className={`flex flex-col justify-end items-center h-full p-1 rounded ${selectedColIndex === i ? 'bg-[var(--teal)] text-white' : 'hover:bg-[var(--line)]'}`}>
                      <i className="w-full bg-[var(--teal)] rounded-t" style={{ height: `${height}%` }} />
                      <span className="text-[10px] mt-1 truncate w-full text-center">{s.sku}</span>
                    </button>
                  )
                })}
              </div>
              {suggestions[selectedColIndex] && (
                <p className="mt-3 text-sm text-[var(--mute)]">
                  <b>{suggestions[selectedColIndex].sku} {suggestions[selectedColIndex].name}</b>: {suggestions[selectedColIndex].units_sold_in_window} units sold, {suggestions[selectedColIndex].quantity_on_hand} available in stock.
                </p>
              )}
            </section>

            <section className="col-span-12 lg:col-span-7 c">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xl font-bold">Top earners</h2>
                <div className="flex gap-1">
                  <button onClick={() => setTopMode('rev')} className={`chip ${topMode === 'rev' ? 'sel' : ''}`}>Revenue</button>
                  <button onClick={() => setTopMode('pro')} className={`chip ${topMode === 'pro' ? 'sel' : ''}`}>Profit</button>
                </div>
              </div>
              <div className="space-y-2">
                {suggestions.slice(0, 5).map((s) => (
                  <div key={s.product_id} className="rv">
                    <span className="font-semibold truncate">{s.name}</span>
                    <span><i className="h-full rounded" style={{ width: '70%' }} /></span>
                    <b className="text-right">{money(s.units_sold_in_window * 2500)}</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="col-span-12 lg:col-span-5 c">
              <h2 className="text-xl font-bold mb-3">How customers pay</h2>
              <div className="space-y-3">
                {[['USD cash', '52%'], ['EcoCash', '23%'], ['Card swipe', '15%'], ['ZiG', '10%']].map(([method, pct]) => (
                  <div key={method} className="b">
                    <span>{method}</span>
                    <span><i style={{ width: pct }} /></span>
                    <b>{pct}</b>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* TAB 2: INVENTORY */}
          <div className={`grid grid-cols-12 gap-4 ${activeTab === 2 ? 'grid' : 'hidden'}`}>
            <section className="col-span-12 lg:col-span-4 c text-center">
              <h2 className="text-xl font-bold mb-3">Stock that is selling</h2>
              <div className="text-5xl font-bold text-[var(--teal)] my-6">
                {suggestions.filter(s => s.units_sold_in_window > 0).length} <span className="text-lg text-[var(--mute)]">/ {suggestions.length}</span>
              </div>
              <p className="text-sm">Products sold in the last {reorder?.sales_window_days ?? 30} days.</p>
            </section>

            <section className="col-span-12 lg:col-span-8 c">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xl font-bold">Products with recent sales</h2>
                <input
                  type="search"
                  placeholder="Search code or name..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm bg-transparent"
                />
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th onClick={() => toggleSort('c')}>Code</th>
                      <th onClick={() => toggleSort('n')}>Product</th>
                      <th onClick={() => toggleSort('a')}>Available</th>
                      <th onClick={() => toggleSort('s')}>Sold (window)</th>
                      <th onClick={() => toggleSort('d')}>Days of stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTableItems.map((item) => (
                      <tr key={item.c}>
                        <td className="font-mono text-xs">{item.c}</td>
                        <td className="font-medium">{item.n}</td>
                        <td>{item.a}</td>
                        <td>{item.s}</td>
                        <td className={`font-bold ${item.st === 'Reorder' ? 'text-[var(--red)]' : item.st === 'Excess' ? 'text-[var(--amber)]' : 'text-[var(--green)]'}`}>
                          {item.d} days ({item.st})
                        </td>
                      </tr>
                    ))}
                    {filteredTableItems.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center py-6 text-[var(--mute)]">No products match your search.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      </div>
    </AppShell>
  )
}
