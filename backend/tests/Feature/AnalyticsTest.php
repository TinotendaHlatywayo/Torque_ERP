<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Expense;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Unit;
use App\Models\User;
use App\Support\Permissions;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\Feature\Catalogue\InteractsWithCatalogue;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private const AS_OF = '2026-07-31';

    private Branch $branchA;

    private Branch $branchB;

    private Unit $unit;

    private Product $product;

    private User $financeUser;

    private User $restrictedUser;

    private User $platformAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        $platform = $this->platform();
        $this->branchA = $this->branch($platform, 'ANL-A');
        $this->branchB = $this->branch($platform, 'ANL-B');
        $this->unit = $this->unit($this->branchA, 'ANL-PCS');
        $this->product = $this->product($this->branchA, $this->unit, null, 'ANL-PRODUCT', 'Analytics product', null, 1000);

        $this->financeUser = $this->user('Analytics finance');
        $this->restrictedUser = $this->user('Analytics restricted');
        $this->platformAdmin = User::factory()->platformAdmin()->create();

        $this->membership($this->branchA, $this->financeUser, 'accountant', true, [Permissions::BRANCH_FINANCE_VIEW, Permissions::BRANCH_REPORTS_VIEW]);
        $this->membership($this->branchA, $this->restrictedUser, 'restricted', true, []);
    }

    public function test_financial_analytics_returns_daily_series_and_breakdowns(): void
    {
        $this->createSales(10, 12000);

        Expense::create([
            'branch_id' => $this->branchA->id,
            'category' => 'utilities',
            'description' => 'Power',
            'amount_minor' => 2500,
            'currency_code' => 'USD',
            'incurred_date' => CarbonImmutable::parse(self::AS_OF, 'UTC')->subDay()->toDateString(),
            'status' => 'incurred',
        ]);

        $response = $this->withAuthToken($this->financeUser)
            ->getJson($this->branchEndpoint('analytics/financial'))
            ->assertOk();

        $series = $response->json('data.series');

        $this->assertCount(91, $series);
        $this->assertSame(self::AS_OF, $response->json('data.as_of'));
        $this->assertSame(120000, $response->json('data.summary.window_revenue_minor'));
        $this->assertSame(120000, $response->json('data.summary.window_cash_in_minor'));
        $this->assertSame(2500, $response->json('data.summary.window_expenses_minor'));
        $this->assertSame('utilities', $response->json('data.breakdown.expenses_by_category.0.category'));
        $this->assertSame($this->product->id, $response->json('data.breakdown.top_products.0.product_id'));
        $this->assertSame('PASS', $response->json('data.data_quality.status'));
    }

    public function test_revenue_forecast_backtests_models_and_returns_evaluations(): void
    {
        config()->set('analytics.forecast', [
            'history_window_days' => 35,
            'horizon_days' => 14,
            'minimum_observations' => 14,
            'backtest_origins' => 14,
        ]);

        $this->createSales(35, 10000);

        $response = $this->withAuthToken($this->financeUser)
            ->getJson($this->branchEndpoint('analytics/revenue-forecast'))
            ->assertOk();

        $this->assertSame('ok', $response->json('data.status'));
        $this->assertNotNull($response->json('data.selected_model.key'));
        $this->assertGreaterThanOrEqual(3, count($response->json('data.evaluations')));
        $this->assertCount(14, $response->json('data.forecast'));
        $this->assertArrayHasKey('mae', $response->json('data.accuracy'));
        $this->assertArrayHasKey('directional_accuracy', $response->json('data.accuracy'));
        $this->assertSame('rolling_origin_one_step', $response->json('data.backtest.method'));
        $this->assertSame(CarbonImmutable::parse(self::AS_OF, 'UTC')->addDay()->toDateString(), $response->json('data.forecast.0.date'));
        $this->assertSame('PASS', $response->json('data.data_quality.status'));
    }

    public function test_analytics_is_permission_aware_and_branch_scoped(): void
    {
        $this->withAuthToken($this->restrictedUser)
            ->getJson($this->branchEndpoint('analytics/financial'))
            ->assertForbidden();

        $this->withAuthToken($this->financeUser)
            ->getJson("/api/branches/{$this->branchB->id}/analytics/revenue-forecast")
            ->assertForbidden();
    }

    public function test_platform_forecast_groups_results_by_currency_and_flags_missing_history(): void
    {
        config()->set('analytics.forecast', [
            'history_window_days' => 35,
            'horizon_days' => 14,
            'minimum_observations' => 14,
            'backtest_origins' => 14,
        ]);

        $this->createSales(35, 10000);

        $response = $this->withHeader('Authorization', 'Bearer '.$this->platformAdmin->createToken('analytics-test')->plainTextToken)
            ->getJson("/api/platforms/{$this->branchA->platform_id}/analytics/revenue-forecast?as_of=".self::AS_OF)
            ->assertOk();

        $this->assertSame(2, $response->json('data.branch_count'));
        $this->assertCount(2, $response->json('data.branches'));
        $this->assertSame('ok', $response->json('data.branches.0.status'));
        $this->assertCount(1, $response->json('data.currencies'));
        $this->assertSame('USD', $response->json('data.currencies.0.currency_code'));
        $this->assertCount(14, $response->json('data.currencies.0.forecast'));
        $this->assertEquals(100.0, $response->json('data.currencies.0.concentration.0.share_percent'));
        $this->assertContains('branches_without_forecast', array_column($response->json('data.data_quality.warnings'), 'code'));
    }

    private function branchEndpoint(string $path): string
    {
        return "/api/branches/{$this->branchA->id}/{$path}?as_of=".self::AS_OF;
    }

    private function createSales(int $days, int $revenueMinor): void
    {
        $asOf = CarbonImmutable::parse(self::AS_OF, 'UTC');

        for ($day = 0; $day < $days; $day++) {
            $createdAt = $asOf->subDays($day);
            $reference = uniqid('analytics-sale-');
            $sale = Sale::create([
                'branch_id' => $this->branchA->id,
                'sale_number' => $reference,
                'status' => 'posted',
                'payment_status' => 'paid',
                'currency_code' => 'USD',
                'subtotal_minor' => $revenueMinor,
                'total_minor' => $revenueMinor,
                'paid_minor' => $revenueMinor,
                'idempotency_key' => $reference,
                'request_hash' => hash('sha256', $reference),
            ]);

            SaleItem::create([
                'branch_id' => $this->branchA->id,
                'sale_id' => $sale->id,
                'product_id' => $this->product->id,
                'product_name' => $this->product->name,
                'sku' => $this->product->sku,
                'unit_id' => $this->unit->id,
                'unit_code' => $this->unit->code,
                'quantity' => '1',
                'unit_price_minor' => $revenueMinor,
                'total_minor' => $revenueMinor,
                'currency_code' => 'USD',
            ]);

            $sale->forceFill([
                'created_at' => $createdAt->toDateTimeString(),
                'updated_at' => $createdAt->toDateTimeString(),
            ])->save();
        }
    }
}
