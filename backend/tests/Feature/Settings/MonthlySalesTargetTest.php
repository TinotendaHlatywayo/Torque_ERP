<?php

namespace Tests\Feature\Settings;

use App\Models\Sale;
use App\Models\SaleReturn;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class MonthlySalesTargetTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private \App\Models\Branch $branch;
    private \App\Models\User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $platform = $this->platform();
        $this->branch = $this->branch($platform, 'MST');
        $admin = $this->user('Admin');
        $this->admin = $admin;
        $this->membership($this->branch, $admin, 'admin');
    }

    private function checkoutOneUnit(): string
    {
        $unit = $this->unit($this->branch, 'PCS');
        $product = $this->product($this->branch, $unit, null, 'MST-1', 'Target Product', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $response = $this->withAuthToken($this->admin)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '1'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 1000, 'currency_code' => $this->branch->currency_code],
                ],
            ])
            ->assertCreated()
            ->json('data.id');

        return $response;
    }

    public function test_monthly_sales_target_setting_is_allowed_and_stored(): void
    {
        $response = $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/settings", [
                'key' => 'monthly_sales_target',
                'value' => 250000,
            ])
            ->assertOk()
            ->assertJsonPath('data.key', 'monthly_sales_target');

        $this->assertDatabaseHas('settings', [
            'scope_type' => 'branch',
            'scope_id' => $this->branch->id,
            'key' => 'monthly_sales_target',
        ]);

        $payload = $this->withAuthToken($this->admin)
            ->getJson("/api/branches/{$this->branch->id}/settings")
            ->assertOk()
            ->json();

        $this->assertContains('monthly_sales_target', $payload['allowed_keys']);
        $this->assertSame(250000, $payload['data']['monthly_sales_target']);
    }

    public function test_dashboard_financial_metrics_expose_current_month_invoiced_revenue_and_target_progress(): void
    {
        $saleId = $this->checkoutOneUnit();
        $this->assertNotEmpty($saleId);

        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/settings", [
                'key' => 'monthly_sales_target',
                'value' => 250000,
            ])
            ->assertOk();

        $payload = $this->withAuthToken($this->admin)
            ->getJson("/api/branches/{$this->branch->id}/dashboard/v2")
            ->assertOk()
            ->json('data.finance_metrics');

        $this->assertSame(1000, $payload['invoiced_revenue_monthly_minor']);
        $this->assertSame(250000, $payload['monthly_sales_target_minor']);
        $this->assertSame(0.4, $payload['monthly_sales_target_progress_percent']);
        $this->assertNotEmpty($payload['monthly_window_label']);
    }

    public function test_monthly_invoiced_revenue_is_reduced_by_approved_returns_in_the_same_month(): void
    {
        $saleId = $this->checkoutOneUnit();
        $this->assertNotEmpty($saleId);

        $sale = Sale::find($saleId);
        $return = SaleReturn::create([
            'branch_id' => $this->branch->id,
            'sale_id' => $sale->id,
            'return_number' => 'MST-RET-1',
            'status' => 'approved',
            'restock_decision' => 'pending',
            'refund_status' => 'refunded',
            'reason' => 'Customer return',
            'currency_code' => $this->branch->currency_code,
            'total_minor' => 400,
            'idempotency_key' => 'mst-return-'.uniqid(),
            'request_hash' => hash('sha256', 'mst-return-'.uniqid()),
        ]);
        $return->forceFill(['created_at' => now()])->save();

        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/settings", [
                'key' => 'monthly_sales_target',
                'value' => 250000,
            ])
            ->assertOk();

        $payload = $this->withAuthToken($this->admin)
            ->getJson("/api/branches/{$this->branch->id}/dashboard/v2")
            ->assertOk()
            ->json('data.finance_metrics');

        $this->assertSame(600, $payload['invoiced_revenue_monthly_minor']);
        $this->assertSame(250000, $payload['monthly_sales_target_minor']);
    }
}
