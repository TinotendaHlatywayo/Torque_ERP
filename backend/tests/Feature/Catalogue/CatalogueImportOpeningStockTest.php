<?php

namespace Tests\Feature\Catalogue;

use App\Models\Branch;
use App\Models\StockMovement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\TestCase;

class CatalogueImportOpeningStockTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private string $file;

    protected function setUp(): void
    {
        parent::setUp();

        $platform = $this->platform();
        $branch = $this->branch($platform, 'IMP-01');
        $branch->update(['status' => Branch::STATUS_ACTIVE]);
        $admin = $this->user('Importer Admin');
        $this->membership($branch, $admin, 'admin');

        $unit = $this->unit($branch, 'EA');
        $existing = $this->product($branch, $unit, null, 'IMP-EXISTING', 'Existing Product', null, 1000);
        $existing->stockLevel()->update(['quantity_on_hand' => '10']);

        $this->file = tempnam(sys_get_temp_dir(), 'catalogue-import-');
        file_put_contents($this->file, json_encode([
            'variants' => [
                $this->variant('IMP-EXISTING', 'Existing Product'),
                $this->variant('IMP-NEW', 'New Product'),
            ],
        ], JSON_THROW_ON_ERROR));
    }

    protected function tearDown(): void
    {
        if (is_file($this->file)) {
            unlink($this->file);
        }

        parent::tearDown();
    }

    public function test_import_posts_canonical_opening_movements_and_backfills_existing_stock(): void
    {
        $this->artisan('catalogue:import', [
            '--apply' => true,
            '--backfill-openings' => true,
            '--file' => $this->file,
        ])->assertSuccessful();

        $this->assertSame(2, StockMovement::query()->whereNotNull('opening_marker')->count());

        foreach (['IMP-EXISTING', 'IMP-NEW'] as $sku) {
            $movement = StockMovement::query()
                ->join('products', 'stock_movements.product_id', '=', 'products.id')
                ->where('products.sku', $sku)
                ->whereNotNull('stock_movements.opening_marker')
                ->select('stock_movements.*')
                ->firstOrFail();

            $this->assertSame('10.0000', $movement->quantity);
            $this->assertSame('10.0000', $movement->balance_after);
            $this->assertSame('10.0000', $movement->product->stockLevel->quantity_on_hand);
        }

        $this->artisan('catalogue:import', [
            '--apply' => true,
            '--backfill-openings' => true,
            '--file' => $this->file,
        ])->assertSuccessful();

        $this->assertSame(2, StockMovement::query()->whereNotNull('opening_marker')->count());
    }

    private function variant(string $code, string $family): array
    {
        return [
            'code' => $code,
            'category' => 'Accessories',
            'family' => $family,
            'family_slug' => strtolower(str_replace(' ', '-', $family)),
            'option' => '',
            'description' => $family,
            'card_description' => $family,
            'price_minor' => 1000,
            'image' => null,
            'image_exists' => false,
            'fitments' => [],
        ];
    }
}
