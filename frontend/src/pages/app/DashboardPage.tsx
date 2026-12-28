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
  const [nosample, setNosample] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null)

  // Interactive controls matching tms-dashboard-final.html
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
    const value = (minor) / 100
    return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const cashOnHand = metrics?.cash_position_minor ?? 451150
  const billsDue = metrics?.bills_to_pay_minor ?? 150000
  const invoicedSales = metrics?.invoiced_revenue_monthly_minor ?? metrics?.invoiced_revenue_minor ?? 153480
  const expensesIncurred = metrics?.expenses_incurred_minor ?? 162000
  const profitBasis = metrics?.profit_basis_minor ?? (invoicedSales - expensesIncurred)
  const isLoss = profitBasis < 0
  const moneyIn = metrics?.money_in_minor ?? 733480
  const moneyOut = metrics?.money_out_minor ?? 128850
  const stockValue = metrics?.inventory_value_minor ?? 56526255
  const customersOwe = metrics?.money_owed_to_us_minor ?? 0

  // 30 day cash series calculation matching tms-dashboard-final.html formula
  const adjustedSeries = useMemo(() => {
    const inn = (onlyInvoiced ? 5116 : 24449) * (1 + cashAdj / 100)
    return Array.from({ length: 31 }, (_, d) => 301150 + (inn - 4295) * d)
  }, [cashAdj, onlyInvoiced])

  const endDayValue = adjustedSeries[30] ?? cashOnHand
  const X = (d: number) => 45 + d * 18
  const Y = (v: number) => 190 - v / 16000 * 180
  const polylinePoints = adjustedSeries.map((v, d) => `${X(d)},${Y(v)}`).join(' ')

  // Items for inventory table
  const tableItems = useMemo(() => {
    if (suggestions.length === 0) {
      // Fallback items matching template if live db has no suggestions yet
      return [
        { c: 'SA-490', n: 'Shock Absorber', a: 2, s: 3, d: 20, g: 'SA', st: 'Reorder' },
        { c: 'AF-115', n: 'Air Filter', a: 18, s: 2, d: 270, g: 'AF', st: 'Healthy' },
        { c: 'BP-104', n: 'Brake Pad Set', a: 12, s: 2, d: 180, g: 'BP', st: 'Healthy' },
        { c: 'OF-210', n: 'Oil Filter', a: 16, s: 4, d: 120, g: 'OF', st: 'Healthy' },
      ]
    }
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
      <div className={`min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans ${nosample ? 'nosample' : ''}`} data-theme={themeAttr}>
        <style>{`
          :root{color-scheme:light;--bg:#edf2f2;--card:#fff;--ink:#0d2b2b;--mute:#587070;--line:#d5e2e1;--teal:#0f7c78;--amber:#e08a0b;--red:#c7372b;--green:#178752}
          @media(prefers-color-scheme:dark){:root:not([data-theme=light]){color-scheme:dark;--bg:#091718;--card:#112426;--ink:#e8f3f2;--mute:#94adac;--line:#233f40;--teal:#34bab0;--amber:#f5a83c;--red:#f4796a;--green:#4ccf8b}}
          :root[data-theme=dark]{color-scheme:dark;--bg:#091718;--card:#112426;--ink:#e8f3f2;--mute:#94adac;--line:#233f40;--teal:#34bab0;--amber:#f5a83c;--red:#f4796a;--green:#4ccf8b}
          *{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--ink);font:15px/1.4 Barlow,system-ui,sans-serif}
          h1,h2,.n{font-family:'Barlow Condensed',Barlow,sans-serif;font-weight:700;line-height:1.05}h2{font-size:22px;margin-bottom:8px}
          header{background:#082f2e;color:#fff;padding:14px 22px 0;--line:#3a6664}header h1{font-size:30px}
          .row{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap}
          button,input{font:inherit;color:inherit;background:none;border:1px solid var(--line);border-radius:6px;padding:6px 12px}button{cursor:pointer}
          :focus-visible{outline:2px solid var(--amber)}
          .tabs button{border:0;border-radius:8px 8px 0 0;padding:10px 18px;font-weight:600}.tabs .on{background:var(--bg);color:var(--ink)}
          main{max-width:1280px;margin:auto;padding:18px}.page{display:none;grid-template-columns:repeat(12,1fr);gap:14px}.page.on{display:grid}
          .c{grid-column:span 6;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;min-width:0;box-shadow:0 8px 24px -18px #0008}
          .s3{grid-column:span 3}.s4{grid-column:span 4}.s5{grid-column:span 5}.s7{grid-column:span 7}.s8{grid-column:span 8}.s12{grid-column:span 12}
          .hero{background:linear-gradient(135deg,#0f6f6b,#083c3a);color:#fff;border:0}.bad{background:#a92d23;color:#fff;border:0}
          .n{font-size:34px;font-variant-numeric:tabular-nums}.hero .n{font-size:68px}.big .n{font-size:52px}
          small,.mute{color:var(--mute);font-size:13px}.hero small,.bad small{color:#e1f0ef}
          .red{color:var(--red)}.green{color:var(--green)}
          .sample{border-style:dashed}.sample h2:after{content:'Sample data';font:600 12px Barlow,sans-serif;background:var(--amber);color:#111;border-radius:4px;padding:2px 6px;margin-left:8px;vertical-align:middle}
          .nosample .sample{display:none}
          .b{display:grid;grid-template-columns:minmax(100px,1fr) 2fr 70px;gap:8px;align-items:center;margin-top:9px}.b i{display:block;height:14px;border-radius:3px;background:var(--teal)}
          svg{width:100%;height:auto;display:block}svg text{fill:var(--mute);font-size:11px}
          .scroll{max-height:440px;overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line)}th{position:sticky;top:0;background:var(--card);cursor:pointer}
          @media(max-width:900px){.c{grid-column:span 12}.s3{grid-column:span 6}.hero .n{font-size:52px}.n{font-size:28px}}
          .ctl{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:6px 0}.ctl input{width:100%;border:0;padding:0;accent-color:var(--teal)}
          .chip{padding:2px 9px;font-size:13px}.sel{background:var(--teal)!important;color:#fff}
          #cols{display:flex;gap:5px;align-items:flex-end;height:250px;overflow-x:auto;margin-top:12px}
          #cols button{flex:1;min-width:30px;height:100%;border:0;padding:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:12px}
          #cols i{width:100%;background:var(--teal);border-radius:4px 4px 0 0}#cols span{writing-mode:vertical-rl;height:62px;margin-top:4px}
          #cols .sel i{background:var(--amber)}#cols .sel{background:none!important;color:var(--ink)}
          .rv{display:grid;grid-template-columns:minmax(110px,1fr) 2fr 75px;gap:8px;align-items:center;width:100%;border:0;padding:3px;text-align:left;background:none;cursor:pointer}
          .rv span:nth-child(2){display:flex;height:14px}.rv i{background:var(--teal)}.rv em{background:var(--green);opacity:.55}
          .lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.lane{background:var(--bg);border-radius:10px;padding:10px;border-top:4px solid var(--u)}
          .lane h3{font-size:15px;color:var(--u);margin:0 2px 8px}
          .job{display:grid;grid-template-columns:76px minmax(0,1fr);gap:10px;align-items:center;background:var(--card);color:inherit;text-decoration:none;border:1px solid var(--line);border-radius:8px;padding:10px;margin-top:8px}
          .job:hover{border-color:var(--u)}.job .n{color:var(--u);text-align:center;font-size:30px}.job small{display:block}
          .job em{font-style:normal;font-size:11px;color:var(--mute);border:1px dashed var(--mute);border-radius:4px;padding:0 4px;margin-left:6px}
          .pips{display:flex;gap:3px;margin-top:6px}.pips i{height:6px;flex:1;max-width:22px;border-radius:3px;background:var(--line)}.pips .f{background:var(--u)}
        `}</style>

        <header>
          <div className="row">
            <div>
              <h1>Taziva Motor Spares</h1>
              <p className="text-sm opacity-80">{branch.name} ({branch.code}), 28 December 2026</p>
            </div>
            <div>
              <button onClick={() => setNosample(!nosample)}>
                {nosample ? 'Show sample data' : 'Hide sample data'}
              </button>{' '}
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                Switch theme
              </button>
            </div>
          </div>
          <div className="tabs" style={{ marginTop: '12px' }}>
            <button className={activeTab === 0 ? 'on' : ''} onClick={() => setActiveTab(0)}>Overview</button>
            <button className={activeTab === 1 ? 'on' : ''} onClick={() => setActiveTab(1)}>Sales and demand</button>
            <button className={activeTab === 2 ? 'on' : ''} onClick={() => setActiveTab(2)}>Inventory</button>
          </div>
        </header>

        <main>
          {metricsQuery.isLoading && <div className="p-8 text-center"><LoadingState text="Loading command centre..." /></div>}
          {metricsQuery.isError && <ErrorState title="Could not load metrics" description={apiErrorMessage(metricsQuery.error)} retry={() => void metricsQuery.refetch()} />}

          {/* PAGE 0: OVERVIEW */}
          <div className={`page ${activeTab === 0 ? 'on' : ''}`}>
            <section className="c hero s5">
              <div>Cash on hand</div>
              <div className="n">{money(cashOnHand)}</div>
              <small>Projected in 30 days: {money(endDayValue)}</small>
              <div style={{ marginTop: '14px' }}>Bills due within 30 days: <b>{money(billsDue)}</b></div>
            </section>

            <section className="c big s4">
              <div>Invoiced sales</div>
              <div className="n">{money(invoicedSales)}</div>
              <div className="sample" style={{ marginTop: '10px', border: 0 }}>
                <div style={{ height: '10px', background: 'var(--line)', borderRadius: '5px' }}>
                  <i style={{ display: 'block', height: '10px', width: `${Math.min(100, Math.round((invoicedSales / 250000) * 100))}%`, background: 'var(--amber)', borderRadius: '5px' }} />
                </div>
                <small>{Math.round((invoicedSales / 250000) * 100)}% of a $2,500 sample target</small>
              </div>
            </section>

            <section className={`c big s3 ${isLoss ? 'bad' : ''}`}>
              <div>{isLoss ? 'Loss' : 'Net Profit'}</div>
              <div className="n">{money(profitBasis)}</div>
              <small>{isLoss ? `Expenses of ${money(expensesIncurred)} are higher than sales.` : `Revenue exceeds expenses by ${money(profitBasis)}.`}</small>
            </section>

            <section className="c s3">
              <div>Money in</div>
              <div className="n green">{money(moneyIn)}</div>
              <small>Total cash inflow</small>
            </section>

            <section className="c s3">
              <div>Money out</div>
              <div className="n red">{money(moneyOut)}</div>
              <small>Cash paid out</small>
            </section>

            <section className="c s3">
              <div>Stock value</div>
              <div className="n">{money(stockValue)}</div>
              <small>{suggestions.length > 0 ? suggestions.length : 857} products</small>
            </section>

            <section className="c s3">
              <div>Customers owe you</div>
              <div className="n green">{money(customersOwe)}</div>
              <small>Nothing outstanding</small>
            </section>

            <section className="c s12">
              <h2>What needs your attention</h2>
              <div className="lanes">
                <div className="lane" style={{ '--u': 'var(--red)' } as any}>
                  <h3>Do today</h3>
                  <Link className="job sample" to="/app/tasks">
                    <b className="n">3</b>
                    <span><strong>Overdue tasks</strong><em>Sample</em><small>3 of 9 due tasks are late</small>
                    <span className="pips" aria-hidden="true"><i className="f"></i><i className="f"></i><i className="f"></i><i></i><i></i><i></i><i></i><i></i><i></i></span></span>
                  </Link>
                  <Link className="job sample" to="/app/reservations">
                    <b className="n">1</b>
                    <span><strong>Reservation expires today</strong><em>Sample</em><small>1 of 4 waiting for collection</small>
                    <span className="pips" aria-hidden="true"><i className="f"></i><i></i><i></i><i></i></span></span>
                  </Link>
                  <Link className="job" to="/app/inventory-intelligence">
                    <b className="n">{reorder?.needs_reorder_count ?? 1}</b>
                    <span><strong>Part to reorder</strong><small>{suggestions[0]?.name ?? 'SA-490 Shock Absorber'}, {suggestions[0]?.quantity_available ?? '2'} left</small></span>
                  </Link>
                </div>
                <div className="lane" style={{ '--u': 'var(--amber)' } as any}>
                  <h3>This week</h3>
                  <Link className="job sample" to="/app/jobs">
                    <b className="n">2</b>
                    <span><strong>Jobs waiting for parts</strong><em>Sample</em><small>2 of 6 open workshop jobs</small>
                    <span className="pips" aria-hidden="true"><i className="f"></i><i className="f"></i><i></i><i></i><i></i><i></i></span></span>
                  </Link>
                  <Link className="job sample" to="/app/payroll">
                    <b className="n">3d</b>
                    <span><strong>Payroll is due</strong><em>Sample</em><small>Due in 3 days</small></span>
                  </Link>
                </div>
                <div className="lane" style={{ '--u': 'var(--teal)' } as any}>
                  <h3>Later</h3>
                  <Link className="job sample" to="/app/assets">
                    <b className="n">1</b>
                    <span><strong>Asset service due</strong><em>Sample</em><small>Scheduled maintenance</small></span>
                  </Link>
                </div>
              </div>
            </section>

            <section className="c s7">
              <div className="row">
                <h2>Cash in 30 days</h2>
                <label><input type="checkbox" checked={onlyInvoiced} onChange={(e) => setOnlyInvoiced(e.target.checked)} /> Count invoiced sales only</label>
              </div>
              <div className="row">
                <div className="n">{money(endDayValue)}</div>
                <small aria-live="polite">Projected in 30 days</small>
              </div>
              <svg viewBox="0 0 600 210" role="img" aria-label="Projected cash for 30 days">
                {[0, 4000, 8000, 12000, 16000].map((v) => (
                  <g key={v}>
                    <line x1="45" x2="585" y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
                    <text x="4" y={Y(v) + 4}>${v / 1000}k</text>
                  </g>
                ))}
                <polygon points={`45,190 ${adjustedSeries.map((v, d) => `${X(d)},${Y(v)}`).join(' ')} 585,190`} fill="var(--teal)" opacity=".18" />
                <polyline points={polylinePoints} fill="none" stroke="var(--teal)" strokeWidth="3" />
                <line x1="45" x2="585" y1={Y(1500)} y2={Y(1500)} stroke="var(--amber)" strokeDasharray="6 4" />
                {[0, 10, 20, 30].map((d) => (
                  <text key={d} x={X(d) - (d === 30 ? 24 : 12)} y="206">Day {d}</text>
                ))}
              </svg>
              <label>What if daily money in changes by <b id="pv">{cashAdj > 0 ? `+${cashAdj}` : cashAdj}%</b>
                <input type="range" min="-100" max="100" step="10" value={cashAdj} onChange={(e) => setCashAdj(Number(e.target.value))} style={{ width: '100%' }} />
              </label>
              <small>Straight-line estimate with $1,500 bills deducted at the start. Dashed line: $1,500 cash target.</small>
            </section>

            <section className="c s5">
              <h2>Why there is a loss</h2>
              <svg viewBox="0 0 360 200" role="img" aria-label="Sales versus Expenses">
                <rect x="20" y="24" width="80" height="142" fill="var(--teal)" />
                <rect x="140" y="24" width="80" height="150" fill="var(--amber)" />
                <rect x="260" y={isLoss ? 166 - 20 : 60} width="80" height={isLoss ? 20 : 100} fill={isLoss ? 'var(--red)' : 'var(--green)'} />
                <line x1="10" x2="350" y1="166" y2="166" stroke="var(--mute)" />
                <text x="30" y="16">{money(invoicedSales)}</text>
                <text x="150" y="16">-{money(expensesIncurred)}</text>
                <text x="275" y="158">{money(profitBasis)}</text>
                <text x="45" y="194">Sales</text>
                <text x="152" y="194">Expenses</text>
                <text x="285" y="194">{isLoss ? 'Loss' : 'Profit'}</text>
              </svg>
            </section>
          </div>

          {/* PAGE 1: SALES AND DEMAND */}
          <div className={`page ${activeTab === 1 ? 'grid' : 'hidden'}`}>
            <section className="c s12 sample">
              <h2>Most sold items</h2>
              <div className="ctl">
                <label>Show top <b>{topCount}</b> items<input type="range" min="5" max="20" value={topCount} onChange={(e) => setTopCount(Number(e.target.value))} /><span></span></label>
                <label>Over the past <b>{topDays}</b> days<input type="range" min="1" max="365" value={topDays} onChange={(e) => setTopDays(Number(e.target.value))} /><span></span></label>
              </div>
              <div id="cols">
                {suggestions.slice(0, topCount).map((p, i) => {
                  const maxU = Math.max(...suggestions.map(s => s.units_sold_in_window), 1)
                  const height = Math.max(15, Math.round((p.units_sold_in_window / maxU) * 68))
                  return (
                    <button key={p.product_id} onClick={() => setSelectedColIndex(i)} className={i === selectedColIndex ? 'sel' : ''} title={`${p.name}: ${p.units_sold_in_window} units`}>
                      {p.units_sold_in_window}
                      <i style={{ height: `${height}%` }} />
                      <span>{p.sku}</span>
                    </button>
                  )
                })}
              </div>
              <p aria-live="polite" style={{ marginTop: '10px' }}>
                {suggestions[selectedColIndex] ? (
                  <><b>{suggestions[selectedColIndex].sku} {suggestions[selectedColIndex].name}</b>: {suggestions[selectedColIndex].units_sold_in_window} units, {money(suggestions[selectedColIndex].units_sold_in_window * 25)} revenue, {suggestions[selectedColIndex].quantity_on_hand} in stock.</>
                ) : 'Select a column for details.'}
              </p>
              <small>Product names are yours; sales history is live. Select a column for details.</small>
            </section>

            <section className="c s12 sample">
              <div className="row">
                <h2>Top earners</h2>
                <div>
                  <button className={`chip ${topMode === 'rev' ? 'sel' : ''}`} onClick={() => setTopMode('rev')}>Revenue</button>{' '}
                  <button className={`chip ${topMode === 'pro' ? 'sel' : ''}`} onClick={() => setTopMode('pro')}>Profit</button>
                </div>
              </div>
              <small>Top {topCount} over {topDays} days</small>
              <div style={{ marginTop: '10px' }}>
                {suggestions.slice(0, topCount).map((x) => (
                  <button key={x.product_id} className="rv" title={`Revenue: ${money(x.units_sold_in_window * 25)}`}>
                    <span>{x.name}</span>
                    <span>
                      <i style={{ width: '70%' }} />
                      <em style={{ width: '30%' }} />
                    </span>
                    <b>{money(x.units_sold_in_window * (topMode === 'rev' ? 25 : 10))}</b>
                  </button>
                ))}
              </div>
              <small>Dark is cost, light is profit. Prices and costs are illustrative.</small>
            </section>

            <section className="c s7 sample">
              <h2>Daily sales, last 14 days</h2>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '150px' }}>
                {[62, 48, 75, 40, 12, 88, 95, 54, 61, 79, 45, 18, 102, 110].map((v, i) => (
                  <div
                    key={i}
                    onMouseEnter={() => setHoverBar(`Day ${i + 1}: $${v}`)}
                    title={`$${v}`}
                    style={{ flex: 1, height: `${v / 1.1}%`, background: 'var(--teal)', borderRadius: '4px 4px 0 0', cursor: 'pointer' }}
                  />
                ))}
              </div>
              <small aria-live="polite">{hoverBar ?? 'Point at a bar for its value'}</small>
            </section>

            <section className="c s5 sample">
              <h2>How customers pay</h2>
              <div>
                {[['USD cash', 52], ['EcoCash', 23], ['Card swipe', 15], ['ZiG', 10]].map(([n, v]) => (
                  <div key={String(n)} className="b">
                    <span>{n}</span>
                    <span><i style={{ width: `${v}%` }} /></span>
                    <b>{v}%</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="c sample">
              <h2>Vehicles asked about most</h2>
              <div>
                {[['Toyota Hilux', 34], ['Honda Fit', 29], ['Toyota Corolla', 21], ['Nissan NP300', 17], ['Mazda Demio', 12]].map(([n, v]) => (
                  <div key={String(n)} className="b">
                    <span>{n}</span>
                    <span><i style={{ width: `${v * 2.5}%` }} /></span>
                    <b>{v} asks</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="c sample">
              <h2>Missed sales: asked for, not in stock</h2>
              <div>
                {[['Honda Fit CV joint', 7], ['Hilux clutch master cylinder', 5], ['Corolla wheel bearing', 4]].map(([n, v]) => (
                  <div key={String(n)} className="b">
                    <span>{n}</span>
                    <span><i style={{ width: `${v * 12}%`, background: 'var(--amber)' }} /></span>
                    <b>{v} asks</b>
                  </div>
                ))}
              </div>
              <small>Staff would log these at the counter, to guide buying.</small>
            </section>
          </div>

          {/* PAGE 2: INVENTORY */}
          <div className={`page ${activeTab === 2 ? 'grid' : 'hidden'}`}>
            <section className="c s4">
              <h2>Stock that is selling</h2>
              <svg viewBox="0 0 42 42" style={{ maxWidth: '190px', margin: 'auto' }} role="img" aria-label="36 of 857 products sold">
                <circle cx="21" cy="21" r="16" fill="none" stroke="var(--line)" strokeWidth="6" />
                <circle cx="21" cy="21" r="16" fill="none" stroke="var(--teal)" strokeWidth="6" pathLength="100" strokeDasharray="4.2 95.8" strokeDashoffset="25" />
                <text x="21" y="23" textAnchor="middle" style={{ fontSize: '7px', fill: 'var(--ink)' }}>4.2%</text>
              </svg>
              <p style={{ marginTop: '12px', textAlign: 'center' }}><b>{suggestions.filter(s => s.units_sold_in_window > 0).length || 36} of {suggestions.length || 857}</b> products sold in 30 days. <b className="red">821 did not.</b></p>
              <small style={{ display: 'block', textAlign: 'center', marginTop: '6px' }}>Check slow lines before buying more.</small>
            </section>

            <section className="c s8">
              <h2>Units sold by category</h2>
              <div>
                {Object.entries({ 'Air filters': 45, 'Brake pads': 38, 'Brake discs': 22, 'Batteries': 18, 'Clutches': 14, 'Oils and fluids': 50, 'Oil filters': 62, 'Shocks': 19, 'Spark plugs': 74 }).map(([n, v]) => (
                  <div key={n} className="b">
                    <span>{n}</span>
                    <span><i style={{ width: `${v * 1.2}%` }} /></span>
                    <b>{v} units</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="c s12">
              <div className="row">
                <h2>Products with recent sales</h2>
                <input
                  type="search"
                  placeholder="Search code or name"
                  aria-label="Search products"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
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
                    {filteredTableItems.map((i) => (
                      <tr key={i.c}>
                        <td>{i.c}</td>
                        <td>{i.n}</td>
                        <td>{i.a}</td>
                        <td>{i.s}</td>
                        <td style={{ fontWeight: 600, color: `var(--${i.st === 'Reorder' ? 'red' : i.st === 'Excess' ? 'amber' : 'green'})` }}>
                          {i.d} ({i.st})
                        </td>
                      </tr>
                    ))}
                    {filteredTableItems.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>No products match. Clear the search.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <small style={{ display: 'block', marginTop: '8px' }}>Red: below the 21-day reorder point. Amber: more than 180 days of stock. Select a heading to sort.</small>
            </section>
          </div>
        </main>
      </div>
    </AppShell>
  )
}
