<?php

namespace Tests\Feature\Sales;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class ProductUnitCostTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private \App\Models\Branch $branch;
    private \App\Models\User $cashier;
    private \App\Models\User $admin;
    private \App\Models\Product $product;
    private \App\Models\Unit $unit;

    protected function setUp(): void
    {
        parent::setUp();

        $platform = $this->platform();
        $this->branch = $this->branch($platform, 'UC');
        $cashier = $this->user('Cashier');
        $this->cashier = $cashier;
        $admin = $this->user('Admin');
        $this->admin = $admin;
        $this->membership($this->branch, $cashier, 'cashier');
        $this->membership($this->branch, $admin, 'admin');

        $unit = $this->unit($this->branch, 'PCS');
        $this->unit = $unit;

        $product = $this->product($this->branch, $unit, null, 'UC-1', 'Costed Product', null, 1000);
        $this->product = $product;
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);
    }

    public function test_product_can_store_unit_cost_minor(): void
    {
        $response = $this->withAuthToken($this->admin)
            ->postJson("/api/branches/{$this->branch->id}/products", [
                'name' => 'Costed Product Two',
                'sku' => 'UC-2',
                'base_unit_id' => $this->unit->id,
                'selling_price' => '10.00',
                'unit_cost_minor' => 250,
            ])
            ->assertCreated()
            ->assertJsonPath('data.unit_cost_minor', 250);

        $this->assertDatabaseHas('products', [
            'sku' => 'UC-2',
            'unit_cost_minor' => 250,
        ]);
    }

    public function test_checkout_snapshots_unit_cost_and_computes_line_profit(): void
    {
        $product = $this->product;
        $product->forceFill(['unit_cost_minor' => 400])->save();

        $saleId = $this->withAuthToken($this->cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $this->unit->id, 'quantity' => '2'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 2000, 'currency_code' => 'USD'],
                ],
            ])
            ->assertCreated()
            ->json('data.id');

        $sale = \App\Models\Sale::findOrFail($saleId);
        $item = $sale->items()->firstOrFail();
        $this->assertSame(400, $item->unit_cost_minor);
        $this->assertSame(2000 - (400 * 2), $item->total_minor - 800);

        $response = $this->withAuthToken($this->cashier)
            ->getJson("/api/branches/{$this->branch->id}/sales/{$saleId}")
            ->assertOk()
            ->json('data');

        $this->assertSame(400, $response['items'][0]['unit_cost_minor']);
        $this->assertSame(1200, $response['items'][0]['line_profit_minor']);
    }

    public function test_line_profit_is_null_when_unit_cost_is_missing(): void
    {
        $saleId = $this->withAuthToken($this->cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $this->product->id, 'unit_id' => $this->unit->id, 'quantity' => '1'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 1000, 'currency_code' => 'USD'],
                ],
            ])
            ->assertCreated()
            ->json('data.id');

        $sale = \App\Models\Sale::findOrFail($saleId);
        $item = $sale->items()->firstOrFail();
        $this->assertNull($item->unit_cost_minor);

        $response = $this->withAuthToken($this->cashier)
            ->getJson("/api/branches/{$this->branch->id}/sales/{$saleId}")
            ->assertOk()
            ->json('data');

        $this->assertNull($response['items'][0]['unit_cost_minor']);
        $this->assertNull($response['items'][0]['line_profit_minor']);
    }
}
