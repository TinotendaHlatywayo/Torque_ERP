<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\DemoController;
use App\Models\Branch;
use App\Models\Product;
use App\Models\StockLevel;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoDataSeedingTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeders_create_a_usable_public_storefront_and_admin_login(): void
    {
        $this->withHeaders(['Origin' => 'http://127.0.0.1:5173']);

        config([
            'seeding.admin_email' => 'admin@example.test',
            'seeding.admin_password' => 'secret123',
        ]);

        $this->seed(DatabaseSeeder::class);
        $this->assertSame(0, Branch::count());

        app(DemoController::class)->seed();

        $branch = Branch::where('code', 'TMS-01')->firstOrFail();
        $mutare = Branch::where('code', 'TMS-02')->firstOrFail();

        $this->assertSame('TMS Rusape Main Branch', $branch->name);
        $this->assertSame('TMS Mutare Main Branch', $mutare->name);
        $this->assertSame(count(config('seeding.branches')), Branch::where('code', 'not like', 'DEMO-DST-%')->count());
        $this->assertNotNull(Branch::where('code', 'TMS-03')->first());
        $this->assertSame(36, Product::where('branch_id', $branch->id)->count());
        $this->assertSame(36, StockLevel::where('branch_id', $branch->id)->count());
        $this->assertSame(36, Product::where('branch_id', $mutare->id)->count());
        $this->assertSame(36, StockLevel::where('branch_id', $mutare->id)->count());

        $this->getJson('/api/public/site')->assertOk()
            ->assertJsonPath('catalogue_ready', true)
            ->assertJsonPath('branch.name', 'TMS Rusape Main Branch')
            ->assertJsonCount(4, 'featured');

        $this->getJson('/api/public/products/oil-filter')->assertOk()
            ->assertJsonPath('product.slug', 'oil-filter')
            ->assertJsonPath('product.image_url', '/images/products/oil-filter.webp')
            ->assertJsonPath('can_reserve', true);

        $this->postJson('/login', ['email' => 'admin@example.test', 'password' => 'secret123'])->assertNoContent();
        $me = $this->getJson('/api/user')->assertOk()
            ->assertJsonPath('account_type', 'platform')
            ->assertJsonPath('default_destination', '/platform')
            ->json();

        $this->assertContains('TMS-01', array_column($me['branches'], 'code'));
        $this->assertContains('TMS-02', array_column($me['branches'], 'code'));
        $this->assertCount(count(config('seeding.branches')), $me['branches']);
    }
}
