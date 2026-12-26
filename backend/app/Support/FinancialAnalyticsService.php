<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\Expense;
use App\Models\MoneyMovement;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

final class FinancialAnalyticsService
{
    public function __construct(
        private readonly FinanceMetricsService $financeMetrics,
    ) {}

    public function overview(Branch $branch, ?string $asOf): array
    {
        $asOfDate = $this->asOfDate($asOf);
        $historyDays = max(1, (int) config('analytics.financial.history_window_days', 90));
        $from = $asOfDate->subDays($historyDays)->startOfDay();
        $to = $asOfDate->endOfDay();
        $series = $this->dailySeries($branch, $from, $to);
        $warnings = [];

        $windowRevenue = (int) array_sum(array_column($series, 'revenue_minor'));
        $windowCashIn = (int) array_sum(array_column($series, 'cash_in_minor'));
        $windowCashOut = (int) array_sum(array_column($series, 'cash_out_minor'));
        $windowExpenses = (int) array_sum(array_column($series, 'expenses_minor'));
        $activeDays = count(array_filter($series, static fn (array $day): bool => $day['revenue_minor'] > 0 || $day['cash_in_minor'] > 0 || $day['cash_out_minor'] > 0 || $day['expenses_minor'] > 0));

        if ($windowRevenue <= 0) {
            $warnings[] = $this->warning('no_revenue_in_window', "No posted sales revenue was recorded in the last {$historyDays} days.");
        }

        if ($activeDays < 7) {
            $warnings[] = $this->warning('sparse_activity', "Only {$activeDays} active financial days were found in the selected window; charts may be sparse.");
        }

        $currencies = $this->currencies($branch, $from, $to);

        if (count($currencies) > 1) {
            $warnings[] = $this->warning('mixed_currency_data', 'This window contains more than one currency. Values are reported separately by currency code and are not converted.');
        }

        return [
            'scope' => 'branch',
            'scope_id' => (string) $branch->id,
            'as_of' => $asOfDate->toDateString(),
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'currency_code' => $branch->currency_code,
            'currency_codes' => $currencies,
            'history_window_days' => $historyDays,
            'summary' => array_merge($this->financeMetrics->metrics($branch, $asOfDate->toDateString()), [
                'window_revenue_minor' => $windowRevenue,
                'window_cash_in_minor' => $windowCashIn,
                'window_cash_out_minor' => $windowCashOut,
                'window_expenses_minor' => $windowExpenses,
                'window_net_cash_flow_minor' => $windowCashIn - $windowCashOut,
                'window_profit_basis_minor' => $windowRevenue - $windowExpenses,
                'active_days' => $activeDays,
                'average_daily_revenue_minor' => (int) round($windowRevenue / $historyDays),
            ]),
            'series' => $series,
            'breakdown' => [
                'expenses_by_category' => $this->expensesByCategory($branch, $from, $to),
                'top_products' => $this->topProducts($branch, $from, $to),
            ],
            'data_quality' => $this->dataQuality($warnings),
        ];
    }

    public function dailySeries(Branch $branch, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $sales = SaleItem::query()
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sales.branch_id', $branch->id)
            ->where('sales.status', 'posted')
            ->whereBetween('sales.created_at', [$from, $to])
            ->selectRaw('DATE(sales.created_at) as day, COUNT(DISTINCT sales.id) as orders, SUM(sales.total_minor) as revenue_minor, SUM(sales.paid_minor) as cash_in_minor')
            ->groupByRaw('DATE(sales.created_at)')
            ->get()
            ->keyBy('day');

        $moneyIn = MoneyMovement::query()
            ->where('branch_id', $branch->id)
            ->where('direction', 'in')
            ->whereNotIn('source', ['receivable_collection'])
            ->whereBetween('created_at', [$from, $to])
            ->selectRaw('DATE(created_at) as day, SUM(amount_minor) as amount_minor')
            ->groupByRaw('DATE(created_at)')
            ->get()
            ->keyBy('day');

        $moneyOut = MoneyMovement::query()
            ->where('branch_id', $branch->id)
            ->where('direction', 'out')
            ->whereNotIn('movement_type', ['transfer_out'])
            ->whereBetween('created_at', [$from, $to])
            ->selectRaw('DATE(created_at) as day, SUM(amount_minor) as amount_minor')
            ->groupByRaw('DATE(created_at)')
            ->get()
            ->keyBy('day');

        $expenses = Expense::query()
            ->where('branch_id', $branch->id)
            ->whereBetween('incurred_date', [$from->toDateString(), $to->toDateString()])
            ->selectRaw('DATE(incurred_date) as day, SUM(amount_minor) as amount_minor')
            ->groupByRaw('DATE(incurred_date)')
            ->get()
            ->keyBy('day');

        $series = [];
        $cumulativeCash = 0;

        for ($date = $from->copy(); $date->lessThanOrEqualTo($to); $date = $date->addDay()) {
            $day = $date->toDateString();
            $revenue = (int) ($sales->get($day)?->revenue_minor ?? 0);
            $cashIn = (int) ($sales->get($day)?->cash_in_minor ?? 0) + (int) ($moneyIn->get($day)?->amount_minor ?? 0);
            $cashOut = (int) ($moneyOut->get($day)?->amount_minor ?? 0);
            $expense = (int) ($expenses->get($day)?->amount_minor ?? 0);
            $cumulativeCash += $cashIn - $cashOut;

            $series[] = [
                'date' => $day,
                'revenue_minor' => $revenue,
                'cash_in_minor' => $cashIn,
                'cash_out_minor' => $cashOut,
                'expenses_minor' => $expense,
                'net_cash_flow_minor' => $cashIn - $cashOut,
                'profit_basis_minor' => $revenue - $expense,
                'cumulative_cash_minor' => $cumulativeCash,
                'orders' => (int) ($sales->get($day)?->orders ?? 0),
            ];
        }

        return $series;
    }

    public function asOfDate(?string $asOf): CarbonImmutable
    {
        return CarbonImmutable::parse($asOf ?? now()->toDateString(), 'UTC')->startOfDay();
    }

    private function expensesByCategory(Branch $branch, CarbonImmutable $from, CarbonImmutable $to): array
    {
        return Expense::query()
            ->where('branch_id', $branch->id)
            ->whereBetween('incurred_date', [$from->toDateString(), $to->toDateString()])
            ->select('category', DB::raw('SUM(amount_minor) as amount_minor'), DB::raw('COUNT(*) as entry_count'))
            ->groupBy('category')
            ->orderByDesc('amount_minor')
            ->get()
            ->map(static fn (object $row): array => [
                'category' => (string) $row->category,
                'amount_minor' => (int) $row->amount_minor,
                'entry_count' => (int) $row->entry_count,
            ])
            ->all();
    }

    private function topProducts(Branch $branch, CarbonImmutable $from, CarbonImmutable $to): array
    {
        return SaleItem::query()
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sales.branch_id', $branch->id)
            ->where('sales.status', 'posted')
            ->whereBetween('sales.created_at', [$from, $to])
            ->whereNotNull('sale_items.product_id')
            ->select(
                'sale_items.product_id',
                'sale_items.product_name',
                'sale_items.sku',
                DB::raw('SUM(sale_items.quantity) as units_sold'),
                DB::raw('SUM(sale_items.total_minor) as revenue_minor'),
            )
            ->groupBy('sale_items.product_id', 'sale_items.product_name', 'sale_items.sku')
            ->orderByDesc('revenue_minor')
            ->limit(8)
            ->get()
            ->map(static fn (object $row): array => [
                'product_id' => (string) $row->product_id,
                'name' => (string) $row->product_name,
                'sku' => (string) $row->sku,
                'units_sold' => (float) $row->units_sold,
                'revenue_minor' => (int) $row->revenue_minor,
            ])
            ->all();
    }

    private function currencies(Branch $branch, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $values = [
            $branch->currency_code,
            ...Sale::query()
                ->where('branch_id', $branch->id)
                ->whereBetween('created_at', [$from, $to])
                ->distinct()
                ->pluck('currency_code')
                ->all(),
            ...MoneyMovement::query()
                ->where('branch_id', $branch->id)
                ->whereBetween('created_at', [$from, $to])
                ->distinct()
                ->pluck('currency_code')
                ->all(),
            ...Expense::query()
                ->where('branch_id', $branch->id)
                ->whereBetween('incurred_date', [$from->toDateString(), $to->toDateString()])
                ->distinct()
                ->pluck('currency_code')
                ->all(),
        ];

        return array_values(array_unique(array_filter($values)));
    }

    private function warning(string $code, string $message): array
    {
        return ['code' => $code, 'message' => $message];
    }

    private function dataQuality(array $warnings): array
    {
        return [
            'status' => $warnings === [] ? 'PASS' : 'WARNING',
            'warnings' => $warnings,
        ];
    }
}
