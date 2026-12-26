<?php

namespace Tests\Feature\Catalogue;

use App\Models\Branch;
use App\Models\Platform;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\TestCase;
use ZipArchive;

class ProductImportTest extends TestCase
{
    use InteractsWithBranchAccess;
    use InteractsWithCatalogue;
    use RefreshDatabase;

    private Platform $platform;

    private Branch $branch;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->platform = $this->platform();
        $this->branch = $this->branch($this->platform, 'IMP');
        $this->admin = $this->user('Import Admin');
        $this->membership($this->branch, $this->admin, 'admin');
    }

    public function test_csv_import_creates_products_with_prices_and_stock_levels(): void
    {
        $this->unit($this->branch, 'SET');
        $this->unit($this->branch, 'PCS');

        $csv = implode("\n", [
            'name,sku,category,unit,selling_price,barcode,description,track_stock,is_active,reorder_level',
            'Brake Pad Set,BP-200,Brakes,SET,38.50,8901234567890,Front brake pads,yes,yes,5',
            'Oil Filter,OF-300,Filters,PCS,9.75,,Spin-on filter,yes,no,10',
        ]);

        $response = $this->withAuthToken($this->admin)
            ->post("/api/branches/{$this->branch->id}/products/import", [
                'file' => UploadedFile::fake()->createWithContent('products.csv', $csv),
            ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('data.imported', 2)
            ->assertJsonPath('data.failed', 0);

        $brake = Product::where('sku', 'BP-200')->firstOrFail();
        $this->assertSame(3850, $brake->selling_price_minor);
        $this->assertSame($this->branch->id, $brake->branch_id);
        $this->assertDatabaseHas('categories', ['branch_id' => $this->branch->id, 'name' => 'Brakes']);
        $this->assertDatabaseHas('stock_levels', ['branch_id' => $this->branch->id, 'product_id' => $brake->id]);

        $filter = Product::where('sku', 'OF-300')->firstOrFail();
        $this->assertFalse($filter->is_active);

        $this->assertDatabaseHas('audit_logs', [
            'branch_id' => $this->branch->id,
            'action' => 'products.imported',
        ]);
    }

    public function test_csv_import_reports_bad_rows_and_keeps_good_ones(): void
    {
        $unit = $this->unit($this->branch, 'PCS');
        $this->product($this->branch, $unit, sku: 'EXIST-1');

        $csv = implode("\n", [
            'name,sku,unit,selling_price',
            'Good Product,GOOD-1,PCS,10.00',
            'Bad Unit,BAD-1,NOPE,10.00',
            'Duplicate,EXIST-1,PCS,10.00',
        ]);

        $response = $this->withAuthToken($this->admin)
            ->post("/api/branches/{$this->branch->id}/products/import", [
                'file' => UploadedFile::fake()->createWithContent('products.csv', $csv),
            ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('data.imported', 1)
            ->assertJsonPath('data.failed', 2)
            ->assertJsonPath('data.errors.0.row', 3)
            ->assertJsonPath('data.errors.1.row', 4);

        $this->assertDatabaseHas('products', ['branch_id' => $this->branch->id, 'sku' => 'GOOD-1']);
        $this->assertDatabaseMissing('products', ['branch_id' => $this->branch->id, 'sku' => 'BAD-1']);
    }

    public function test_import_requires_the_mandatory_columns(): void
    {
        $csv = "name,sku\nOnly Two Columns,ONLY-1\n";

        $this->withAuthToken($this->admin)
            ->post("/api/branches/{$this->branch->id}/products/import", [
                'file' => UploadedFile::fake()->createWithContent('products.csv', $csv),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');
    }

    public function test_xlsx_import_reads_shared_strings_and_numbers(): void
    {
        $this->unit($this->branch, 'PCS');

        $path = tempnam(sys_get_temp_dir(), 'xlsx');
        $this->assertNotFalse($path);

        $zip = new ZipArchive;
        $this->assertTrue($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE));

        $strings = ['name', 'sku', 'unit', 'selling_price', 'Air Filter', 'AF-900', 'PCS'];
        $items = '';

        foreach ($strings as $value) {
            $items .= '<si><t>'.htmlspecialchars($value, ENT_XML1).'</t></si>';
        }

        $zip->addFromString('xl/sharedStrings.xml', '<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'.$items.'</sst>');
        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
            .'<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>'
            .'<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" t="s"><v>5</v></c><c r="C2" t="s"><v>6</v></c><c r="D2"><v>18.5</v></c></row>'
            .'</sheetData></worksheet>');
        $zip->close();

        $response = $this->withAuthToken($this->admin)
            ->post("/api/branches/{$this->branch->id}/products/import", [
                'file' => new UploadedFile($path, 'products.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true),
            ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('data.imported', 1)
            ->assertJsonPath('data.failed', 0);

        $this->assertSame(1850, Product::where('sku', 'AF-900')->firstOrFail()->selling_price_minor);
    }
}
