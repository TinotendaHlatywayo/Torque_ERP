import api from '@/lib/api'

export type AttentionItem = {
  key: string
  lane: string
  count: string | number
  title: string
  detail: string
  href: string
  pips: { filled: number; total: number } | null
}

export type FinanceMetrics = {
  as_of: string
  opening_balance_minor: number
  money_in_minor: number
  money_out_minor: number
  invoiced_revenue_minor: number
  cogs_minor: number
  cogs_complete: boolean
  expenses_incurred_minor: number
  profit_basis_minor: number
  money_owed_to_us_minor: number
  bills_to_pay_minor: number
  inventory_value_minor: number
  inventory_value_at_cost_minor: number
  stock_products_tracked: number
  stock_products_with_cost: number
  stock_value_basis: string
  cash_position_minor: number
  currency_code: string
  money_flow_period_from: string | null
  money_flow_period_to: string | null
  invoiced_revenue_monthly_minor: number
  monthly_cogs_minor: number
  monthly_cogs_complete: boolean
  monthly_expenses_incurred_minor: number
  monthly_profit_minor: number
  monthly_window_from: string
  monthly_window_to: string
  monthly_sales_target_minor: number | null
  monthly_sales_target_progress_percent: number | null
  monthly_window_label: string | null
}

export type ForecastBill = {
  bill_number: string
  supplier_name: string
  due_date: string
  outstanding_minor: number
  state: 'overdue' | 'within_horizon' | 'beyond_horizon'
}

export type ForecastBreakdown = {
  history_window_days: number
  horizon_days: number
  history_from: string
  history_to: string
  inflow: { paid_sales_minor: number; manual_money_in_minor: number; total_minor: number; average_daily_minor: number; excludes: string }
  outflow: { money_out_minor: number; average_daily_minor: number; excludes: string }
  bills: ForecastBill[]
  bills_within_horizon_minor: number
  bills_overdue_minor: number
  bills_beyond_horizon_minor: number
  bills_to_pay_minor: number
  unpaid_expenses_minor: number
  cash_target_minor: number
  projection_formula: string
}

export type CashForecast = {
  beginning_cash_minor: number
  average_daily_inflow_minor: number
  average_daily_outflow_minor: number
  average_daily_invoiced_revenue_minor: number
  known_bills_due_minor: number
  cash_target_minor: number | null
  forecast_cash_position_minor: number
  series: { day: number; projected_cash_minor: number }[]
  breakdown: ForecastBreakdown | null
}

export type OverviewResponse = {
  as_of: string
  date_label: string
  currency_code: string
  capabilities: { inventory: boolean; finance: boolean }
  finance_metrics: FinanceMetrics | null
  tracked_product_count: number
  reconciliation: { matches: boolean; difference_minor: number; cash_position_minor: number | null; ledger_net_minor: number | null }
  cash_forecast: CashForecast | null
  attention: { do_today: AttentionItem[]; this_week: AttentionItem[]; on_track: AttentionItem[] }
}

export async function fetchDashboardOverview(branchId: string) {
  const response = await api.get<{ data: OverviewResponse }>(`/api/branches/${branchId}/dashboard/overview`)
  return response.data.data
}
