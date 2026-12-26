<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Product;
use App\Models\Unit;
use App\Support\AuditLogger;
use App\Support\Money;
use App\Support\TabularFile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Throwable;

class ProductImportController extends Controller
{
    private const REQUIRED_COLUMNS = ['name', 'sku', 'unit', 'selling_price'];

    public function __construct(private readonly AuditLogger $audit) {}

    public function store(Request $request, Branch $branch): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:5120', 'extensions:csv,txt,xlsx'],
        ]);

        $file = $request->file('file');
        $rows = TabularFile::read($file->getRealPath(), (string) $file->getClientOriginalExtension());

        if (count($rows) < 2) {
            throw ValidationException::withMessages([
                'file' => 'The file needs a header row and at least one product row.',
            ]);
        }

        $header = array_map(
            fn ($column): string => $this->normalizeHeader((string) $column),
            array_shift($rows),
        );

        $missing = array_diff(self::REQUIRED_COLUMNS, $header);

        if ($missing !== []) {
            throw ValidationException::withMessages([
                'file' => 'Missing required column(s): '.implode(', ', $missing).'. Download the template to see the expected structure.',
            ]);
        }

        $units = Unit::where('branch_id', $branch->id)->get();
        $categories = Category::where('branch_id', $branch->id)->get();

        $imported = 0;
        $errors = [];

        foreach ($rows as $offset => $row) {
            $rowNumber = $offset + 2;

            if ($this->isBlankRow($row)) {
                continue;
            }

            $data = [];

            foreach ($header as $index => $column) {
                if ($column === '') {
                    continue;
                }
                $data[$column] = trim((string) ($row[$index] ?? ''));
            }

            try {
                $this->importRow($branch, $data, $units, $categories);
                $imported++;
            } catch (ValidationException $exception) {
                $errors[] = ['row' => $rowNumber, 'message' => $this->flattenErrors($exception)];
            } catch (InvalidArgumentException $exception) {
                $errors[] = ['row' => $rowNumber, 'message' => $exception->getMessage()];
            } catch (Throwable $exception) {
                report($exception);
                $errors[] = ['row' => $rowNumber, 'message' => 'This row could not be imported.'];
            }
        }

        $this->audit->log(
            'products.imported',
            $branch,
            null,
            [
                'file' => $file->getClientOriginalName(),
                'imported' => $imported,
                'failed' => count($errors),
            ],
            $branch->id,
            $request->user(),
        );

        return response()->json([
            'data' => [
                'imported' => $imported,
                'failed' => count($errors),
                'errors' => $errors,
            ],
        ]);
    }

    /**
     * @param  array<string, string>  $data
     * @param  Collection<int, Unit>  $units
     * @param  Collection<int, Category>  $categories
     */
    private function importRow(Branch $branch, array $data, Collection $units, Collection $categories): Product
    {
        $name = trim($data['name'] ?? '');
        $sku = strtoupper(trim($data['sku'] ?? ''));
        $unitCode = trim($data['unit'] ?? '');
        $price = trim($data['selling_price'] ?? '');

        if ($name === '') {
            throw ValidationException::withMessages(['name' => 'Name is required.']);
        }

        if (mb_strlen($name) > 180) {
            throw ValidationException::withMessages(['name' => 'Name is longer than 180 characters.']);
        }

        if ($sku === '') {
            throw ValidationException::withMessages(['sku' => 'SKU is required.']);
        }

        if (! preg_match('/^[A-Z0-9][A-Z0-9._-]*$/', $sku)) {
            throw ValidationException::withMessages(['sku' => "SKU '{$sku}' may only contain letters, numbers, dots, underscores and hyphens."]);
        }

        if (Product::where('branch_id', $branch->id)->where('sku', $sku)->exists()) {
            throw ValidationException::withMessages(['sku' => "SKU '{$sku}' already exists in this branch."]);
        }

        $unit = $units->first(fn (Unit $candidate): bool => strcasecmp((string) $candidate->code, $unitCode) === 0);

        if (! $unit) {
            throw ValidationException::withMessages(['unit' => "Unit '{$unitCode}' was not found in this branch."]);
        }

        if (! $unit->is_active) {
            throw ValidationException::withMessages(['unit' => "Unit '{$unitCode}' is archived."]);
        }

        if ($price === '') {
            throw ValidationException::withMessages(['selling_price' => 'Selling price is required.']);
        }

        $sellingPriceMinor = Money::toMinor($price, $branch->currency_code);

        $barcode = trim($data['barcode'] ?? '');

        if ($barcode !== '' && Product::where('branch_id', $branch->id)->where('barcode', $barcode)->exists()) {
            throw ValidationException::withMessages(['barcode' => "Barcode '{$barcode}' is already used in this branch."]);
        }

        $categoryName = trim($data['category'] ?? '');
        $category = null;

        if ($categoryName !== '') {
            $category = $categories->first(
                fn (Category $candidate): bool => strcasecmp((string) $candidate->name, $categoryName) === 0,
            ) ?? Category::firstOrCreate(
                ['branch_id' => $branch->id, 'slug' => Str::slug($categoryName)],
                ['name' => $categoryName, 'is_active' => true],
            );

            if (! $categories->contains('id', $category->id)) {
                $categories->push($category);
            }
        }

        $description = trim($data['description'] ?? '');
        $reorderLevel = trim($data['reorder_level'] ?? '');
        $trackStock = $this->parseBoolean($data['track_stock'] ?? '', true);
        $isActive = $this->parseBoolean($data['is_active'] ?? '', true);

        return DB::transaction(function () use ($branch, $name, $sku, $barcode, $description, $category, $unit, $sellingPriceMinor, $trackStock, $isActive, $reorderLevel): Product {
            $product = Product::create([
                'branch_id' => $branch->id,
                'category_id' => $category?->id,
                'base_unit_id' => $unit->id,
                'sku' => $sku,
                'name' => $name,
                'description' => $description !== '' ? $description : null,
                'barcode' => $barcode !== '' ? $barcode : null,
                'selling_price_minor' => $sellingPriceMinor,
                'currency_code' => $branch->currency_code,
                'track_stock' => $trackStock,
                'is_active' => $isActive,
            ]);

            $product->stockLevel()->create([
                'branch_id' => $branch->id,
                'quantity_on_hand' => 0,
                'quantity_reserved' => 0,
                'reorder_level' => $reorderLevel !== '' ? $reorderLevel : null,
            ]);

            return $product;
        });
    }

    private function normalizeHeader(string $header): string
    {
        $key = preg_replace('/^\xEF\xBB\xBF/', '', $header) ?? $header;
        $key = strtolower(trim($key));
        $key = preg_replace('/[^a-z0-9]+/', '_', $key) ?? '';
        $key = trim($key, '_');

        return match ($key) {
            'product', 'product_name' => 'name',
            'code', 'product_code' => 'sku',
            'category_name' => 'category',
            'unit_code', 'uom' => 'unit',
            'price' => 'selling_price',
            'active' => 'is_active',
            'track' => 'track_stock',
            'reorder', 'min_stock' => 'reorder_level',
            default => $key,
        };
    }

    private function parseBoolean(string $value, bool $default): bool
    {
        if (trim($value) === '') {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? $default;
    }

    /**
     * @param  list<string>  $row
     */
    private function isBlankRow(array $row): bool
    {
        foreach ($row as $value) {
            if (trim((string) $value) !== '') {
                return false;
            }
        }

        return true;
    }

    private function flattenErrors(ValidationException $exception): string
    {
        $messages = [];

        foreach ($exception->errors() as $fieldMessages) {
            foreach ($fieldMessages as $message) {
                $messages[] = $message;
            }
        }

        return implode(' ', $messages);
    }
}
