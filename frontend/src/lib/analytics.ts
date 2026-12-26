export type AnalyticsDataQuality = {
  status: "PASS" | "WARNING"
  warnings: Array<{ code: string; message: string }>
}

export type FinancialDay = {
  date: string
  revenue_minor: number
  cash_in_minor: number
  cash_out_minor: number
  expenses_minor: number
  net_cash_flow_minor: number
  profit_basis_minor: number
  cumulative_cash_minor: number
  orders: number
}

export type FinancialSummary = {
  as_of: string
  money_in_minor: number
  money_out_minor: number
  invoiced_revenue_minor: number
  expenses_incurred_minor: number
  profit_basis_minor: number
  money_owed_to_us_minor: number
  bills_to_pay_minor: number
  inventory_value_minor: number
  cash_position_minor: number
  currency_code: string
  window_revenue_minor: number
  window_cash_in_minor: number
  window_cash_out_minor: number
  window_expenses_minor: number
  window_net_cash_flow_minor: number
  window_profit_basis_minor: number
  active_days: number
  average_daily_revenue_minor: number
}

export type FinancialAnalytics = {
  scope: "branch"
  scope_id: string
  as_of: string
  from: string
  to: string
  currency_code: string
  currency_codes: string[]
  history_window_days: number
  summary: FinancialSummary
  series: FinancialDay[]
  breakdown: {
    expenses_by_category: Array<{ category: string; amount_minor: number; entry_count: number }>
    top_products: Array<{ product_id: string; name: string; sku: string; units_sold: number; revenue_minor: number }>
  }
  data_quality: AnalyticsDataQuality
}

export type ForecastAccuracy = {
  mae: number
  rmse: number
  mape: number
  smape: number
  r2: number | null
  bias: number
  directional_accuracy: number | null
  tolerance_accuracy: number
}

export type ModelEvaluation = {
  key: string
  label: string
  parameters: Record<string, string | number | null>
  metrics: ForecastAccuracy
  validation_points: number
}

export type ForecastPoint = {
  step: number
  date: string
  predicted: number
  lower: number
  upper: number
}

export type SelectedModel = {
  key: string
  label: string
  parameters: Record<string, string | number | null>
  metrics: ForecastAccuracy
  selection_rule: string
}

export type RevenueForecast = {
  scope: "branch"
  scope_id: string
  scope_name: string
  status: "ok" | "insufficient"
  currency_code: string
  as_of: string
  from: string
  history_window_days: number
  horizon_days: number
  training_days: number
  observed_revenue_minor: number
  average_daily_revenue_minor: number
  revenue_volatility_percent: number
  recent_trend_percent: number
  selected_model: SelectedModel | null
  accuracy: ForecastAccuracy | null
  evaluations: ModelEvaluation[]
  forecast: ForecastPoint[]
  backtest: {
    method: string
    origins: number
    minimum_observations: number
    interval?: string
  }
  data_quality: AnalyticsDataQuality
  assumptions: string[]
}

export type PlatformCurrencyPoint = {
  step: number
  date: string
  predicted_minor: number
  lower_minor: number
  upper_minor: number
}

export type PlatformBranchForecast = RevenueForecast & {
  scope: "branch"
  branch_id: string
  branch_name: string
  branch_code: string
  branch_status: string
}

export type PlatformCurrencyForecast = {
  currency_code: string
  branch_count: number
  total_forecast_minor: number
  average_accuracy: Partial<ForecastAccuracy>
  selected_models: Record<string, number>
  forecast: PlatformCurrencyPoint[]
  concentration: Array<{ branch_id: string; branch_name: string; forecast_minor: number; share_percent: number }>
}

export type PlatformRevenueForecast = {
  scope: "platform"
  scope_id: string
  as_of: string
  branch_count: number
  horizon_days: number
  currencies: PlatformCurrencyForecast[]
  branches: PlatformBranchForecast[]
  data_quality: AnalyticsDataQuality
  assumptions: string[]
}

export type FinancialResponse = { data: FinancialAnalytics }
export type RevenueForecastResponse = { data: RevenueForecast }
export type PlatformRevenueForecastResponse = { data: PlatformRevenueForecast }
