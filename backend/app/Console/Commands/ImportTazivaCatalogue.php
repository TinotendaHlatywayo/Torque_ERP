<?php

namespace App\Console\Commands;

use App\Models\Branch;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductFitment;
use App\Models\ProductOemRef;
use App\Models\StockLevel;
use App\Models\StockMovement;
use App\Models\Unit;
use App\Models\User;
use App\Support\StockLedger;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ImportTazivaCatalogue extends Command
{
    protected $signature = 'catalogue:import
        {--apply : Write the catalogue to the database}
        {--hide-others : Hide products that are not in the catalogue from the shop}
        {--backfill-openings : Post canonical opening movements for stocked products that have none}
        {--file= : Path to the extracted JSON (defaults to the seed data file)}';

    protected $description = 'Import the Taziva catalogue JSON into the storefront branch. Re-running updates products by Code.';

    public function handle(): int
    {
        $path = $this->option('file') ?: database_path('seeders/data/taziva_catalogue.json');

        if (! is_file($path)) {
            $this->error("Catalogue file not found: {$path}");

            return self::FAILURE;
        }

        $payload = json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
        $variants = $payload['variants'] ?? [];

        if ($variants === []) {
            $this->error('The catalogue file has no variants.');

            return self::FAILURE;
        }

        $branch = Branch::query()
            ->where('slug', config('catalog.public_branch_slug'))
            ->where('status', Branch::STATUS_ACTIVE)
            ->first()
            ?? Branch::query()->where('status', Branch::STATUS_ACTIVE)->orderBy('id')->first();

        if (! $branch) {
            $this->error('No active branch found.');

            return self::FAILURE;
        }

        $codes = array_values(array_unique(array_column($variants, 'code')));
        $existing = Product::query()->where('branch_id', $branch->id)->whereIn('sku', $codes)->get()->keyBy('sku');
        $existingPublic = Product::query()->where('branch_id', $branch->id)->where('is_public', true)->get();
        $existingByFamily = $existingPublic->groupBy(fn (Product $product): string => mb_strtolower($product->family_name ?? $product->name));
        $excelFamilies = collect($variants)->groupBy('family_slug');
        $matched = $excelFamilies->filter(fn ($rows, $slug): bool => $existingByFamily->has(mb_strtolower((string) $rows->first()['family'])));
        $unmatchedExisting = $existingPublic->reject(fn (Product $product): bool => $excelFamilies->contains(
            fn ($rows): bool => mb_strtolower((string) $rows->first()['family']) === mb_strtolower($product->family_name ?? $product->name),
        ));

        $this->info("Branch: {$branch->name} ({$branch->code})");
        $this->table(['Item', 'Count'], [
            ['Catalogue families', $excelFamilies->count()],
            ['Catalogue options', count($variants)],
            ['Priced options', collect($variants)->whereNotNull('price_minor')->count()],
            ['Options to quote', collect($variants)->whereNull('price_minor')->count()],
            ['Existing products with a Code', $existing->count()],
            ['Existing public products', $existingPublic->count()],
            ['Families matched by name', $matched->count()],
            ['Existing products without a match', $unmatchedExisting->count()],
        ]);

        $this->line('Sample mapping (catalogue family -> existing products):');
        $this->table(
            ['Catalogue family', 'Options', 'From price', 'Existing product(s)'],
            $excelFamilies->take(15)->map(function ($rows, $slug) use ($existingByFamily): array {
                $name = (string) $rows->first()['family'];
                $prices = $rows->pluck('price_minor')->filter()->values();
                $existingNames = $existingByFamily->get(mb_strtolower($name), collect())->pluck('name')->take(3)->implode(', ');

                return [
                    $name,
                    $rows->count(),
                    $prices->isEmpty() ? 'Request quote' : number_format($prices->min() / 100, 2),
                    $existingNames ?: '-',
                ];
            })->values()->all(),
        );

        if (! $this->option('apply')) {
            $this->warn('Dry run only. Re-run with --apply to import.');

            return self::SUCCESS;
        }

        $actor = User::query()
            ->whereHas('branchMemberships', static fn ($query) => $query->where('branch_id', $branch->id)->where('role', 'admin'))
            ->orderBy('id')
            ->first()
            ?? User::query()->orderBy('id')->first();
        $backfillOpenings = (bool) $this->option('backfill-openings');
        $openingsPosted = 0;

        DB::transaction(function () use ($branch, $variants, $actor, $backfillOpenings, &$openingsPosted): void {
            $unit = Unit::firstOrCreate(
                ['branch_id' => $branch->id, 'code' => 'EA'],
                ['name' => 'Each', 'symbol' => 'ea', 'is_active' => true],
            );

            $categories = [];
            foreach (collect($variants)->pluck('category')->filter()->unique() as $name) {
                $categories[$name] = Category::firstOrCreate(
                    ['branch_id' => $branch->id, 'slug' => Str::slug($name)],
                    ['name' => $name, 'is_active' => true],
                )->id;
            }

            $takenSlugs = Product::query()->where('branch_id', $branch->id)->pluck('public_slug', 'sku')->all();
            $seen = [];

            foreach ($variants as $variant) {
                $option = trim((string) ($variant['option'] ?? ''));
                $family = trim((string) ($variant['family'] ?? ''));
                $name = $option !== '' ? "{$family} - {$option}" : $family;
                $slug = (string) ($variant['public_slug'] ?? Str::slug($name));

                if ((isset($takenSlugs[$slug]) && $takenSlugs[$slug] !== $variant['code']) || isset($seen[$slug])) {
                    $slug .= '-'.mb_strtolower($variant['code']);
                }
                $seen[$slug] = true;

                $product = Product::updateOrCreate(
                    ['branch_id' => $branch->id, 'sku' => $variant['code']],
                    [
                        'category_id' => $categories[$variant['category']] ?? null,
                        'base_unit_id' => $unit->id,
                        'name' => $name,
                        'family_name' => $family,
                        'family_slug' => $variant['family_slug'],
                        'description' => $variant['description'] ?: $variant['card_description'],
                        'selling_price_minor' => $variant['price_minor'],
                        'currency_code' => $branch->currency_code,
                        'track_stock' => true,
                        'is_active' => true,
                        'is_public' => true,
                        'is_listed' => true,
                        'public_slug' => $slug,
                        'public_description' => $variant['description'] ?: ($variant['card_description'] ?: $family),
                        'public_image_url' => $variant['image_exists'] ? $variant['image'] : null,
                        'public_image_alt' => $family,
                    ],
                );

                $level = StockLevel::firstOrCreate(
                    ['branch_id' => $branch->id, 'product_id' => $product->id],
                    ['quantity_on_hand' => '0', 'quantity_reserved' => '0', 'reorder_level' => '0'],
                );

                $hasOpening = StockMovement::query()
                    ->where('branch_id', $branch->id)
                    ->where('product_id', $product->id)
                    ->whereNotNull('opening_marker')
                    ->exists();

                $openingQuantity = $level->wasRecentlyCreated ? '10' : (string) $level->quantity_on_hand;

                if ($actor && bccomp($openingQuantity, '0', 4) > 0 && ! $hasOpening && ($level->wasRecentlyCreated || $backfillOpenings)) {
                    if (! $level->wasRecentlyCreated) {
                        $level->update(['quantity_on_hand' => '0']);
                    }

                    app(StockLedger::class)->postOpening(
                        $branch,
                        $product,
                        $openingQuantity,
                        $unit->id,
                        'Catalogue opening stock',
                        $actor,
                        'catalogue-opening:'.$branch->id.':'.$product->id,
                    );
                    $openingsPosted++;
                } elseif (! $actor && $level->wasRecentlyCreated) {
                    $level->update(['quantity_on_hand' => '10']);
                }

                foreach ($variant['fitments'] ?? [] as $fitment) {
                    ProductFitment::firstOrCreate(
                        [
                            'branch_id' => $branch->id,
                            'product_id' => $product->id,
                            'make' => $fitment['make'],
                            'model' => $fitment['model'],
                            'year_from' => $fitment['year_from'] !== null ? (string) $fitment['year_from'] : null,
                            'year_to' => $fitment['year_to'] !== null ? (string) $fitment['year_to'] : null,
                            'engine' => null,
                            'source_ref' => 'catalogue:'.$variant['code'].':'.$fitment['make'],
                        ],
                        ['source' => 'catalogue-import', 'verified' => 'declared'],
                    );
                }

                ProductOemRef::firstOrCreate(
                    [
                        'branch_id' => $branch->id,
                        'product_id' => $product->id,
                        'oem_number' => $variant['code'],
                        'source_ref' => 'catalogue:oem:'.$variant['code'],
                    ],
                    ['brand' => $family, 'source' => 'catalogue-import', 'verified' => 'declared'],
                );
            }

            if ($this->option('hide-others')) {
                Product::query()
                    ->where('branch_id', $branch->id)
                    ->whereNotIn('sku', collect($variants)->pluck('code')->all())
                    ->update(['is_listed' => false]);
            }
        });

        $families = Product::query()->where('branch_id', $branch->id)->where('is_listed', true)->distinct('family_slug')->count('family_slug');
        $options = Product::query()->where('branch_id', $branch->id)->where('is_listed', true)->count();
        $this->info("Imported {$families} families and {$options} options.");
        $this->info("Posted {$openingsPosted} canonical opening stock movements.");

        return self::SUCCESS;
    }
}
