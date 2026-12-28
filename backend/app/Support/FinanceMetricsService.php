<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\Expense;
use App\Models\MoneyMovement;
use App\Models\SaleReturn;
use App\Models\SupplierBill;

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

        $inventoryValue = (int) $branch->products()
            ->join('stock_levels', function ($join) use ($branch) {
                $join->on('stock_levels.product_id', '=', 'products.id')
                    ->where('stock_levels.branch_id', '=', $branch->id);
            })
            ->selectRaw('COALESCE(SUM(stock_levels.quantity_on_hand * products.selling_price_minor), 0) as value')
            ->value('value');

        $cashPosition = $openingBalance + $moneyIn - $moneyOut;

        $monthlyInvoicedRevenue = $this->monthlyInvoicedRevenue($branch);
        $monthlyTarget = $this->monthlySalesTarget($branch);

        return [
            'as_of' => $asOfDate,
            'opening_balance_minor' => $openingBalance,
            'money_in_minor' => $moneyIn,
            'money_out_minor' => $moneyOut,
            'invoiced_revenue_minor' => $invoicedRevenue,
            'expenses_incurred_minor' => $expensesIncurred,
            'profit_basis_minor' => $invoicedRevenue - $expensesIncurred,
            'money_owed_to_us_minor' => $moneyOwedToUs,
            'bills_to_pay_minor' => $billsToPay,
            'inventory_value_minor' => $inventoryValue,
            'cash_position_minor' => $cashPosition,
            'currency_code' => $branch->currency_code,
            'invoiced_revenue_monthly_minor' => $monthlyInvoicedRevenue,
            'monthly_sales_target_minor' => $monthlyTarget,
            'monthly_sales_target_progress_percent' => $monthlyTarget !== null && $monthlyTarget > 0
                ? round($monthlyInvoicedRevenue / $monthlyTarget * 100, 1)
                : null,
            'monthly_window_label' => $this->monthlyWindowLabel($branch),
        ];
    }

    private function monthlyInvoicedRevenue(Branch $branch): int
    {
        $timezone = $branch->timezone ?: 'Africa/Harare';
        $now = now()->setTimezone(new \DateTimeZone($timezone));
        $start = $now->copy()->startOfMonth();
        $end = $start->copy()->addMonth();
        $from = $start->toDateTimeString();
        $to = $end->toDateTimeString();

        $invoiced = (int) $branch->sales()
            ->where('status', '!=', 'voided')
            ->where('created_at', '>=', $from)
            ->where('created_at', '<', $to)
            ->sum('total_minor');

        $returns = (int) SaleReturn::where('branch_id', $branch->id)
            ->where('status', 'approved')
            ->where('created_at', '>=', $from)
            ->where('created_at', '<', $to)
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

    private function monthlyWindowLabel(Branch $branch): string
    {
        $timezone = $branch->timezone ?: 'Africa/Harare';
        $now = now()->setTimezone(new \DateTimeZone($timezone));

        return $now->format('F Y');
    }
}
