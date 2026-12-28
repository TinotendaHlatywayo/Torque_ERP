<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\DemoController;
use App\Models\Branch;
use App\Models\Product;
use App\Models\ReportExport;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class DemoComprehensiveSeedingTest extends TestCase
{
    use RefreshDatabase;

    private const ADMIN_EMAIL = 'admin@example.test';

    private const ADMIN_PASSWORD = 'secret123';

    public function test_seed_populates_all_modules_is_idempotent_and_wipe_is_branch_scoped(): void
    {
        config([
            'seeding.admin_email' => self::ADMIN_EMAIL,
            'seeding.admin_password' => self::ADMIN_PASSWORD,
        ]);

        $this->seed(DatabaseSeeder::class);
        app(DemoController::class)->seed();

        $branch = Branch::where('code', 'TMS-01')->firstOrFail();
        $tables = $this->seededTables();
        $admin = User::where('email', self::ADMIN_EMAIL)->firstOrFail();

        $platformExport = ReportExport::create([
            'scope_type' => 'platform',
            'scope_id' => (string) Str::ulid(),
            'report_type' => 'branch_comparison',
            'file_path' => 'private/exports/platform-demo-wipe.csv',
            'expires_at' => now()->addDay(),
            'created_by' => $admin->id,
        ]);

        app(DemoController::class)->seed();

        $counts = $this->branchCounts($branch, $tables);
        $payslipLines = $this->payslipLineCount($branch);

        foreach ($counts as $table => $count) {
            $this->assertGreaterThan(0, $count, "zero rows for {$table}");
        }

        $this->assertGreaterThan(0, $payslipLines, 'payslip_lines');

        $this->assertSame(4, User::whereIn('email', $this->demoEmails($branch))->count());
        $this->assertSame(1, DB::table('cms_pages')->where('slug', 'demo-store-guide')->count());
        $this->assertSame(1, DB::table('settings')
            ->where('scope_type', 'branch')
            ->where('scope_id', $branch->id)
            ->where('key', 'registration_notes')
            ->count());
        $this->assertSame(1, DB::table('stock_transfers')
            ->where('source_branch_id', $branch->id)
            ->count());
        $this->assertDashboardIsClean($branch);

        // Phase 5 requirements: 12 months sales with unit costs and payment methods, customer requests, overdue/expiring.
        $this->assertGreaterThanOrEqual(12, DB::table('sales')->where('branch_id', $branch->id)->where('idempotency_key', 'like', 'demo-sale:%month-%')->count());
        $this->assertGreaterThan(0, DB::table('sale_items')->join('sales','sales.id','=','sale_items.sale_id')->where('sales.branch_id', $branch->id)->whereNotNull('sale_items.unit_cost_minor')->count());
        $this->assertGreaterThanOrEqual(1, DB::table('payments')->join('sales','sales.id','=','payments.sale_id')->where('sales.branch_id', $branch->id)->distinct()->count('payments.method'));
        $this->assertGreaterThan(0, DB::table('customer_requests')->where('branch_id', $branch->id)->where('is_demo', true)->count());
        $this->assertGreaterThan(0, DB::table('customer_requests')->where('branch_id', $branch->id)->where('vehicle_make', '!=', null)->count());
        $overdueTask = DB::table('tasks')->where('branch_id', $branch->id)->where('title', 'Demo: follow up overdue supplier bill')->first();
        $this->assertNotNull($overdueTask);
        $this->assertNotNull($overdueTask->due_at);
        $expiring = \App\Models\Reservation::where('branch_id', $branch->id)
            ->where('idempotency_key', $this->stableUuid($branch->id.'|reservation|expiring-today'))
            ->first();
        $this->assertNotNull($expiring);
        $this->assertSame('expiring@example.com', $expiring->customer_email);
        $this->assertTrue($expiring->expires_at->lte(now()->endOfDay()));
        $this->assertGreaterThan(0, DB::table('supplier_bills')->where('branch_id', $branch->id)->where('bill_number', 'DEMO-INV-OVERDUE')->count());
        $this->assertGreaterThan(0, DB::table('assets')->where('branch_id', $branch->id)->where('name', 'Demo Diagnostic Scanner')->where('next_service_due', '<=', now()->toDateString())->count());
        $this->assertGreaterThan(0, DB::table('service_jobs')->where('branch_id', $branch->id)->where('status', 'waiting_for_parts')->count());
        $this->assertGreaterThanOrEqual(1, DB::table('stock_transfers')->where('source_branch_id', $branch->id)->where('status', 'in_transit')->count());

        $demoManager = User::where('email', array_values($this->demoEmails($branch))[0])->firstOrFail();
        $demoExport = ReportExport::create([
            'scope_type' => 'branch',
            'scope_id' => $branch->id,
            'report_type' => 'stock_valuation',
            'file_path' => 'private/exports/demo-manager-export.csv',
            'expires_at' => now()->addDay(),
            'created_by' => $demoManager->id,
        ]);

        app(DemoController::class)->seed();

        $this->assertSame($counts, $this->branchCounts($branch, $tables));
        $this->assertSame($payslipLines, $this->payslipLineCount($branch));
        $this->assertSame(4, User::whereIn('email', $this->demoEmails($branch))->count());
        $this->assertSame(1, DB::table('cms_pages')->where('slug', 'demo-store-guide')->count());
        $this->assertSame(1, DB::table('stock_transfers')
            ->where('source_branch_id', $branch->id)
            ->count());
        $this->assertDatabaseHas('report_exports', ['id' => $platformExport->id]);
        $this->assertDatabaseHas('report_exports', ['id' => $demoExport->id]);
        $this->assertDashboardIsClean($branch);

        app(DemoController::class)->wipe();

        foreach ($tables as $table) {
            $this->assertSame(0, DB::table($table)->where('branch_id', $branch->id)->count(), $table);
        }

        $this->assertSame(0, $this->payslipLineCount($branch));
        $this->assertSame(0, User::whereIn('email', $this->demoEmails($branch))->count());
        $this->assertSame(0, DB::table('cms_pages')->where('slug', 'demo-store-guide')->count());
        $this->assertSame(0, DB::table('settings')
            ->where('scope_type', 'branch')
            ->where('scope_id', $branch->id)
            ->count());
        $this->assertSame(0, DB::table('stock_transfers')
            ->where('source_branch_id', $branch->id)
            ->count());
        $this->assertDatabaseHas('report_exports', ['id' => $platformExport->id]);
        $this->assertDatabaseMissing('report_exports', ['id' => $demoExport->id]);

        $this->assertSame(0, Branch::withTrashed()->where('code', 'DEMO-DST-'.$branch->code)->count());
        $this->assertSame(0, Branch::withTrashed()->count());
        $this->assertSame(0, Product::count());
        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_wipe_removes_only_demo_and_keeps_real_records_and_stock(): void
    {
        config([
            'seeding.admin_email' => self::ADMIN_EMAIL,
            'seeding.admin_password' => self::ADMIN_PASSWORD,
        ]);

        $this->seed(DatabaseSeeder::class);
        app(DemoController::class)->seed();

        $branch = Branch::where('code', 'TMS-01')->firstOrFail();
        $admin = User::where('email', self::ADMIN_EMAIL)->firstOrFail();

        $realUnit = \App\Models\Unit::create(['branch_id' => $branch->id, 'code' => 'REAL2', 'name' => 'Real2', 'symbol' => 'r2', 'is_active' => true]);
        $realCategory = \App\Models\Category::create(['branch_id' => $branch->id, 'name' => 'Real Cat 2', 'slug' => 'real-cat-2', 'is_active' => true]);
        $realProduct = Product::create([
            'branch_id' => $branch->id, 'base_unit_id' => $realUnit->id, 'category_id' => $realCategory->id,
            'name' => 'Real Item', 'sku' => 'REAL-KEEP-1', 'selling_price_minor' => 2000, 'currency_code' => 'USD', 'track_stock' => true, 'is_active' => true,
        ]);
        $realLevel = \App\Models\StockLevel::create(['branch_id' => $branch->id, 'product_id' => $realProduct->id, 'quantity_on_hand' => '10.0000', 'quantity_reserved' => '0.0000']);
        $realCustomer = \App\Models\Customer::create(['branch_id' => $branch->id, 'name' => 'Real Keeper', 'phone' => '+263770001111', 'is_active' => true]);
        $realAccountId = (string) Str::ulid();
        DB::table('payment_accounts')->insert([
            'id' => $realAccountId, 'branch_id' => $branch->id, 'name' => 'Real Cash', 'type' => 'cash',
            'currency_code' => 'USD', 'is_active' => true, 'is_demo' => false, 'created_at' => now(), 'updated_at' => now(),
        ]);

        $realSaleId = (string) Str::ulid();
        DB::table('sales')->insert([
            'id' => $realSaleId, 'branch_id' => $branch->id, 'customer_id' => $realCustomer->id,
            'sale_number' => 'REAL-SALE-2', 'status' => 'completed', 'payment_status' => 'paid',
            'subtotal_minor' => 4000, 'discount_minor' => 0, 'tax_minor' => 0, 'total_minor' => 4000, 'paid_minor' => 4000,
            'currency_code' => 'USD', 'idempotency_key' => 'real-sale-2', 'request_hash' => hash('sha256','real-sale-2'),
            'actor_id' => $admin->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('sale_items')->insert([
            'id' => (string) Str::ulid(), 'branch_id' => $branch->id, 'sale_id' => $realSaleId, 'product_id' => $realProduct->id,
            'product_name' => $realProduct->name, 'sku' => $realProduct->sku,
            'unit_id' => $realUnit->id, 'unit_code' => 'REAL2', 'quantity' => '2.0000',
            'unit_price_minor' => 2000, 'discount_minor' => 0, 'tax_minor' => 0, 'total_minor' => 4000,
            'unit_cost_minor' => 1000, 'currency_code' => 'USD', 'created_at' => now(),
        ]);
        $realLevel->update(['quantity_on_hand' => '8.0000']); // after real sale

        app(DemoController::class)->wipe();

        $this->assertDatabaseHas('products', ['id' => $realProduct->id, 'sku' => 'REAL-KEEP-1']);
        $this->assertDatabaseHas('stock_levels', ['id' => $realLevel->id, 'quantity_on_hand' => '8.0000']);
        $this->assertDatabaseHas('customers', ['id' => $realCustomer->id, 'name' => 'Real Keeper']);
        $this->assertDatabaseHas('sales', ['id' => $realSaleId, 'sale_number' => 'REAL-SALE-2']);
        $this->assertDatabaseHas('sale_items', ['sale_id' => $realSaleId, 'product_id' => $realProduct->id]);
        $this->assertDatabaseHas('payment_accounts', ['id' => $realAccountId, 'is_demo' => false]);

        $this->assertSame(0, DB::table('sales')->where('branch_id', $branch->id)->where('idempotency_key', 'like', 'demo-%')->count());
        $this->assertSame(0, DB::table('payment_accounts')->where('branch_id', $branch->id)->where('is_demo', true)->count());
        $this->assertSame(0, DB::table('customer_requests')->where('branch_id', $branch->id)->where('is_demo', true)->count());
        $this->assertSame(0, DB::table('money_movements')->where('branch_id', $branch->id)->where(function ($q) { $q->where('source', 'demo')->orWhere('reference', 'like', 'DEMO-%')->orWhere('idempotency_key', 'like', 'demo-%'); })->count());
        $this->assertSame(0, DB::table('stock_transfers')->where('source_branch_id', $branch->id)->where('reason', 'like', 'Demo %')->count());
        $this->assertSame(1, DB::table('sales')->where('branch_id', $branch->id)->where('sale_number', 'REAL-SALE-2')->count());
    }

    private function assertDashboardIsClean(Branch $branch): void
    {
        $admin = User::where('email', self::ADMIN_EMAIL)->firstOrFail();
        $token = $admin->createToken('test')->plainTextToken;

        $data = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson("/api/branches/{$branch->id}/dashboard/v2")
            ->assertOk()
            ->json('data');

        $this->assertSame('PASS', $data['data_quality']['status']);
        $this->assertSame([], $data['data_quality']['warnings']);
        $this->assertNotNull($data['cash_forecast']['forecast_cash_position_minor']);
    }

    private function branchCounts(Branch $branch, array $tables): array
    {
        $counts = [];

        foreach ($tables as $table) {
            $counts[$table] = DB::table($table)->where('branch_id', $branch->id)->count();
        }

        return $counts;
    }

    private function payslipLineCount(Branch $branch): int
    {
        return DB::table('payslip_lines')
            ->whereIn('payslip_id', DB::table('payslips')->where('branch_id', $branch->id)->pluck('id'))
            ->count();
    }

    private function seededTables(): array
    {
        return [
            'stock_levels',
            'stock_movements',
            'payment_accounts',
            'money_movements',
            'sales',
            'sale_items',
            'payments',
            'sale_returns',
            'sale_return_items',
            'expenses',
            'supplier_bills',
            'supplier_bill_payments',
            'reservations',
            'workshop_services',
            'service_jobs',
            'stocktakes',
            'stocktake_lines',
            'assets',
            'asset_maintenances',
            'salary_grades',
            'leave_types',
            'payroll_statutory_rules',
            'employees',
            'employee_salary_assignments',
            'employee_pay_components',
            'attendance_records',
            'leave_requests',
            'disciplinary_records',
            'hr_attachments',
            'payroll_periods',
            'payroll_runs',
            'payslips',
            'payroll_accruals',
            'payroll_payments',
            'loyalty_configs',
            'loyalty_sale_events',
            'loyalty_qualifications',
            'tasks',
            'notification_deliveries',
            'products',
            'customers',
            'categories',
            'units',
        ];
    }

    private function demoEmails(Branch $branch): array
    {
        $slug = Str::slug($branch->code);

        return [
            'manager@demo-'.$slug.'.test',
            'cashier@demo-'.$slug.'.test',
            'storekeeper@demo-'.$slug.'.test',
            'accountant@demo-'.$slug.'.test',
        ];
    }

    private function stableUuid(string $value): string
    {
        $hash = md5($value);

        return sprintf(
            '%s-%s-%s-%s-%s',
            substr($hash, 0, 8),
            substr($hash, 8, 4),
            substr($hash, 12, 4),
            substr($hash, 16, 4),
            substr($hash, 20, 12),
        );
    }
}
