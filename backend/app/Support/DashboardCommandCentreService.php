<?php

namespace App\Support;

use App\Models\Asset;
use App\Models\AttendanceRecord;
use App\Models\Branch;
use App\Models\CustomerRequest;
use App\Models\Employee;
use App\Models\MoneyMovement;
use App\Models\Payment;
use App\Models\PayrollPeriod;
use App\Models\Reservation;
use App\Models\Sale;
use App\Models\SaleReturn;
use App\Models\ServiceJob;
use App\Models\StockLevel;
use App\Models\StockTransfer;
use App\Models\SupplierBill;
use App\Models\SyncOperation;
use App\Models\Task;
use Carbon\CarbonImmutable;
use DateTimeZone;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

final class DashboardCommandCentreService
{
    public function __construct(
        private readonly DashboardMetricsService $metrics,
        private readonly FinanceMetricsService $financeMetrics,
    ) {}

    /**
     * @param  array<string, bool>  $permissions
     * @return array<string, mixed>
     */
    public function overview(Branch $branch, array $permissions): array
    {
        $timezone = $this->timezone($branch);
        $today = CarbonImmutable::now(new DateTimeZone($timezone))->startOfDay();
        $capabilities = [
            'inventory' => $permissions[Permissions::BRANCH_INVENTORY_VIEW] ?? false,
            'finance' => $permissions[Permissions::BRANCH_FINANCE_VIEW] ?? false,
        ];
        $core = $this->metrics->metrics($branch, null, $capabilities);
        $finance = $core['finance_metrics'];
        $forecast = $core['cash_forecast'];
        $reorder = $core['inventory_intelligence']['reorder'] ?? null;

        $trackedProducts = $this->trackedProductCount($branch);
        $reconciliation = $this->reconciliation($branch, $finance);
        $attention = $this->attention($branch, $today, $permissions, $reorder, $reconciliation, $finance);
        $averageDailyInvoiced = $this->averageDailyInvoicedRevenue($branch, $today);

        $series = $forecast['series'] ?? [];
        $forecastSeries = array_merge(
            [['day' => 0, 'projected_cash_minor' => ($forecast['beginning_cash_minor'] ?? 0) - ($forecast['known_bills_due_minor'] ?? 0)]],
            $series,
        );

        return [
            'as_of' => $core['as_of'],
            'timezone' => $timezone,
            'date_label' => $today->format('j F Y'),
            'currency_code' => $core['currency_code'],
            'capabilities' => $capabilities,
            'finance_metrics' => $finance,
            'tracked_product_count' => $trackedProducts,
            'reconciliation' => $reconciliation,
            'cash_forecast' => $forecast === null ? null : [
                'label' => $forecast['label'],
                'authoritative_finance_statement' => $forecast['authoritative_finance_statement'],
                'beginning_cash_minor' => $forecast['beginning_cash_minor'],
                'average_daily_inflow_minor' => $forecast['average_daily_inflow_minor'],
                'average_daily_outflow_minor' => $forecast['average_daily_outflow_minor'],
                'average_daily_invoiced_revenue_minor' => $averageDailyInvoiced,
                'known_bills_due_minor' => $forecast['known_bills_due_minor'],
                'cash_target_minor' => $forecast['cash_target_minor'],
                'forecast_cash_position_minor' => $forecast['forecast_cash_position_minor'],
                'series' => $forecastSeries,
                'breakdown' => $forecast['breakdown'] ?? null,
                'data_quality' => $forecast['data_quality'],
            ],
            'attention' => $attention,
            'data_quality' => $core['data_quality'],
        ];
    }

    /**
     * @param  array<string, bool>  $permissions
     * @return array<string, mixed>
     */
    public function sales(Branch $branch, int $days, int $limit, array $permissions): array
    {
        $timezone = $this->timezone($branch);
        $today = CarbonImmutable::now(new DateTimeZone($timezone))->startOfDay();
        $fromLocal = $today->subDays($days - 1)->startOfDay();
        [$fromUtc, $toUtc] = $this->utcWindow($fromLocal, $today->endOfDay());

        $canViewFinance = $permissions[Permissions::BRANCH_FINANCE_VIEW] ?? false;
        $products = $this->netProductSales($branch, $fromUtc, $toUtc);
        $stock = $this->stockLevels($branch);
        $items = [];

        foreach ($products as $productId => $row) {
            $level = $stock->get((string) $productId);

            $items[] = [
                'product_id' => (string) $productId,
                'sku' => (string) ($level?->sku ?? $row->sku),
                'name' => (string) ($level?->name ?? $row->product_name),
                'category' => $level?->category_name !== null ? (string) $level->category_name : null,
                'units' => (float) $row->units_sold,
                'revenue_minor' => $canViewFinance ? (int) $row->revenue_minor : null,
                'profit_minor' => $canViewFinance
                    ? ((int) $row->unpriced_lines + (int) $row->unpriced_return_lines > 0 ? null : (int) $row->profit_minor)
                    : null,
                'quantity_available' => $level !== null
                    ? (float) bcsub((string) $level->quantity_on_hand, (string) $level->quantity_reserved, 4)
                    : null,
            ];
        }

        usort($items, static fn (array $left, array $right): int => [$right['units'], $left['sku']] <=> [$left['units'], $right['sku']]);

        $daily = $this->dailySales($branch, $today, 14);
        $paymentMix = $canViewFinance ? $this->paymentMix($branch, $today, 30) : [];
        $vehicles = $this->vehiclesAskedAbout($branch, $today, 30);
        $missedSales = $this->missedSales($branch, $today, 30);
        $profitUnavailableCount = count(array_filter($items, static fn (array $item): bool => $item['profit_minor'] === null));

        return [
            'as_of' => $today->toDateString(),
            'timezone' => $timezone,
            'currency_code' => $branch->currency_code,
            'days' => $days,
            'limit' => $limit,
            'capabilities' => ['finance' => $canViewFinance],
            'items' => $items,
            'daily_sales' => $daily,
            'payment_mix' => $paymentMix,
            'vehicles' => $vehicles,
            'missed_sales' => $missedSales,
            'profit_unavailable_products' => $profitUnavailableCount,
        ];
    }

    /**
     * @param  array<string, bool>  $permissions
     * @return array<string, mixed>
     */
    public function inventory(Branch $branch, array $permissions): array
    {
        $timezone = $this->timezone($branch);
        $today = CarbonImmutable::now(new DateTimeZone($timezone))->startOfDay();
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays(29)->startOfDay(), $today->endOfDay());

        $sales = $this->netProductSales($branch, $fromUtc, $toUtc);
        $stock = $this->stockLevels($branch);
        $tracked = $stock->count();
        $sold = $sales->filter(static fn (object $row): bool => (float) $row->units_sold > 0 || (int) $row->revenue_minor > 0)->count();

        $reorderConfig = config('inventory_intelligence.reorder');
        $reorderPointDays = max(1, (int) $reorderConfig['lead_time_days']) + max(0, (int) $reorderConfig['days_of_cover']);

        $rows = [];
        $categories = [];

        foreach ($stock as $level) {
            $productId = (string) $level->product_id;
            $saleRow = $sales->get($productId);
            $unitsSold = $saleRow !== null ? (float) $saleRow->units_sold : 0.0;
            $available = (float) bcsub((string) $level->quantity_on_hand, (string) $level->quantity_reserved, 4);
            $category = $level->category_name !== null ? (string) $level->category_name : 'Uncategorised';

            if ($unitsSold > 0) {
                $categories[$category] = ($categories[$category] ?? 0) + $unitsSold;
            }

            if ($unitsSold <= 0) {
                continue;
            }

            $daysOfStock = (int) round($available / ($unitsSold / 30));
            $status = $daysOfStock < $reorderPointDays ? 'Reorder' : ($daysOfStock > 180 ? 'Excess' : 'Healthy');

            $rows[] = [
                'product_id' => $productId,
                'sku' => (string) $level->sku,
                'name' => (string) $level->name,
                'available' => $available,
                'sold_30_days' => $unitsSold,
                'days_of_stock' => $daysOfStock,
                'status' => $status,
            ];
        }

        usort($rows, static fn (array $left, array $right): int => [$left['sku']] <=> [$right['sku']]);

        $categoryRows = [];

        foreach ($categories as $name => $units) {
            $categoryRows[] = ['category' => (string) $name, 'units' => round($units, 4)];
        }

        usort($categoryRows, static fn (array $left, array $right): int => [$right['units'], $left['category']] <=> [$left['units'], $right['category']]);

        return [
            'as_of' => $today->toDateString(),
            'timezone' => $timezone,
            'currency_code' => $branch->currency_code,
            'selling' => [
                'sold_products' => $sold,
                'tracked_products' => $tracked,
                'percent' => $tracked > 0 ? round($sold / $tracked * 100, 1) : 0.0,
                'reorder_point_days' => $reorderPointDays,
            ],
            'category_units' => $categoryRows,
            'recent_products' => $rows,
        ];
    }

    /**
     * @param  array<string, bool>  $permissions
     * @param  array<string, mixed>|null  $reorder
     * @param  array<string, mixed>  $reconciliation
     * @param  array<string, mixed>|null  $finance
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function attention(
        Branch $branch,
        CarbonImmutable $today,
        array $permissions,
        ?array $reorder,
        array $reconciliation,
        ?array $finance,
    ): array {
        $candidates = [];
        $has = static fn (string $permission): bool => $permissions[$permission] ?? false;

        if ($has(Permissions::BRANCH_TASKS_VIEW)) {
            $due = Task::query()
                ->where('branch_id', $branch->id)
                ->whereNotNull('due_at')
                ->whereNotIn('status', [Task::STATUS_COMPLETED, Task::STATUS_CANCELLED])
                ->get(['status', 'due_at']);
            $overdue = $due->filter(static fn (Task $task): bool => CarbonImmutable::parse($task->due_at, 'UTC')->lt($today->startOfDay()))->count();

            if ($overdue > 0) {
                $candidates[] = $this->item('overdue_tasks', 'do_today', $overdue, 'Overdue tasks', "{$overdue} of {$due->count()} due tasks are late", '/app/tasks', [
                    'filled' => $overdue,
                    'total' => $due->count(),
                ]);
            }
        }

        if ($has(Permissions::BRANCH_RESERVATIONS_VIEW)) {
            $awaiting = Reservation::query()
                ->where('branch_id', $branch->id)
                ->whereIn('status', [Reservation::STATUS_AWAITING_PAYMENT, Reservation::STATUS_CONFIRMED, Reservation::STATUS_READY])
                ->get(['status', 'expires_at']);
            $tomorrow = $today->addDay()->startOfDay();
            $expiring = $awaiting->filter(static function (Reservation $reservation) use ($today, $tomorrow): bool {
                $expires = CarbonImmutable::parse($reservation->expires_at, 'UTC');

                return $expires->gte($today->startOfDay()) && $expires->lt($tomorrow);
            })->count();

            if ($expiring > 0) {
                $candidates[] = $this->item('reservations_expiring_today', 'do_today', $expiring, 'Reservation expires today', "{$expiring} of {$awaiting->count()} waiting for collection", '/app/reservations', [
                    'filled' => $expiring,
                    'total' => $awaiting->count(),
                ]);
            }
        }

        if ($has(Permissions::BRANCH_INVENTORY_VIEW) && $reorder !== null && ($reorder['needs_reorder_count'] ?? 0) > 0) {
            $first = $reorder['suggestions'][0] ?? null;
            $detail = $first !== null
                ? "{$first['sku']} {$first['name']}, ".(string) (float) $first['quantity_available'].' left'
                : "{$reorder['needs_reorder_count']} products below reorder point";

            $candidates[] = $this->item('parts_to_reorder', 'do_today', (int) $reorder['needs_reorder_count'], 'Parts to reorder', $detail, '/app/inventory-intelligence');
        }

        if ($has(Permissions::BRANCH_FINANCE_VIEW) && ! $reconciliation['matches']) {
            $candidates[] = $this->item(
                'cash_reconciliation',
                'do_today',
                '!',
                'Check the Money in figure',
                'Cash ledger does not match the reported cash position',
                '/app/analytics',
            );
        }

        if ($has(Permissions::BRANCH_JOBS_VIEW)) {
            $openJobs = ServiceJob::query()
                ->where('branch_id', $branch->id)
                ->whereNotIn('status', [ServiceJob::STATUS_COMPLETED, ServiceJob::STATUS_CANCELLED])
                ->get(['status']);
            $waiting = $openJobs->filter(static fn (ServiceJob $job): bool => $job->status === ServiceJob::STATUS_WAITING_FOR_PARTS)->count();

            if ($waiting > 0) {
                $candidates[] = $this->item('jobs_waiting_for_parts', 'this_week', $waiting, 'Jobs waiting for parts', "{$waiting} of {$openJobs->count()} open workshop jobs", '/app/jobs', [
                    'filled' => $waiting,
                    'total' => $openJobs->count(),
                ]);
            }
        }

        if ($has(Permissions::BRANCH_PAYROLL_VIEW)) {
            $period = PayrollPeriod::query()
                ->where('branch_id', $branch->id)
                ->whereDate('pay_date', '>=', $today->toDateString())
                ->orderBy('pay_date')
                ->first(['pay_date', 'status']);

            if ($period !== null) {
                $daysUntil = (int) $today->diffInDays(CarbonImmutable::parse($period->pay_date, 'UTC'));

                if ($daysUntil <= 7) {
                    $isOverdue = $daysUntil === 0 && $period->status === PayrollPeriod::STATUS_OPEN;
                    $candidates[] = $this->item(
                        'payroll_due',
                        $isOverdue ? 'do_today' : 'this_week',
                        $daysUntil === 0 ? 'Today' : "{$daysUntil}d",
                        'Payroll is due',
                        $daysUntil === 0 ? 'Due today' : "Due in {$daysUntil} day".($daysUntil === 1 ? '' : 's'),
                        '/app/payroll',
                    );
                }
            }
        }

        if ($has(Permissions::BRANCH_FINANCE_VIEW)) {
            $bills = SupplierBill::query()
                ->where('branch_id', $branch->id)
                ->where('status', '!=', 'paid')
                ->whereDate('due_date', '<=', $today->addDays(30)->toDateString())
                ->get(['due_date', 'amount_minor', 'paid_minor']);

            $overdueBills = $bills->filter(static fn (SupplierBill $bill): bool => CarbonImmutable::parse($bill->due_date, 'UTC')->lt($today));
            $upcomingBills = $bills->filter(static fn (SupplierBill $bill): bool => CarbonImmutable::parse($bill->due_date, 'UTC')->gte($today));

            if ($overdueBills->isNotEmpty()) {
                $amount = (int) $overdueBills->sum(static fn (SupplierBill $bill): int => (int) $bill->amount_minor - (int) $bill->paid_minor);
                $candidates[] = $this->item(
                    'overdue_supplier_bills',
                    'do_today',
                    $overdueBills->count(),
                    'Overdue supplier bills',
                    '$'.number_format($amount / 100, 2).' past due date',
                    '/app/analytics',
                );
            }

            if ($upcomingBills->isNotEmpty()) {
                $amount = (int) $upcomingBills->sum(static fn (SupplierBill $bill): int => (int) $bill->amount_minor - (int) $bill->paid_minor);
                $candidates[] = $this->item(
                    'supplier_bills',
                    'this_week',
                    '$'.number_format($amount / 100, 0),
                    'Supplier bills',
                    'Due within 30 days',
                    '/app/analytics',
                );
            }
        }

        if ($has(Permissions::BRANCH_ASSETS_VIEW)) {
            $dueAssets = Asset::query()
                ->where('branch_id', $branch->id)
                ->where('status', Asset::STATUS_ACTIVE)
                ->whereNotNull('next_service_due')
                ->whereDate('next_service_due', '<=', $today->addDays(7)->toDateString())
                ->get(['name', 'next_service_due']);

            if ($dueAssets->isNotEmpty()) {
                $overdue = $dueAssets->filter(static fn (Asset $asset): bool => CarbonImmutable::parse($asset->next_service_due, 'UTC')->lt($today))->count();
                $detail = $overdue > 0
                    ? "{$overdue} overdue, ".($dueAssets->count() - $overdue).' due within 7 days'
                    : 'Service due within 7 days';

                $candidates[] = $this->item('assets_needing_service', 'this_week', $dueAssets->count(), 'Asset needs service', $detail, '/app/assets');
            }
        }

        if ($has(Permissions::BRANCH_LOYALTY_VIEW) || $has(Permissions::BRANCH_CUSTOMERS_VIEW)) {
            $inactivityDays = (int) (config('loyalty.inactivity_days') ?: 90);
            $cutoff = $today->subDays($inactivityDays)->utc()->toDateTimeString();
            $recentCustomerIds = Sale::query()
                ->where('branch_id', $branch->id)
                ->where('status', '!=', 'voided')
                ->where('created_at', '>=', $cutoff)
                ->whereNotNull('customer_id')
                ->distinct()
                ->pluck('customer_id');
            $olderCustomerIds = Sale::query()
                ->where('branch_id', $branch->id)
                ->where('status', '!=', 'voided')
                ->where('created_at', '<', $cutoff)
                ->whereNotNull('customer_id')
                ->whereNotIn('customer_id', $recentCustomerIds)
                ->distinct()
                ->pluck('customer_id');

            if ($olderCustomerIds->isNotEmpty()) {
                $candidates[] = $this->item(
                    'customers_to_win_back',
                    'this_week',
                    $olderCustomerIds->count(),
                    'Customers to win back',
                    "No purchase in {$inactivityDays} days",
                    '/app/loyalty',
                );
            }
        }

        if ($has(Permissions::BRANCH_TRANSFERS_VIEW)) {
            $inTransit = StockTransfer::query()
                ->where(static function ($query) use ($branch): void {
                    $query->where('source_branch_id', $branch->id)
                        ->orWhere('destination_branch_id', $branch->id);
                })
                ->where('status', StockTransfer::STATUS_IN_TRANSIT)
                ->count();

            if ($inTransit > 0) {
                $candidates[] = $this->item('stock_transfers_in_transit', 'on_track', $inTransit, 'Stock transfers in transit', 'Coming from or going to another branch', '/app/transfers');
            }
        }

        if ($has(Permissions::BRANCH_HR_VIEW)) {
            $scheduled = Employee::query()
                ->where('branch_id', $branch->id)
                ->whereIn('status', [Employee::STATUS_ACTIVE, Employee::STATUS_HIRED])
                ->count();
            $todayDate = $today->toDateString();
            $present = AttendanceRecord::query()
                ->where('branch_id', $branch->id)
                ->where('work_date', $todayDate)
                ->whereIn('status', ['present', 'late', 'half_day'])
                ->count();
            $totalScheduled = max($scheduled, AttendanceRecord::query()->where('branch_id', $branch->id)->where('work_date', $todayDate)->count());

            if ($present > 0 && $totalScheduled > 0) {
                $absent = max(0, $totalScheduled - $present);
                $candidates[] = $this->item('staff_in_today', 'on_track', "{$present}/{$totalScheduled}", 'Staff in today', "{$absent} person".($absent === 1 ? '' : 's').' not in', '/app/employees', [
                    'filled' => $present,
                    'total' => $totalScheduled,
                ]);
            }
        }

        if ($has(Permissions::BRANCH_SALES_VIEW)) {
            $latest = SyncOperation::query()
                ->where('branch_id', $branch->id)
                ->orderByDesc('server_time')
                ->orderByDesc('created_at')
                ->first(['status', 'server_time', 'created_at', 'error_message']);

            if ($latest !== null) {
                $syncedAt = $latest->server_time !== null
                    ? CarbonImmutable::parse($latest->server_time, 'UTC')
                    : CarbonImmutable::parse($latest->created_at, 'UTC');
                $minutesAgo = (int) $syncedAt->diffInMinutes(CarbonImmutable::now());
                $failed = ! in_array($latest->status, ['completed', 'accepted'], true);

                if ($failed) {
                    $candidates[] = $this->item('sync_attention', 'do_today', '!', 'Sync needs attention', $latest->error_message ?? "Last sync status: {$latest->status}", '/app/sync');
                } elseif ($minutesAgo <= 60) {
                    $candidates[] = $this->item('data_synced', 'on_track', '✓', 'All data synced', "Last sync {$minutesAgo} minute".($minutesAgo === 1 ? '' : 's').' ago', '/app/sync');
                } elseif ($minutesAgo > 1440) {
                    $candidates[] = $this->item('sync_stale', 'do_today', '!', 'Data sync is stale', "Last sync {$syncedAt->setTimezone(new DateTimeZone($this->timezone($branch)))->format('j M, H:i')}", '/app/sync');
                }
            }
        }

        return [
            'do_today' => array_values(array_filter($candidates, static fn (array $item): bool => $item['lane'] === 'do_today')),
            'this_week' => array_values(array_filter($candidates, static fn (array $item): bool => $item['lane'] === 'this_week')),
            'on_track' => array_values(array_filter($candidates, static fn (array $item): bool => $item['lane'] === 'on_track')),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function item(string $key, string $lane, mixed $count, string $title, string $detail, string $href, ?array $pips = null): array
    {
        return [
            'key' => $key,
            'lane' => $lane,
            'count' => $count,
            'title' => $title,
            'detail' => $detail,
            'href' => $href,
            'pips' => $pips,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $finance
     * @return array<string, mixed>
     */
    private function reconciliation(Branch $branch, ?array $finance): array
    {
        if ($finance === null) {
            return ['matches' => true, 'difference_minor' => 0, 'cash_position_minor' => null, 'ledger_net_minor' => null];
        }

        $in = (int) MoneyMovement::query()->where('branch_id', $branch->id)->where('direction', 'in')->sum('amount_minor');
        $out = (int) MoneyMovement::query()->where('branch_id', $branch->id)->where('direction', 'out')->sum('amount_minor');
        $ledgerNet = $in - $out;
        $cashPosition = (int) $finance['cash_position_minor'];

        return [
            'matches' => $ledgerNet === $cashPosition,
            'difference_minor' => $ledgerNet - $cashPosition,
            'cash_position_minor' => $cashPosition,
            'ledger_net_minor' => $ledgerNet,
        ];
    }

    private function averageDailyInvoicedRevenue(Branch $branch, CarbonImmutable $today): ?int
    {
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays(29)->startOfDay(), $today->endOfDay());
        $sales = (int) Sale::query()
            ->where('branch_id', $branch->id)
            ->where('status', '!=', 'voided')
            ->whereBetween('created_at', [$fromUtc, $toUtc])
            ->sum('total_minor');
        $returns = (int) SaleReturn::query()
            ->where('branch_id', $branch->id)
            ->where('status', 'approved')
            ->whereBetween('created_at', [$fromUtc, $toUtc])
            ->sum('total_minor');

        return (int) round(($sales - $returns) / 30);
    }

    /**
     * @return array<int, array{date: string, revenue_minor: int}>
     */
    private function dailySales(Branch $branch, CarbonImmutable $today, int $days): array
    {
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays($days - 1)->startOfDay(), $today->endOfDay());
        $timezone = new DateTimeZone($this->timezone($branch));
        $byDay = [];

        for ($offset = $days - 1; $offset >= 0; $offset--) {
            $byDay[$today->subDays($offset)->toDateString()] = 0;
        }

        $sales = Sale::query()
            ->where('branch_id', $branch->id)
            ->where('status', '!=', 'voided')
            ->whereBetween('created_at', [$fromUtc, $toUtc])
            ->get(['created_at', 'total_minor']);
        $returns = SaleReturn::query()
            ->where('branch_id', $branch->id)
            ->where('status', 'approved')
            ->whereBetween('created_at', [$fromUtc, $toUtc])
            ->get(['created_at', 'total_minor']);

        foreach ([$sales, $returns] as $index => $collection) {
            $sign = $index === 0 ? 1 : -1;

            foreach ($collection as $row) {
                $localDay = CarbonImmutable::parse((string) $row->created_at, 'UTC')->setTimezone($timezone)->toDateString();

                if (array_key_exists($localDay, $byDay)) {
                    $byDay[$localDay] += $sign * (int) $row->total_minor;
                }
            }
        }

        $series = [];

        foreach ($byDay as $date => $minor) {
            $series[] = ['date' => (string) $date, 'revenue_minor' => $minor];
        }

        return $series;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function paymentMix(Branch $branch, CarbonImmutable $today, int $days): array
    {
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays($days - 1)->startOfDay(), $today->endOfDay());
        $rows = Payment::query()
            ->join('sales', 'payments.sale_id', '=', 'sales.id')
            ->where('payments.branch_id', $branch->id)
            ->where('sales.branch_id', $branch->id)
            ->where('sales.status', '!=', 'voided')
            ->whereBetween('payments.created_at', [$fromUtc, $toUtc])
            ->selectRaw('payments.method, payments.currency_code, SUM(payments.amount_minor) as amount_minor, COUNT(*) as payments_count')
            ->groupBy('payments.method', 'payments.currency_code')
            ->orderByDesc('amount_minor')
            ->get();

        $totalsByCurrency = [];

        foreach ($rows as $row) {
            $currency = (string) $row->currency_code;
            $totalsByCurrency[$currency] = ($totalsByCurrency[$currency] ?? 0) + (int) $row->amount_minor;
        }

        $baseCurrency = (string) $branch->currency_code;

        return $rows->map(static fn (object $row): array => [
            'method' => (string) $row->method,
            'label' => PaymentMethods::label((string) $row->method),
            'currency_code' => (string) $row->currency_code,
            'amount_minor' => (int) $row->amount_minor,
            'payments_count' => (int) $row->payments_count,
            'is_base_currency' => (string) $row->currency_code === $baseCurrency,
            'percent' => $totalsByCurrency[(string) $row->currency_code] > 0
                ? round((int) $row->amount_minor / $totalsByCurrency[(string) $row->currency_code] * 100, 1)
                : 0.0,
        ])->all();
    }

    /**
     * @return array<int, array{vehicle: string, asks: int}>
     */
    private function vehiclesAskedAbout(Branch $branch, CarbonImmutable $today, int $days): array
    {
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays($days - 1)->startOfDay(), $today->endOfDay());
        $rows = CustomerRequest::query()
            ->where('branch_id', $branch->id)
            ->whereBetween('requested_at', [$fromUtc, $toUtc])
            ->whereNotNull('vehicle_make')
            ->whereNotNull('vehicle_model')
            ->whereRaw("TRIM(vehicle_make) != ''")
            ->whereRaw("TRIM(vehicle_model) != ''")
            ->selectRaw("CONCAT(TRIM(vehicle_make), ' ', TRIM(vehicle_model)) as vehicle, COUNT(*) as asks")
            ->groupBy('vehicle')
            ->orderByDesc('asks')
            ->limit(8)
            ->get();

        return $rows->map(static fn (object $row): array => [
            'vehicle' => (string) $row->vehicle,
            'asks' => (int) $row->asks,
        ])->all();
    }

    /**
     * @return array<int, array{part: string, asks: int}>
     */
    private function missedSales(Branch $branch, CarbonImmutable $today, int $days): array
    {
        [$fromUtc, $toUtc] = $this->utcWindow($today->subDays($days - 1)->startOfDay(), $today->endOfDay());
        $rows = CustomerRequest::query()
            ->where('branch_id', $branch->id)
            ->where('was_in_stock', false)
            ->whereBetween('requested_at', [$fromUtc, $toUtc])
            ->selectRaw('TRIM(requested_name) as part, COUNT(*) as asks')
            ->groupBy('part')
            ->orderByDesc('asks')
            ->limit(8)
            ->get();

        return $rows->map(static fn (object $row): array => [
            'part' => (string) $row->part,
            'asks' => (int) $row->asks,
        ])->all();
    }

    /**
     * @return Collection<string, object>
     */
    private function netProductSales(Branch $branch, CarbonImmutable $fromUtc, CarbonImmutable $toUtc): Collection
    {
        $sales = DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sale_items.branch_id', $branch->id)
            ->where('sales.branch_id', $branch->id)
            ->where('sales.status', '!=', 'voided')
            ->whereBetween('sales.created_at', [$fromUtc, $toUtc])
            ->selectRaw(
                'sale_items.product_id, '
                .'sale_items.sku, '
                .'sale_items.product_name, '
                .'SUM(sale_items.quantity) as units_sold, '
                .'SUM(sale_items.total_minor) as revenue_minor, '
                .'SUM(CASE WHEN sale_items.unit_cost_minor IS NOT NULL THEN sale_items.total_minor - (sale_items.unit_cost_minor * sale_items.quantity) ELSE 0 END) as profit_minor, '
                .'SUM(CASE WHEN sale_items.unit_cost_minor IS NULL THEN 1 ELSE 0 END) as unpriced_lines'
            )
            ->groupBy('sale_items.product_id', 'sale_items.sku', 'sale_items.product_name')
            ->get()
            ->keyBy('product_id');

        foreach ($sales as $saleRow) {
            $saleRow->unpriced_return_lines = 0;
        }

        $returns = DB::table('sale_return_items')
            ->join('sale_returns', 'sale_return_items.sale_return_id', '=', 'sale_returns.id')
            ->leftJoin('sale_items', 'sale_return_items.sale_item_id', '=', 'sale_items.id')
            ->where('sale_return_items.branch_id', $branch->id)
            ->where('sale_returns.branch_id', $branch->id)
            ->where('sale_returns.status', 'approved')
            ->whereBetween('sale_returns.created_at', [$fromUtc, $toUtc])
            ->selectRaw(
                'sale_return_items.product_id, '
                .'SUM(sale_return_items.quantity) as returned_units, '
                .'SUM(sale_return_items.amount_minor) as returned_minor, '
                .'SUM(CASE WHEN sale_items.unit_cost_minor IS NOT NULL THEN sale_return_items.amount_minor - (sale_items.unit_cost_minor * sale_return_items.quantity) ELSE 0 END) as returned_profit_minor, '
                .'SUM(CASE WHEN sale_items.unit_cost_minor IS NULL THEN 1 ELSE 0 END) as unpriced_return_lines'
            )
            ->groupBy('sale_return_items.product_id')
            ->get()
            ->keyBy('product_id');

        foreach ($returns as $productId => $returnRow) {
            $saleRow = $sales->get((string) $productId);

            if ($saleRow === null) {
                continue;
            }

            $saleRow->units_sold = (float) $saleRow->units_sold - (float) $returnRow->returned_units;
            $saleRow->revenue_minor = (int) $saleRow->revenue_minor - (int) $returnRow->returned_minor;
            $saleRow->profit_minor = (int) $saleRow->profit_minor - (int) $returnRow->returned_profit_minor;
            $saleRow->unpriced_lines = (int) $saleRow->unpriced_lines + (int) ($returnRow->unpriced_return_lines ?? 0);
        }

        return $sales;
    }

    /**
     * @return Collection<string, object>
     */
    private function stockLevels(Branch $branch): Collection
    {
        return StockLevel::query()
            ->join('products', static function ($join) use ($branch): void {
                $join->on('stock_levels.product_id', '=', 'products.id')
                    ->where('products.branch_id', $branch->id);
            })
            ->join('units', 'products.base_unit_id', '=', 'units.id')
            ->leftJoin('categories', 'products.category_id', '=', 'categories.id')
            ->where('stock_levels.branch_id', $branch->id)
            ->select('stock_levels.*', 'products.sku', 'products.name', 'products.selling_price_minor', 'units.code as unit_code', 'categories.name as category_name')
            ->get()
            ->keyBy('product_id');
    }

    private function trackedProductCount(Branch $branch): int
    {
        return StockLevel::query()
            ->join('products', static function ($join) use ($branch): void {
                $join->on('stock_levels.product_id', '=', 'products.id')
                    ->where('products.branch_id', $branch->id);
            })
            ->where('stock_levels.branch_id', $branch->id)
            ->count();
    }

    private function timezone(Branch $branch): string
    {
        return $branch->timezone ?: 'Africa/Harare';
    }

    /**
     * @return array{0: CarbonImmutable, 1: CarbonImmutable}
     */
    private function utcWindow(CarbonImmutable $fromLocal, CarbonImmutable $toLocal): array
    {
        return [$fromLocal->utc(), $toLocal->utc()];
    }
}
