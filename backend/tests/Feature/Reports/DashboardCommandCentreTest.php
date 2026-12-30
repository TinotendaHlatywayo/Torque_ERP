<?php

namespace Tests\Feature\Reports;

use App\Models\Asset;
use App\Models\Branch;
use App\Models\Category;
use App\Models\CustomerRequest;
use App\Models\MoneyMovement;
use App\Models\Payment;
use App\Models\PaymentAccount;
use App\Models\Platform;
use App\Models\Product;
use App\Models\Reservation;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SupplierBill;
use App\Models\Task;
use App\Models\Unit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class DashboardCommandCentreTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private Platform $platform;

    private Branch $branch;

    private Unit $unit;

    private User $admin;

    private User $restricted;

    protected function setUp(): void
    {
        parent::setUp();

        $this->platform = $this->platform();
        $this->branch = $this->branch($this->platform, 'CC-01');
        $this->unit = $this->unit($this->branch);
        $this->admin = $this->user('Command Centre Admin');
        $this->restricted = $this->user('Command Centre Restricted');
        $this->membership($this->branch, $this->admin, 'admin');
        $this->membership($this->branch, $this->restricted, 'restricted', true, []);
    }

    public function test_overview_uses_real_finance_forecast_and_attention_records(): void
    {
        config()->set('inventory_intelligence.cash_forecast.minimum_cash_events', 0);

        $product = $this->productWithStock('CC-SHOCK', '1');
        $this->createSale($product, '2', 5000, CarbonImmutable::now()->subHour(), unitCostMinor: 3000);

        $account = PaymentAccount::create([
            'branch_id' => $this->branch->id,
            'name' => 'Real Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
            'is_demo' => false,
        ]);
        $this->movement($account, 'in', 100000, 'opening', 10);
        $this->movement($account, 'in', 5000, 'sale_payment', 0);

        Task::create([
            'branch_id' => $this->branch->id,
            'title' => 'Overdue call',
            'status' => Task::STATUS_OPEN,
            'priority' => 'high',
            'due_at' => now()->subDay(),
            'created_by' => $this->admin->id,
        ]);
        Task::create([
            'branch_id' => $this->branch->id,
            'title' => 'Future call',
            'status' => Task::STATUS_OPEN,
            'priority' => 'normal',
            'due_at' => now()->addDays(3),
            'created_by' => $this->admin->id,
        ]);

        $reservation = Reservation::create([
            'branch_id' => $this->branch->id,
            'product_id' => $product->id,
            'unit_id' => $this->unit->id,
            'reservation_number' => 'RES-CC-1',
            'product_name' => $product->name,
            'quantity' => '1',
            'amount_minor' => 2500,
            'currency_code' => 'USD',
            'customer_name' => 'Test Customer',
            'status' => Reservation::STATUS_AWAITING_PAYMENT,
            'expires_at' => CarbonImmutable::now('UTC')->setTime(21, 59, 59),
            'token_hash' => hash('sha256', 'res-cc-1'),
            'idempotency_key' => 'res-cc-1',
            'request_hash' => hash('sha256', 'request-cc-1'),
        ]);

        SupplierBill::create([
            'branch_id' => $this->branch->id,
            'supplier_name' => 'Test Supplier',
            'bill_number' => 'BILL-CC-1',
            'amount_minor' => 20000,
            'paid_minor' => 0,
            'currency_code' => 'USD',
            'bill_date' => now()->subDays(2)->toDateString(),
            'due_date' => now()->addDays(5)->toDateString(),
            'status' => 'unpaid',
            'actor_id' => $this->admin->id,
        ]);

        Asset::create([
            'branch_id' => $this->branch->id,
            'name' => 'Delivery Van',
            'acquisition_date' => now()->subYear()->toDateString(),
            'cost_minor' => 500000,
            'currency_code' => 'USD',
            'location' => 'Main Depot',
            'custodian' => 'Test Manager',
            'status' => Asset::STATUS_ACTIVE,
            'next_service_due' => now()->subDay()->toDateString(),
            'actor_id' => $this->admin->id,
        ]);

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('overview'))
            ->assertOk()
            ->json('data');

        $this->assertSame(105000, $data['finance_metrics']['cash_position_minor']);
        $this->assertSame(5000, $data['finance_metrics']['invoiced_revenue_minor']);
        $this->assertTrue($data['reconciliation']['matches']);
        $this->assertCount(31, $data['cash_forecast']['series']);
        $this->assertEquals(85000, $data['cash_forecast']['series'][0]['projected_cash_minor']);

        $keys = array_merge(...array_values($data['attention']));
        $this->assertContains('overdue_tasks', array_column($keys, 'key'));
        $this->assertContains('reservations_expiring_today', array_column($keys, 'key'));
        $this->assertContains('parts_to_reorder', array_column($keys, 'key'));
        $this->assertContains('supplier_bills', array_column($keys, 'key'));
        $this->assertContains('assets_needing_service', array_column($keys, 'key'));
        $this->assertNotContains('cash_reconciliation', array_column($keys, 'key'));
    }

    public function test_overview_reconciles_cash_position_with_ledger_movements(): void
    {
        $account = PaymentAccount::create([
            'branch_id' => $this->branch->id,
            'name' => 'Real Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
            'is_demo' => false,
        ]);
        $this->movement($account, 'in', 100000, 'opening', 10);
        $this->movement($account, 'in', 5000, 'adjustment_in', 2);
        $this->movement($account, 'out', 25000, 'manual_out', 1);

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('overview'))
            ->assertOk()
            ->json('data');

        $this->assertTrue($data['reconciliation']['matches']);
        $this->assertSame(0, $data['reconciliation']['difference_minor']);
        $this->assertSame(80000, $data['reconciliation']['ledger_net_minor']);
        $this->assertNotContains('cash_reconciliation', array_column($data['attention']['do_today'], 'key'));
    }

    public function test_sales_returns_real_units_revenue_profit_payments_and_requests(): void
    {
        $category = $this->category($this->branch, 'Brakes');
        $product = $this->productWithStock('CC-PAD', '10', $category);
        $sale = $this->createSale($product, '3', 4500, CarbonImmutable::now()->subHour(), unitCostMinor: 1000);
        Payment::create([
            'branch_id' => $this->branch->id,
            'sale_id' => $sale->id,
            'method' => 'ecocash_usd',
            'amount_minor' => 4500,
            'currency_code' => 'USD',
            'status' => 'recorded',
            'idempotency_key' => 'pay-cc-1',
        ]);

        CustomerRequest::create([
            'branch_id' => $this->branch->id,
            'requested_name' => 'Clutch Master Cylinder',
            'vehicle_make' => 'Toyota',
            'vehicle_model' => 'Hilux',
            'was_in_stock' => false,
            'quantity' => '1',
            'status' => CustomerRequest::STATUS_OPEN,
            'requested_at' => now()->subDay(),
        ]);

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('sales', ['days' => 30, 'limit' => 5]))
            ->assertOk()
            ->json('data');

        $this->assertSame(30, $data['days']);
        $this->assertSame(5, $data['limit']);
        $this->assertSame('CC-PAD', $data['items'][0]['sku']);
        $this->assertEquals(3.0, $data['items'][0]['units']);
        $this->assertSame(4500, $data['items'][0]['revenue_minor']);
        $this->assertSame(1500, $data['items'][0]['profit_minor']);
        $this->assertEquals(10.0, $data['items'][0]['quantity_available']);
        $this->assertSame('Brakes', $data['items'][0]['category']);
        $this->assertCount(14, $data['daily_sales']);
        $this->assertSame(4500, end($data['daily_sales'])['revenue_minor']);
        $this->assertSame('EcoCash (USD)', $data['payment_mix'][0]['label']);
        $this->assertEquals(100.0, $data['payment_mix'][0]['percent']);
        $this->assertSame('Toyota Hilux', $data['vehicles'][0]['vehicle']);
        $this->assertSame('Clutch Master Cylinder', $data['missed_sales'][0]['part']);
    }

    public function test_sales_excludes_profit_when_unit_cost_is_missing(): void
    {
        $product = $this->productWithStock('CC-NOCOST', '5');
        $this->createSale($product, '1', 1200, CarbonImmutable::now()->subHour(), unitCostMinor: null);

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('sales'))
            ->assertOk()
            ->json('data');

        $this->assertNull($data['items'][0]['profit_minor']);
        $this->assertSame(1, $data['profit_unavailable_products']);
    }

    public function test_inventory_uses_real_stock_cover_and_categories(): void
    {
        $category = $this->category($this->branch, 'Filters');
        $fast = $this->productWithStock('CC-FAST', '6', $category);
        $this->productWithStock('CC-SLOW', '50', $category);
        $this->createSale($fast, '3', 3000, CarbonImmutable::now()->subHour(), unitCostMinor: 1500);

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('inventory'))
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $data['selling']['sold_products']);
        $this->assertSame(2, $data['selling']['tracked_products']);
        $this->assertEquals(50.0, $data['selling']['percent']);
        $this->assertEquals([['category' => 'Filters', 'units' => 3.0]], $data['category_units']);
        $this->assertCount(1, $data['recent_products']);
        $this->assertSame(60, $data['recent_products'][0]['days_of_stock']);
        $this->assertSame('Healthy', $data['recent_products'][0]['status']);
    }

    public function test_endpoints_enforce_authentication_permissions_validation_and_branch_scoping(): void
    {
        $this->getJson($this->endpoint('overview'))->assertUnauthorized();

        $this->withAuthToken($this->restricted)->getJson($this->endpoint('overview'))->assertForbidden();
        $this->withAuthToken($this->restricted)->getJson($this->endpoint('sales'))->assertForbidden();
        $this->withAuthToken($this->restricted)->getJson($this->endpoint('inventory'))->assertForbidden();

        $this->withAuthToken($this->admin)->getJson($this->endpoint('sales', ['days' => 366]))->assertUnprocessable();
        $this->withAuthToken($this->admin)->getJson($this->endpoint('sales', ['limit' => 4]))->assertUnprocessable();

        $otherBranch = $this->branch($this->platform, 'CC-02');
        $otherUser = $this->user('Other Branch Admin');
        $this->membership($otherBranch, $otherUser, 'admin');
        $otherProduct = $this->product($otherBranch, $this->unit($otherBranch), null, 'CC-OTHER', 'Other Product');
        $this->createSaleForBranch($otherBranch, $otherProduct, '1', 9999, CarbonImmutable::now()->subHour());

        $data = $this->withAuthToken($this->admin)
            ->getJson($this->endpoint('sales'))
            ->assertOk()
            ->json('data');

        $this->assertNotContains('CC-OTHER', array_column($data['items'], 'sku'));
    }

    private function endpoint(string $panel, array $params = []): string
    {
        $query = $params === [] ? '' : '?'.http_build_query($params);

        return "/api/branches/{$this->branch->id}/dashboard/{$panel}{$query}";
    }

    private function productWithStock(string $sku, string $quantity, ?Category $category = null): Product
    {
        $product = $this->product($this->branch, $this->unit, $category, $sku, 'Product '.$sku, null, 1500);
        $product->stockLevel()->update(['quantity_on_hand' => $quantity]);

        return $product->refresh();
    }

    private function createSale(Product $product, string $quantity, int $revenueMinor, CarbonImmutable $createdAt, ?int $unitCostMinor = null): Sale
    {
        return $this->createSaleForBranch($this->branch, $product, $quantity, $revenueMinor, $createdAt, $unitCostMinor);
    }

    private function createSaleForBranch(Branch $branch, Product $product, string $quantity, int $revenueMinor, CarbonImmutable $createdAt, ?int $unitCostMinor = null): Sale
    {
        $reference = uniqid('cc-sale-');
        $sale = Sale::create([
            'branch_id' => $branch->id,
            'sale_number' => $reference,
            'status' => 'posted',
            'payment_status' => 'paid',
            'currency_code' => $branch->currency_code,
            'subtotal_minor' => $revenueMinor,
            'total_minor' => $revenueMinor,
            'paid_minor' => $revenueMinor,
            'idempotency_key' => $reference,
            'request_hash' => hash('sha256', $reference),
            'actor_id' => $this->admin->id,
        ]);

        SaleItem::create([
            'branch_id' => $branch->id,
            'sale_id' => $sale->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'sku' => $product->sku,
            'unit_id' => $product->base_unit_id,
            'unit_code' => $product->baseUnit->code,
            'quantity' => $quantity,
            'unit_price_minor' => (int) round($revenueMinor / (float) $quantity),
            'unit_cost_minor' => $unitCostMinor,
            'total_minor' => $revenueMinor,
            'currency_code' => $branch->currency_code,
        ]);

        $sale->forceFill([
            'created_at' => $createdAt->toDateTimeString(),
            'updated_at' => $createdAt->toDateTimeString(),
        ])->save();

        return $sale->refresh();
    }

    private function movement(PaymentAccount $account, string $direction, int $amountMinor, string $source, int $daysAgo): void
    {
        $reference = uniqid('cc-movement-');
        $movement = MoneyMovement::create([
            'branch_id' => $this->branch->id,
            'payment_account_id' => $account->id,
            'movement_type' => match ($source) {
                'opening' => 'opening',
                'sale_payment' => 'sale_payment',
                default => $direction === 'in' ? 'manual_in' : 'manual_out',
            },
            'amount_minor' => $amountMinor,
            'currency_code' => 'USD',
            'direction' => $direction,
            'source' => $source,
            'reason' => 'Command centre test fixture',
            'idempotency_key' => $reference,
            'request_hash' => hash('sha256', $reference),
            'actor_id' => $this->admin->id,
        ]);

        $movement->forceFill([
            'created_at' => now()->subDays($daysAgo)->toDateTimeString(),
        ])->save();
    }
}
