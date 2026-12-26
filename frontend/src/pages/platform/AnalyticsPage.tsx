import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { ErrorState, LoadingState, PermissionDeniedState } from "@/components/feedback/StateComponents"
import { LineChart } from "@/components/ui/AnalyticsCharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { useMe } from "@/hooks/useMe"
import api from "@/lib/api"
import { apiErrorMessage } from "@/lib/apiErrors"
import { fetchPlatformBranches } from "@/lib/platform"
import type { PlatformRevenueForecast, PlatformRevenueForecastResponse } from "@/lib/analytics"

function formatMoney(minor: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

function formatPercent(value: number | null | undefined) {
  return value === null || value === undefined ? "—" : `${value.toFixed(2)}%`
}

function statusClass(status: string) {
  if (status === "active") {
    return "rounded-full bg-brand-green/15 px-2.5 py-1 text-xs font-bold text-brand-green-deep"
  }

  if (status === "suspended") {
    return "rounded-full bg-brand-signal/15 px-2.5 py-1 text-xs font-bold text-brand-signal-deep"
  }

  return "rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-brand-muted"
}

export default function PlatformAnalyticsPage() {
  const meQuery = useMe()
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10))
  const isAdmin = Boolean(meQuery.data?.user.is_platform_admin)
  const canViewReports = isAdmin || (meQuery.data?.platform_permissions.includes("platform.reports.view") ?? false)

  const branchesQuery = useQuery({
    queryKey: ["platform", "branches"],
    queryFn: fetchPlatformBranches,
    enabled: canViewReports,
  })

  const platformId = branchesQuery.data?.[0]?.platform_id

  const forecastQuery = useQuery({
    queryKey: ["platform", "revenue-forecast", platformId, asOf],
    queryFn: async () => {
      const response = await api.get<PlatformRevenueForecastResponse>(
        `/api/platforms/${platformId}/analytics/revenue-forecast?as_of=${asOf}`,
      )
      return response.data.data
    },
    enabled: canViewReports && Boolean(platformId),
  })

  const forecast: PlatformRevenueForecast | undefined = forecastQuery.data

  return (
    <div className="min-h-screen bg-brand-surface p-3 md:p-5">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="hairline-card relative overflow-hidden rounded-2xl bg-brand-ink p-1 text-white">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-signal" aria-hidden="true" />
          <PageHeader
            className="border-b-0 px-5 py-6 text-white sm:px-7"
            eyebrow="Platform intelligence"
            title="Portfolio forecasting"
            description="Branch-level models, grouped by currency, with backtested accuracy and concentration signals across the platform."
            actions={
              <>
                <Link to="/platform" className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-4 text-sm font-bold hover:bg-white/10">
                  Platform console
                </Link>
                <div className="space-y-1">
                  <Label htmlFor="platform-analytics-as-of" className="data-label text-white/70">As of</Label>
                  <Input id="platform-analytics-as-of" type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} className="min-h-11" />
                </div>
              </>
            }
          />
        </div>

        {meQuery.isLoading || branchesQuery.isLoading || forecastQuery.isLoading ? <LoadingState text="Loading platform analytics..." /> : null}
        {!canViewReports && !meQuery.isLoading ? <PermissionDeniedState description="Your role does not include permission to view platform reports." /> : null}
        {branchesQuery.isError ? (
          <ErrorState title="Branches could not be loaded" description={apiErrorMessage(branchesQuery.error)} retry={() => void branchesQuery.refetch()} />
        ) : null}
        {forecastQuery.isError ? (
          <ErrorState title="Platform forecast could not be loaded" description={apiErrorMessage(forecastQuery.error)} retry={() => void forecastQuery.refetch()} />
        ) : null}

        {forecast ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Branches modelled" value={String(forecast.branch_count)} />
              <StatCard label="Currency groups" value={String(forecast.currencies.length)} tone="accent" />
              <StatCard
                label="Forecasts available"
                value={String(forecast.branches.filter((branch) => branch.status === "ok").length)}
                tone="accent"
              />
              <StatCard
                label="Branches needing data"
                value={String(forecast.branches.filter((branch) => branch.status !== "ok").length)}
                tone="signal"
              />
            </div>

            {forecast.data_quality.warnings.length > 0 ? (
              <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                <p className="font-bold">Portfolio data notes</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {forecast.data_quality.warnings.map((warning) => <li key={warning.code}>{warning.message}</li>)}
                </ul>
              </div>
            ) : null}

            {forecast.currencies.map((currencyGroup) => (
              <section key={currencyGroup.currency_code} className="space-y-4" aria-labelledby={`currency-${currencyGroup.currency_code}`}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="editorial-kicker">Currency group</p>
                    <h2 id={`currency-${currencyGroup.currency_code}`} className="section-title mt-2">{currencyGroup.currency_code} portfolio</h2>
                    <p className="mt-1 text-sm text-brand-muted">{currencyGroup.branch_count} branches · no FX conversion applied</p>
                  </div>
                  <div className="text-right">
                    <p className="data-label">Horizon total</p>
                    <p className="mt-1 font-display text-2xl font-bold text-brand-ink">
                      {formatMoney(currencyGroup.total_forecast_minor, currencyGroup.currency_code)}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 lg:grid-cols-4">
                  <StatCard label="MAE" value={formatMoney(currencyGroup.average_accuracy.mae ?? 0, currencyGroup.currency_code)} />
                  <StatCard label="RMSE" value={formatMoney(currencyGroup.average_accuracy.rmse ?? 0, currencyGroup.currency_code)} tone="signal" />
                  <StatCard label="MAPE" value={formatPercent(currencyGroup.average_accuracy.mape)} />
                  <StatCard label="Directional accuracy" value={formatPercent(currencyGroup.average_accuracy.directional_accuracy)} tone="accent" />
                </div>
                {currencyGroup.forecast.length > 0 ? (
                  <LineChart
                    id={`platform-forecast-${currencyGroup.currency_code}`}
                    title="Aggregated revenue forecast"
                    description="Sum of branch forecasts within this currency group."
                    labels={currencyGroup.forecast.map((point) => point.date)}
                    series={[{ id: "forecast", label: "Predicted revenue", values: currencyGroup.forecast.map((point) => point.predicted_minor), stroke: "#e4572e" }]}
                    band={{
                      lower: currencyGroup.forecast.map((point) => point.lower_minor),
                      upper: currencyGroup.forecast.map((point) => point.upper_minor),
                    }}
                    unit={`${currencyGroup.currency_code} minor units`}
                  />
                ) : null}
                {currencyGroup.concentration.length > 0 ? (
                  <Card className="hairline-card">
                    <CardHeader>
                      <CardTitle className="text-lg font-bold text-brand-ink">Forecast concentration</CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                        <caption className="sr-only">Forecast concentration by branch</caption>
                        <thead>
                          <tr className="border-b border-brand-line text-xs uppercase tracking-wide text-brand-muted">
                            <th scope="col" className="p-2">Branch</th>
                            <th scope="col" className="p-2">Forecast</th>
                            <th scope="col" className="p-2">Share</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currencyGroup.concentration.map((row) => (
                            <tr key={row.branch_id} className="border-b border-brand-line/60">
                              <th scope="row" className="p-2 text-left">{row.branch_name}</th>
                              <td className="p-2">{formatMoney(row.forecast_minor, currencyGroup.currency_code)}</td>
                              <td className="p-2 font-bold">{formatPercent(row.share_percent)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                ) : null}
              </section>
            ))}

            <Card className="hairline-card">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-brand-ink">Branch model ledger</CardTitle>
                <p className="text-sm text-brand-muted">Each branch is trained and validated independently. Open a row to inspect all evaluated models.</p>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                  <caption className="sr-only">Branch revenue forecast models and accuracy</caption>
                  <thead>
                    <tr className="border-b border-brand-line text-xs uppercase tracking-wide text-brand-muted">
                      <th scope="col" className="p-2">Branch</th>
                      <th scope="col" className="p-2">Currency</th>
                      <th scope="col" className="p-2">Status</th>
                      <th scope="col" className="p-2">Model</th>
                      <th scope="col" className="p-2">MAE</th>
                      <th scope="col" className="p-2">Directional</th>
                      <th scope="col" className="p-2">Trend</th>
                      <th scope="col" className="p-2">Forecast</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecast.branches.map((branch) => (
                      <tr key={branch.branch_id} className="border-b border-brand-line/60 align-top">
                        <th scope="row" className="p-2 text-left">
                          <details>
                            <summary className="cursor-pointer font-bold text-brand-ink">{branch.branch_name}</summary>
                            <p className="mt-1 text-xs text-brand-muted">{branch.branch_code}</p>
                            {branch.evaluations.length > 0 ? (
                              <div className="mt-3 max-w-xl text-left">
                                <table className="w-full border-collapse text-xs">
                                  <caption className="sr-only">Model evaluations for {branch.branch_name}</caption>
                                  <thead>
                                    <tr className="border-b border-brand-line"><th scope="col" className="p-1">Model</th><th scope="col" className="p-1">MAE</th><th scope="col" className="p-1">RMSE</th></tr>
                                  </thead>
                                  <tbody>
                                    {branch.evaluations.map((evaluation) => (
                                      <tr key={evaluation.key} className="border-b border-brand-line/50">
                                        <td className="p-1">{evaluation.label}</td>
                                        <td className="p-1">{formatMoney(evaluation.metrics.mae, branch.currency_code)}</td>
                                        <td className="p-1">{formatMoney(evaluation.metrics.rmse, branch.currency_code)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : null}
                          </details>
                        </th>
                        <td className="p-2">{branch.currency_code}</td>
                        <td className="p-2"><span className={statusClass(branch.branch_status)}>{branch.branch_status}</span></td>
                        <td className="p-2">{branch.selected_model?.label ?? "Not available"}</td>
                        <td className="p-2">{branch.accuracy ? formatMoney(branch.accuracy.mae, branch.currency_code) : "—"}</td>
                        <td className="p-2">{formatPercent(branch.accuracy?.directional_accuracy)}</td>
                        <td className="p-2">{formatPercent(branch.recent_trend_percent)}</td>
                        <td className="p-2 font-bold">
                          {formatMoney(branch.forecast.reduce((total, point) => total + point.predicted, 0), branch.currency_code)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <div className="hairline-card rounded-xl p-5 text-sm leading-relaxed text-brand-muted">
              <p className="font-bold text-brand-ink">Platform modelling notes</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {forecast.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
              </ul>
              <Link to="/platform/branches" className="mt-4 inline-flex min-h-10 items-center gap-2 font-bold text-brand-signal-deep hover:underline">
                Open branch console <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
