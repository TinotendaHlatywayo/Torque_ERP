<?php

namespace Tests\Feature\Sales;

use App\Models\MoneyMovement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class SaleVoidReversalTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private \App\Models\Branch $branch;
    private \App\Models\User $manager;
    private \App\Models\Product $product;
    private \App\Models\Unit $unit;

    protected function setUp(): void
    {
        parent::setUp();

        $platform = $this->platform();
        $this->branch = $this->branch($platform, 'VRT');
        $manager = $this->user('Manager');
        $this->manager = $manager;
        $this->membership($this->branch, $manager, 'manager');

        $unit = $this->unit($this->branch, 'PCS');
        $this->unit = $unit;
        $product = $this->product($this->branch, $unit, null, 'VRT-1', 'Void Product', null, 1000);
        $this->product = $product;
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);
    }

    public function test_voiding_a_paid_sale_posts_exactly_one_reversal(): void
    {
        $saleId = $this->checkout(2);

        $this->withAuthToken($this->manager)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/sales/{$saleId}/void", [
                'reason' => 'Customer changed mind',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'voided');

        $reversals = MoneyMovement::where('branch_id', $this->branch->id)
            ->where('source', 'sale_void')
            ->get();

        $this->assertCount(1, $reversals);
        $this->assertSame('sale_void_refund', $reversals->first()->movement_type);
        $this->assertSame('out', $reversals->first()->direction);
        $this->assertSame('void:'.$saleId, $reversals->first()->idempotency_key);
        $this->assertSame($reversals->first()->amount_minor, 2000);
        $this->assertSame((string) $saleId, (string) $reversals->first()->source_id);

        $original = MoneyMovement::where('branch_id', $this->branch->id)
            ->where('source', 'sale_payment')
            ->where('source_id', (string) $saleId)
            ->firstOrFail();
        $this->assertSame((string) $original->payment_account_id, (string) $reversals->first()->payment_account_id);
    }

    public function test_duplicate_void_does_not_post_a_second_reversal(): void
    {
        $saleId = $this->checkout(1);

        $this->withAuthToken($this->manager)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/sales/{$saleId}/void", [
                'reason' => 'First void',
            ])
            ->assertOk();

        $this->withAuthToken($this->manager)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/sales/{$saleId}/void", [
                'reason' => 'Second void',
            ])
            ->assertOk();

        $this->assertSame(1, MoneyMovement::where('branch_id', $this->branch->id)->where('source', 'sale_void')->count());
    }

    public function test_voiding_an_unpaid_sale_posts_no_reversal(): void
    {
        $saleId = $this->checkout(1, false);

        $this->withAuthToken($this->manager)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/sales/{$saleId}/void", [
                'reason' => 'Never paid',
            ])
            ->assertOk();

        $this->assertSame(0, MoneyMovement::where('branch_id', $this->branch->id)->where('source', 'sale_void')->count());
    }

    private function checkout(int $quantity, bool $withPayment = true): string
    {
        $payload = [
            'lines' => [
                ['product_id' => $this->product->id, 'unit_id' => $this->unit->id, 'quantity' => (string) $quantity],
            ],
        ];

        if ($withPayment) {
            $payload['payments'] = [
                ['method' => 'cash', 'amount_minor' => 1000 * $quantity, 'currency_code' => 'USD'],
            ];
        }

        return $this->withAuthToken($this->manager)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", $payload)
            ->assertCreated()
            ->json('data.id');
    }
}
