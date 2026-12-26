<?php

namespace Tests\Feature\Sales;

use App\Models\Branch;
use App\Models\Platform;
use App\Models\Product;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class PaymentMethodSettingsTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private Platform $platform;

    private Branch $branch;

    private User $admin;

    private User $cashier;

    private Product $product;

    private Unit $unit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->platform = $this->platform();
        $this->branch = $this->branch($this->platform, 'PAY');

        $this->admin = $this->user('Branch Admin');
        $this->cashier = $this->user('Cashier');
        $this->membership($this->branch, $this->admin, 'admin');
        $this->membership($this->branch, $this->cashier, 'cashier');

        $this->unit = $this->unit($this->branch, 'PCS', true);
        $this->product = $this->product($this->branch, $this->unit, null, 'PAY-1', 'Payment Product', null, 1000);
        $this->product->stockLevel()->update(['quantity_on_hand' => '100.0000']);
    }

    public function test_default_payment_methods_include_specific_wallets_and_currencies(): void
    {
        $response = $this->withAuthToken($this->cashier)
            ->getJson("/api/branches/{$this->branch->id}/payment-methods")
            ->assertOk();

        $values = array_column($response->json('data'), 'value');

        $this->assertContains('cash_usd', $values);
        $this->assertContains('cash_zwg', $values);
        $this->assertContains('ecocash_usd', $values);
        $this->assertContains('ecocash_zwg', $values);
    }

    public function test_a_branch_can_configure_its_own_payment_methods(): void
    {
        $methods = [
            ['value' => 'cash_usd', 'label' => 'Cash USD'],
            ['value' => 'ecocash_zwg', 'label' => 'EcoCash ZWG'],
        ];

        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/payment-methods", ['methods' => $methods])
            ->assertOk()
            ->assertJsonPath('data.0.value', 'cash_usd')
            ->assertJsonPath('data.1.label', 'EcoCash ZWG');

        $this->withAuthToken($this->cashier)
            ->getJson("/api/branches/{$this->branch->id}/payment-methods")
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_checkout_accepts_configured_methods_and_rejects_unknown_ones(): void
    {
        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/payment-methods", [
                'methods' => [['value' => 'ecocash_usd', 'label' => 'EcoCash USD']],
            ])
            ->assertOk();

        $payload = fn (string $method): array => [
            'lines' => [[
                'product_id' => $this->product->id,
                'unit_id' => $this->unit->id,
                'quantity' => 1,
            ]],
            'payments' => [[
                'method' => $method,
                'amount_minor' => 1000,
                'currency_code' => 'USD',
            ]],
        ];

        $this->withAuthToken($this->cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", $payload('ecocash_usd'))
            ->assertCreated();

        $this->withAuthToken($this->cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$this->branch->id}/checkout", $payload('bitcoin'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payments.0.method');
    }
}
