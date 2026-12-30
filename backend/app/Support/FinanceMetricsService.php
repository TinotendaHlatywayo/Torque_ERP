<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\Expense;
use App\Models\MoneyMovement;
use App\Models\SaleReturn;
use App\Models\SupplierBill;
use Illuminate\Support\Facades\DB;

final class FinanceMetricsService
{
    public function __construct(private readonly SettingService $settings) {}

    public function metrics(Branch $branch, ?string $asOf = null): array
    {
        $asOfDate = $asOf ?? now()->toDateString();

        $moneyIn = (int) $branch->sales()
            ->where('status', '!=', 'voided')
            ->sum('paid_minor');

        $manualMoneyIn = (int) MoneyMovement::where('branch_id', $branch->id)
            ->where('direction', 'in')
            ->whereNotIn('source', ['receivable_collection', 'sale_payment'])
            ->whereNotIn('movement_type', ['transfer_in', 'opening'])
            ->sum('amount_minor');

        $moneyIn += $manualMoneyIn;

        $openingBalance = (int) MoneyMovement::where('branch_id', $branch->id)
            ->where('direction', 'in')
            ->where('movement_type', 'opening')
            ->sum('amount_minor');

        $moneyOut = (int) MoneyMovement::where('branch_id', $branch->id)
            ->where('direction', 'out')
            ->whereNotIn('movement_type', ['transfer_out'])
            ->sum('amount_minor');

        $expensesIncurred = (int) Expense::where('branch_id', $branch->id)
            ->where('incurred_date', '<=', $asOfDate)
            ->sum('amount_minor');

        $invoicedRevenue = (int) $branch->sales()
            ->where('status', '!=', 'voided')
            ->sum('total_minor');

        $moneyOwedToUs = (int) $branch->sales()
            ->where('status', '!=', 'voided')
            ->selectRaw('COALESCE(SUM(total_minor - paid_minor), 0) as outstanding')
            ->value('outstanding');

        $billsToPay = (int) SupplierBill::where('branch_id', $branch->id)
            ->where('status', '!=', 'paid')
            ->selectRaw('COALESCE(SUM(amount_minor - paid_minor), 0) as outstanding')
            ->value('outstanding');

        $stock = $this->stockValuation($branch);

        $cashPosition = $openingBalance + $moneyIn - $moneyOut;

        $monthlyWindow = $this->monthlyWindow($branch);
        $monthlyInvoicedRevenue = $this->monthlyInvoicedRevenue($branch, $monthlyWindow);
        $monthlyCogs = $this->costOfGoodsSold($branch, $monthlyWindow['from'], $monthlyWindow['to']);
        $monthlyReturnedCogs = $this->returnedCostOfGoodsSold($branch, $monthlyWindow['from'], $monthlyWindow['to']);
        $monthlyCogsMinor = $monthlyCogs['cogs_minor'] - $monthlyReturnedCogs['cogs_minor'];
        $monthlyUnpricedLines = $monthlyCogs['unpriced_lines'] + $monthlyReturnedCogs['unpriced_lines'];
        $monthlyExpenses = (int) Expense::where('branch_id', $branch->id)
            ->where('incurred_date', '>=', substr($monthlyWindow['from'], 0, 10))
            ->where('incurred_date', '<=', $asOfDate)
            ->sum('amount_minor');
        $monthlyTarget = $this->monthlySalesTarget($branch);
        $ledgerPeriod = $this->ledgerPeriod($branch);
        $cogs = $this->costOfGoodsSold($branch);

        return [
            'as_of' => $asOfDate,
            'opening_balance_minor' => $openingBalance,
            'money_in_minor' => $moneyIn,
            'money_out_minor' => $moneyOut,
            'invoiced_revenue_minor' => $invoicedRevenue,
            'cogs_minor' => $cogs['cogs_minor'],
            'cogs_complete' => $cogs['unpriced_lines'] === 0,
            'cogs_unpriced_lines' => $cogs['unpriced_lines'],
            'expenses_incurred_minor' => $expensesIncurred,
            'profit_basis_minor' => $invoicedRevenue - $cogs['cogs_minor'] - $expensesIncurred,
            'money_owed_to_us_minor' => $moneyOwedToUs,
            'bills_to_pay_minor' => $billsToPay,
            'inventory_value_minor' => $stock['value_minor'],
            'inventory_value_at_cost_minor' => $stock['cost_minor'],
            'stock_products_tracked' => $stock['tracked_products'],
            'stock_products_with_cost' => $stock['products_with_cost'],
            'stock_value_basis' => 'selling_price',
            'cash_position_minor' => $cashPosition,
            'currency_code' => $branch->currency_code,
            'money_flow_period_from' => $ledgerPeriod['from'],
            'money_flow_period_to' => $ledgerPeriod['to'],
            'invoiced_revenue_monthly_minor' => $monthlyInvoicedRevenue,
            'monthly_cogs_minor' => $monthlyCogsMinor,
            'monthly_cogs_complete' => $monthlyUnpricedLines === 0,
            'monthly_expenses_incurred_minor' => $monthlyExpenses,
            'monthly_profit_minor' => $monthlyInvoicedRevenue - $monthlyCogsMinor - $monthlyExpenses,
            'monthly_window_from' => substr($monthlyWindow['from'], 0, 10),
            'monthly_window_to' => $asOfDate,
            'monthly_sales_target_minor' => $monthlyTarget,
            'monthly_sales_target_progress_percent' => $monthlyTarget !== null && $monthlyTarget > 0
                ? round($monthlyInvoicedRevenue / $monthlyTarget * 100, 1)
                : null,
            'monthly_window_label' => $monthlyWindow['label'],
        ];
    }

    /**
     * Cost of goods sold for posted, non-voided sales inside an optional UTC window.
     *
     * @param  string|null  $fromUtc
     * @param  string|null  $toUtc
     * @return array{cogs_minor: int, unpriced_lines: int, line_count: int}
     */
    private function costOfGoodsSold(Branch $branch, ?string $fromUtc = null, ?string $toUtc = null): array
    {
        $query = $branch->sales()
            ->join('sale_items', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sales.branch_id', $branch->id)
            ->where('sales.status', '!=', 'voided');

        if ($fromUtc !== null && $toUtc !== null) {
            $query->whereBetween('sales.created_at', [$fromUtc, $toUtc]);
        }

        $row = $query->selectRaw(
            'COALESCE(SUM(CASE WHEN sale_items.unit_cost_minor IS NOT NULL THEN sale_items.unit_cost_minor * sale_items.quantity ELSE 0 END), 0) AS cogs_minor, '
            .'COALESCE(SUM(CASE WHEN sale_items.unit_cost_minor IS NULL THEN 1 ELSE 0 END), 0) AS unpriced_lines, '
            .'COUNT(*) AS line_count'
        )->first();

        return [
            'cogs_minor' => (int) ($row->cogs_minor ?? 0),
            'unpriced_lines' => (int) ($row->unpriced_lines ?? 0),
            'line_count' => (int) ($row->line_count ?? 0),
        ];
    }

    /**
     * Cost of goods sold carried by approved returns inside a UTC window, so the
     * monthly cost figure nets off exactly the same way monthly revenue does.
     *
     * @return array{cogs_minor: int, unpriced_lines: int}
     */
    private function returnedCostOfGoodsSold(Branch $branch, string $fromUtc, string $toUtc): array
    {
        $row = DB::table('sale_return_items')
            ->join('sale_returns', 'sale_returns.id', '=', 'sale_return_items.sale_return_id')
            ->leftJoin('sale_items', 'sale_items.id', '=', 'sale_return_items.sale_item_id')
            ->where('sale_return_items.branch_id', $branch->id)
            ->where('sale_returns.branch_id', $branch->id)
            ->where('sale_returns.status', 'approved')
            ->whereBetween('sale_returns.created_at', [$fromUtc, $toUtc])
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN sale_items.unit_cost_minor IS NOT NULL THEN sale_items.unit_cost_minor * sale_return_items.quantity ELSE 0 END), 0) AS cogs_minor, '
                .'COALESCE(SUM(CASE WHEN sale_items.unit_cost_minor IS NULL THEN 1 ELSE 0 END), 0) AS unpriced_lines'
            )->first();

        return [
            'cogs_minor' => (int) ($row->cogs_minor ?? 0),
            'unpriced_lines' => (int) ($row->unpriced_lines ?? 0),
        ];
    }

    /**
     * @return array{value_minor: int, cost_minor: int, tracked_products: int, products_with_cost: int}
     */
    private function stockValuation(Branch $branch): array
    {
        $row = $branch->products()
            ->join('stock_levels', function ($join) use ($branch) {
                $join->on('stock_levels.product_id', '=', 'products.id')
                    ->where('stock_levels.branch_id', '=', $branch->id);
            })
            ->selectRaw(
                'COALESCE(SUM(stock_levels.quantity_on_hand * products.selling_price_minor), 0) AS value_minor, '
                .'COALESCE(SUM(CASE WHEN products.unit_cost_minor IS NOT NULL THEN stock_levels.quantity_on_hand * products.unit_cost_minor ELSE 0 END), 0) AS cost_minor, '
                .'COUNT(*) AS tracked_products, '
                .'COALESCE(SUM(CASE WHEN products.unit_cost_minor IS NOT NULL THEN 1 ELSE 0 END), 0) AS products_with_cost'
            )->first();

        return [
            'value_minor' => (int) ($row->value_minor ?? 0),
            'cost_minor' => (int) ($row->cost_minor ?? 0),
            'tracked_products' => (int) ($row->tracked_products ?? 0),
            'products_with_cost' => (int) ($row->products_with_cost ?? 0),
        ];
    }

    /**
     * @return array{from: string|null, to: string|null}
     */
    private function ledgerPeriod(Branch $branch): array
    {
        $row = MoneyMovement::where('branch_id', $branch->id)
            ->selectRaw('MIN(created_at) AS first_at, MAX(created_at) AS last_at')
            ->first();

        return [
            'from' => $row?->first_at !== null ? substr((string) $row->first_at, 0, 10) : null,
            'to' => $row?->last_at !== null ? substr((string) $row->last_at, 0, 10) : null,
        ];
    }

    /**
     * @return array{from: string, to: string, label: string}
     */
    private function monthlyWindow(Branch $branch): array
    {
        $timezone = $branch->timezone ?: 'Africa/Harare';
        $now = now()->setTimezone(new \DateTimeZone($timezone));
        $start = $now->copy()->startOfMonth();
        $end = $start->copy()->addMonth();

        return [
            'from' => $start->toDateTimeString(),
            'to' => $end->toDateTimeString(),
            'label' => $now->format('F Y'),
        ];
    }

    /**
     * @param  array{from: string, to: string, label: string}  $window
     */
    private function monthlyInvoicedRevenue(Branch $branch, array $window): int
    {
        $invoiced = (int) $branch->sales()
            ->where('status', '!=', 'voided')
            ->where('created_at', '>=', $window['from'])
            ->where('created_at', '<', $window['to'])
            ->sum('total_minor');

        $returns = (int) SaleReturn::where('branch_id', $branch->id)
            ->where('status', 'approved')
            ->where('created_at', '>=', $window['from'])
            ->where('created_at', '<', $window['to'])
            ->sum('total_minor');

        return $invoiced - $returns;
    }

    private function monthlySalesTarget(Branch $branch): ?int
    {
        $value = $this->settings->get('branch', $branch->id, 'monthly_sales_target');

        if ($value === null) {
            return null;
        }

        if (is_array($value)) {
            $value = $value['value'] ?? null;
        }

        if ($value === null || $value === '') {
            return null;
        }

        return (int) $value;
    }
}
