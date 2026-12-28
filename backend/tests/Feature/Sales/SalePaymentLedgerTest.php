<?php

namespace Tests\Feature\Sales;

use App\Models\MoneyMovement;
use App\Models\PaymentAccount;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class SalePaymentLedgerTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    public function test_checkout_payment_posts_to_ledger_exactly_once_even_on_idempotent_replay(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'LED');
        $cashier = $this->user('Cashier');
        $this->membership($branch, $cashier, 'cashier');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'LED-1', 'Ledger Product', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $account = PaymentAccount::create([
            'branch_id' => $branch->id,
            'name' => 'Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
        ]);

        $payload = [
            'lines' => [
                ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '2'],
            ],
            'payments' => [
                ['method' => 'cash_usd', 'amount_minor' => 2000, 'currency_code' => 'USD'],
            ],
        ];

        $key = (string) Str::uuid();
        $first = $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', $key)
            ->postJson("/api/branches/{$branch->id}/checkout", $payload)
            ->assertCreated()
            ->json('data.id');

        $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', $key)
            ->postJson("/api/branches/{$branch->id}/checkout", $payload)
            ->assertCreated()
            ->assertJsonPath('data.id', $first);

        $movements = MoneyMovement::where('branch_id', $branch->id)
            ->where('source', 'sale_payment')
            ->where('source_id', $first)
            ->get();

        $this->assertCount(1, $movements);
        $this->assertSame('in', $movements->first()->direction);
        $this->assertSame('sale_payment', $movements->first()->movement_type);
        $this->assertSame(2000, $movements->first()->amount_minor);
        $this->assertSame($account->id, $movements->first()->payment_account_id);
    }

    public function test_checkout_without_payment_creates_no_sale_payment_movement(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'LED');
        $cashier = $this->user('Cashier');
        $this->membership($branch, $cashier, 'cashier');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'LED-2', 'Ledger Product Two', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '1'],
                ],
                'payments' => [],
            ])
            ->assertCreated();

        $this->assertSame(0, MoneyMovement::where('branch_id', $branch->id)->where('source', 'sale_payment')->count());
    }

    public function test_receivable_collection_posts_to_ledger_exactly_once_on_replay(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'LED');
        $cashier = $this->user('Cashier');
        $admin = $this->user('Admin');
        $this->membership($branch, $cashier, 'cashier');
        $this->membership($branch, $admin, 'admin');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'LED-3', 'Ledger Product Three', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $account = PaymentAccount::create([
            'branch_id' => $branch->id,
            'name' => 'Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
        ]);

        $saleId = $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '2'],
                ],
                'payments' => [],
            ])
            ->assertCreated()
            ->json('data.id');

        $payload = [
            'payment_account_id' => $account->id,
            'amount_minor' => 500,
            'method' => 'cash',
            'currency_code' => 'USD',
        ];
        $key = (string) Str::uuid();

        for ($attempt = 0; $attempt < 2; $attempt++) {
            $this->withAuthToken($admin)
                ->withHeader('Idempotency-Key', $key)
                ->postJson("/api/branches/{$branch->id}/sales/{$saleId}/payments", $payload)
                ->assertOk();
        }

        $movements = MoneyMovement::where('branch_id', $branch->id)
            ->where('source', 'receivable_collection')
            ->where('source_id', $saleId)
            ->get();

        $this->assertCount(1, $movements);
        $this->assertSame(500, $movements->first()->amount_minor);
        $this->assertSame('in', $movements->first()->direction);
    }

    public function test_checkout_fails_when_only_a_demo_account_exists(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'LED');
        $cashier = $this->user('Cashier');
        $this->membership($branch, $cashier, 'cashier');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'LED-4', 'Demo Only Product', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        PaymentAccount::create([
            'branch_id' => $branch->id,
            'name' => 'Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
            'is_demo' => true,
        ]);

        $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '1'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 1000, 'currency_code' => 'USD'],
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payments');
    }

    public function test_checkout_rejects_an_explicit_demo_flagged_account_named_like_real_account(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'LED');
        $cashier = $this->user('Cashier');
        $this->membership($branch, $cashier, 'cashier');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'LED-5', 'Demo Account Product', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $demoAccount = PaymentAccount::create([
            'branch_id' => $branch->id,
            'name' => 'Bank Account',
            'type' => 'bank',
            'currency_code' => 'USD',
            'is_active' => true,
            'is_demo' => true,
        ]);

        $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '1'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 1000, 'currency_code' => 'USD', 'payment_account_id' => $demoAccount->id],
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payments');
    }

    public function test_checkout_allows_real_account_named_cash_drawer_when_not_flagged_demo(): void
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'RCD');
        $cashier = $this->user('Cashier');
        $this->membership($branch, $cashier, 'cashier');

        $unit = $this->unit($branch, 'PCS');
        $product = $this->product($branch, $unit, null, 'RCD-1', 'Real Product', null, 1000);
        $product->stockLevel()->update(['quantity_on_hand' => '10.0000']);

        $account = PaymentAccount::create([
            'branch_id' => $branch->id,
            'name' => 'Cash Drawer',
            'type' => 'cash',
            'currency_code' => 'USD',
            'is_active' => true,
            'is_demo' => false,
        ]);

        $this->withAuthToken($cashier)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson("/api/branches/{$branch->id}/checkout", [
                'lines' => [
                    ['product_id' => $product->id, 'unit_id' => $unit->id, 'quantity' => '1'],
                ],
                'payments' => [
                    ['method' => 'cash', 'amount_minor' => 1000, 'currency_code' => 'USD', 'payment_account_id' => $account->id],
                ],
            ])
            ->assertCreated();

        $this->assertDatabaseHas('money_movements', [
            'branch_id' => $branch->id,
            'payment_account_id' => $account->id,
            'movement_type' => 'sale_payment',
        ]);
    }
}
