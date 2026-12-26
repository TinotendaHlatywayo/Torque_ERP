import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router-dom"
import { AppShell } from "@/components/layout/AppShell"
import { ErrorState, LoadingState, PermissionDeniedState } from "@/components/feedback/StateComponents"
import { BreakdownBars, CashFlowChart, LineChart } from "@/components/ui/AnalyticsCharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { useActiveBranch } from "@/hooks/useActiveBranch"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import type {
  FinancialAnalytics,
  FinancialResponse,
  RevenueForecast,
  RevenueForecastResponse,
} from "@/lib/analytics"

function formatMoney(minor: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

function formatPercent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(2)}%`
}

function movingAverage(values: number[], window: number) {
  return values.map((_, index) => {
    const from = Math.max(0, index - window + 1)
    const slice = values.slice(from, index + 1)

    return Math.round(slice.reduce((total, value) => total + value, 0) / slice.length)
  })
}

function QualityWarnings({ warnings }: { warnings: Array<{ code: string; message: string }> }) {
  if (warnings.length === 0) {
    return null
  }

  return (
    <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
      <p className="font-bold">Model and data notes</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {warnings.map((warning) => <li key={warning.code}>{warning.message}</li>)}
      </ul>
    </div>
  )
}

function AccuracyGrid({ forecast, currency }: { forecast: RevenueForecast; currency: string }) {
  const accuracy = forecast.accuracy

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">Selected model</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{forecast.selected_model?.label ?? "Not available"}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">Mean absolute error</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{accuracy ? formatMoney(accuracy.mae, currency) : "—"}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">RMSE</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{accuracy ? formatMoney(accuracy.rmse, currency) : "—"}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">Directional accuracy</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{formatPercent(accuracy?.directional_accuracy ?? null)}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">MAPE</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{formatPercent(accuracy?.mape ?? null)}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">R²</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{accuracy?.r2 === null || !accuracy ? "—" : accuracy.r2.toFixed(3)}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">Tolerance accuracy</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{accuracy ? formatPercent(accuracy.tolerance_accuracy) : "—"}</dd>
      </div>
      <div className="hairline-card rounded-lg p-4">
        <dt className="data-label">Recent trend</dt>
        <dd className="mt-2 font-display text-xl font-bold text-brand-ink">{formatPercent(forecast.recent_trend_percent)}</dd>
      </div>
    </dl>
  )
}

function FinancialCharts({ data }: { data: FinancialAnalytics }) {
  const labels = data.series.map((day) => day.date)
  const revenue = data.series.map((day) => day.revenue_minor)
  const cashFlow = data.series.map((day) => day.net_cash_flow_minor)
  const cumulative = data.series.map((day) => day.cumulative_cash_minor)

  return (
    <div className="space-y-4">
      <LineChart
        id="revenue-trend"
        title="Revenue trend"
        description={`Daily posted sales with a 7-day moving average over ${data.history_window_days} days.`}
        labels={labels}
        series={[
          { id: "revenue", label: "Revenue", values: revenue, stroke: "#10151a" },
          { id: "moving-average", label: "7-day average", values: movingAverage(revenue, 7), stroke: "#e4572e", dashed: true },
        ]}
        unit={data.currency_code}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <CashFlowChart
          id="cash-flow"
          title="Net cash flow"
          description="Daily cash movements, excluding internal transfers."
          labels={labels}
          values={cashFlow}
          unit={`${data.currency_code} minor units`}
        />
        <LineChart
          id="cumulative-cash"
          title="Cumulative cash movement"
          description="Running net cash movement across the selected window."
          labels={labels}
          series={[{ id: "cumulative", label: "Cumulative cash", values: cumulative, stroke: "#0f7a69" }]}
          unit={data.currency_code}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <BreakdownBars
          title="Expense categories"
          emptyLabel="No expenses were recorded in this window."
          rows={data.breakdown.expenses_by_category.map((row) => ({ label: row.category, value: row.amount_minor, detail: `${row.entry_count} entries` }))}
          formatValue={(value) => formatMoney(value, data.currency_code)}
        />
        <BreakdownBars
          title="Top products by revenue"
          emptyLabel="No posted product sales were recorded in this window."
          rows={data.breakdown.top_products.map((row) => ({ label: `${row.sku} · ${row.name}`, value: row.revenue_minor, detail: `${row.units_sold} units` }))}
          formatValue={(value) => formatMoney(value, data.currency_code)}
        />
      </div>
    </div>
  )
}

function ForecastEvaluation({ forecast, currency }: { forecast: RevenueForecast; currency: string }) {
  return (
    <div className="space-y-4">
      <AccuracyGrid forecast={forecast} currency={currency} />
      {forecast.forecast.length > 0 ? (
        <LineChart
          id="revenue-forecast"
          title="Revenue forecast"
          description={`${forecast.horizon_days}-day projection from the model selected by rolling-origin backtesting.`}
          labels={forecast.forecast.map((point) => point.date)}
          series={[{ id: "forecast", label: "Predicted revenue", values: forecast.forecast.map((point) => point.predicted), stroke: "#e4572e" }]}
          band={{
            lower: forecast.forecast.map((point) => point.lower),
            upper: forecast.forecast.map((point) => point.upper),
          }}
          unit={`${currency} minor units`}
        />
      ) : null}
      <Card className="hairline-card">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-brand-ink">Model comparison</CardTitle>
          <p className="text-sm text-brand-muted">
            {forecast.backtest.origins} rolling-origin validation points. {forecast.selected_model?.selection_rule ?? "No model was selected."}
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <caption className="sr-only">Revenue forecast model backtest results</caption>
              <thead>
                <tr className="border-b border-brand-line text-xs uppercase tracking-wide text-brand-muted">
                  <th scope="col" className="p-2">Model</th>
                  <th scope="col" className="p-2">MAE</th>
                  <th scope="col" className="p-2">RMSE</th>
                  <th scope="col" className="p-2">MAPE</th>
                  <th scope="col" className="p-2">R²</th>
                  <th scope="col" className="p-2">Directional</th>
                  <th scope="col" className="p-2">Bias</th>
                </tr>
              </thead>
              <tbody>
                {forecast.evaluations.map((evaluation) => (
                  <tr
                    key={evaluation.key}
                    className={evaluation.key === forecast.selected_model?.key ? "border-b border-brand-line bg-brand-signal/5 font-bold" : "border-b border-brand-line/60"}
                  >
                    <th scope="row" className="p-2 text-left">
                      {evaluation.label}
                      {evaluation.key === forecast.selected_model?.key ? <span className="ml-2 rounded bg-brand-signal px-2 py-0.5 text-[10px] uppercase text-white">Selected</span> : null}
                    </th>
                    <td className="p-2">{formatMoney(evaluation.metrics.mae, currency)}</td>
                    <td className="p-2">{formatMoney(evaluation.metrics.rmse, currency)}</td>
                    <td className="p-2">{formatPercent(evaluation.metrics.mape)}</td>
                    <td className="p-2">{evaluation.metrics.r2 === null ? "—" : evaluation.metrics.r2.toFixed(3)}</td>
                    <td className="p-2">{formatPercent(evaluation.metrics.directional_accuracy)}</td>
                    <td className="p-2">{formatMoney(evaluation.metrics.bias, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <div className="hairline-card rounded-xl p-5 text-sm leading-relaxed text-brand-muted">
        <p className="font-bold text-brand-ink">How this forecast is evaluated</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {forecast.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
          {forecast.backtest.interval ? <li>Interval basis: {forecast.backtest.interval}.</li> : null}
        </ul>
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const { activeBranch, isLoading: isBranchLoading } = useActiveBranch()
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10))
  const branchId = activeBranch?.id
  const canViewFinance = activeBranch?.permissions.includes("branch.finance.view") ?? false
  const querySuffix = `?as_of=${asOf}`

  const financialQuery = useQuery({
    queryKey: ["branch-financial-analytics", branchId, asOf],
    queryFn: async () => {
      const response = await api.get<FinancialResponse>(`/api/branches/${branchId}/analytics/financial${querySuffix}`)
      return response.data.data
    },
    enabled: Boolean(branchId && canViewFinance),
  })

  const forecastQuery = useQuery({
    queryKey: ["branch-revenue-forecast", branchId, asOf],
    queryFn: async () => {
      const response = await api.get<RevenueForecastResponse>(`/api/branches/${branchId}/analytics/revenue-forecast${querySuffix}`)
      return response.data.data
    },
    enabled: Boolean(branchId && canViewFinance),
  })

  const financial = financialQuery.data
  const forecast = forecastQuery.data
  const currency = financial?.currency_code ?? forecast?.currency_code ?? "USD"

  return (
    <AppShell>
      <div className="space-y-6 pb-12">
        <div className="hairline-card relative overflow-hidden rounded-2xl">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-signal" aria-hidden="true" />
          <PageHeader
            className="border-b-0 px-6 py-7 sm:px-8"
            eyebrow="Financial intelligence"
            title="Analytics and forecasting"
            description="Revenue, cash flow and model-backed projections built from this branch's own ERP history."
            actions={
              <div className="space-y-1">
                <Label htmlFor="analytics-as-of" className="data-label">As of</Label>
                <Input id="analytics-as-of" type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} className="min-h-11" />
              </div>
            }
          />
          {canViewFinance ? (
            <div className="flex flex-wrap gap-4 border-t border-brand-line px-6 py-4 text-sm font-bold text-brand-signal-deep sm:px-8">
              <Link to="/app/inventory-intelligence" className="hover:underline">Inventory intelligence</Link>
              <Link to="/app" className="hover:underline">Operations dashboard</Link>
            </div>
          ) : null}
        </div>

        {isBranchLoading || ((canViewFinance) && (financialQuery.isLoading || forecastQuery.isLoading)) ? <LoadingState text="Loading analytics..." /> : null}
        {!canViewFinance && !isBranchLoading ? <PermissionDeniedState description="Your role does not include permission to view finance analytics." /> : null}
        {financialQuery.isError ? (
          <ErrorState title="Financial analytics could not be loaded" description={apiErrorMessage(financialQuery.error)} retry={() => void financialQuery.refetch()} />
        ) : null}
        {forecastQuery.isError ? (
          <ErrorState title="Forecast could not be loaded" description={apiErrorMessage(forecastQuery.error)} retry={() => void forecastQuery.refetch()} />
        ) : null}

        {financial ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Window revenue" value={formatMoney(financial.summary.window_revenue_minor, currency)} detail={`${financial.history_window_days}-day window`} />
              <StatCard label="Net cash flow" value={formatMoney(financial.summary.window_net_cash_flow_minor, currency)} tone="signal" />
              <StatCard label="Profit basis" value={formatMoney(financial.summary.window_profit_basis_minor, currency)} tone="accent" />
              <StatCard label="Receivables" value={formatMoney(financial.summary.money_owed_to_us_minor, currency)} />
              <StatCard label="Bills to pay" value={formatMoney(financial.summary.bills_to_pay_minor, currency)} tone="signal" />
              <StatCard label="Cash position" value={formatMoney(financial.summary.cash_position_minor, currency)} tone="accent" />
            </div>
            <QualityWarnings warnings={financial.data_quality.warnings} />
            <FinancialCharts data={financial} />
          </>
        ) : null}

        {forecast ? (
          <section className="space-y-4" aria-labelledby="forecast-heading">
            <div>
              <p className="editorial-kicker">Machine learning</p>
              <h2 id="forecast-heading" className="section-title mt-2">Revenue forecast</h2>
              <p className="mt-1 text-sm text-brand-muted">
                {forecast.training_days} training days · {forecast.observed_revenue_minor.toLocaleString()} {currency} observed · best model selected by backtest
              </p>
            </div>
            <QualityWarnings warnings={forecast.data_quality.warnings} />
            <ForecastEvaluation forecast={forecast} currency={currency} />
          </section>
        ) : null}
      </div>
    </AppShell>
  )
}
