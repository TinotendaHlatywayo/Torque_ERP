<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\AssetMaintenance;
use App\Models\AttendanceRecord;
use App\Models\Branch;
use App\Models\BranchUser;
use App\Models\Category;
use App\Models\CmsPage;
use App\Models\CmsPageVersion;
use App\Models\Customer;
use App\Models\DisciplinaryRecord;
use App\Models\Employee;
use App\Models\EmployeePayComponent;
use App\Models\EmployeeSalaryAssignment;
use App\Models\Expense;
use App\Models\HrAttachment;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\PaymentAccount;
use App\Models\PayrollPayment;
use App\Models\PayrollPeriod;
use App\Models\PayrollRun;
use App\Models\PayrollStatutoryRule;
use App\Models\Platform;
use App\Models\Product;
use App\Models\ProductFitment;
use App\Models\ProductOemRef;
use App\Models\ProductUnit;
use App\Models\Reservation;
use App\Models\SalaryGrade;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SaleReturn;
use App\Models\ServiceJob;
use App\Models\Setting;
use App\Models\StockLevel;
use App\Models\StockMovement;
use App\Models\Stocktake;
use App\Models\StockTransfer;
use App\Models\SupplierBill;
use App\Models\SupplierBillPayment;
use App\Models\SyncOperation;
use App\Models\Task;
use App\Models\Unit;
use App\Models\User;
use App\Models\WorkshopService;
use App\Support\AssetService;
use App\Support\AuditLogger;
use App\Support\CheckoutService;
use App\Support\JobService;
use App\Support\LoyaltyConfigService;
use App\Support\LoyaltyQualificationService;
use App\Support\MoneyMovementService;
use App\Support\PayrollEngine;
use App\Support\PayrollPaymentService;
use App\Support\Permissions;
use App\Support\ReservationService;
use App\Support\Roles;
use App\Support\SaleReturnService;
use App\Support\SettingService;
use App\Support\StockLedger;
use App\Support\StocktakeService;
use App\Support\StockTransferService;
use App\Support\TaskService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoController extends Controller
{
    private const CMS_SLUG = 'demo-store-guide';

    private const JOB_MARKER = 'Demo: brake inspection and filter replacement';

    private const STOCKTAKE_REASON = 'Demo cycle count';

    public function seed(): JsonResponse
    {
        $platform = Platform::first();
        if (! $platform) {
            $platform = Platform::create([
                'slug' => 'taziva-platform',
                'name' => 'Taziva Motor Spares Platform',
                'currency_code' => 'USD',
            ]);
        }

        $createdBranchIds = [];
        $branches = Branch::where('code', 'not like', 'DEMO-DST-%')->get()->values()->all();

        if ($branches === []) {
            $definitions = config('seeding.branches', []);
            foreach ($definitions as $definition) {
                $branch = Branch::create([
                    'platform_id' => $platform->id,
                    'name' => $definition['name'],
                    'code' => $definition['code'],
                    'slug' => $definition['slug'],
                    'timezone' => 'Africa/Harare',
                    'currency_code' => 'USD',
                    'status' => Branch::STATUS_ACTIVE,
                    'approved_at' => now(),
                ]);
                $branches[] = $branch;
                $createdBranchIds[] = $branch->id;
            }
        }

        if ($branches === []) {
            throw new \RuntimeException('No branches are available for demo seeding.');
        }

        $actor = $this->resolveActor($branches[0], false);
        $branchCount = count($branches);

        DB::transaction(function () use ($branches, $actor, $platform, $createdBranchIds): void {
            foreach ($branches as $branch) {
                $this->seedBranch($branch, $actor);
                $this->ensureBranchAdministrator($branch);

                $branch->forceFill(['demo_seeded_at' => now()])->save();
            }

            if ($createdBranchIds !== []) {
                $this->storeDemoCreatedBranchIds($platform, $createdBranchIds);
            }
        });

        if (! app()->environment('testing') && is_file(database_path('seeders/data/taziva_catalogue.json'))) {
            Artisan::call('catalogue:import', ['--apply' => true, '--hide-others' => true]);
        }

        PublicSiteController::flushCache();

        return response()->json([
            'success' => true,
            'branches_seeded' => $branchCount,
            'message' => 'System demo data seeded across '.$branchCount.' branch'.($branchCount === 1 ? '' : 'es').', including catalogue and product images. Each demo branch has its own data and admin account.',
        ]);
    }

    private function ensureBranchAdministrator(Branch $branch): void
    {
        $credentials = config('seeding.branch_admins.'.$branch->slug);

        if (! is_array($credentials)) {
            return;
        }

        $target = User::firstOrCreate(
            ['email' => $credentials['email']],
            [
                'name' => 'Branch Administrator - '.$branch->name,
                'password' => Hash::make($credentials['password']),
                'is_active' => true,
                'is_platform_admin' => false,
            ]
        );
        $target->forceFill([
            'password' => Hash::make($credentials['password']),
            'is_active' => true,
        ])->save();
        $this->ensureMembership($branch, $target, Roles::ADMIN);
    }

    /**
     * @return array<int, string>
     */
    private function demoCreatedBranchIds(?Platform $platform): array
    {
        if (! $platform) {
            return [];
        }

        $setting = Setting::where('scope_type', 'platform')
            ->where('scope_id', (string) $platform->id)
            ->where('key', 'demo_created_branch_ids')
            ->first();

        if (! $setting) {
            return [];
        }

        $value = $setting->value;

        return is_array($value) ? array_values(array_map('strval', $value['value'] ?? [])) : [];
    }

    /**
     * @param  array<int, string>  $ids
     */
    private function storeDemoCreatedBranchIds(Platform $platform, array $ids): void
    {
        Setting::updateOrCreate(
            [
                'scope_type' => 'platform',
                'scope_id' => (string) $platform->id,
                'key' => 'demo_created_branch_ids',
            ],
            ['value' => ['value' => $ids]],
        );
    }

    private function clearDemoCreatedBranchIds(?Platform $platform): void
    {
        if (! $platform) {
            return;
        }

        DB::table('settings')
            ->where('scope_type', 'platform')
            ->where('scope_id', (string) $platform->id)
            ->where('key', 'demo_created_branch_ids')
            ->delete();
    }

    private function seedBranch(Branch $branch, User $actor, ?Branch $destinationOverride = null): void
    {
        $this->ensureMembership($branch, $actor, Roles::ADMIN);

        $destination = $destinationOverride ?? $this->ensureDestinationBranch($branch, $actor);
        $users = $this->seedUsers($branch);
        $products = $this->seedCatalogue($branch, $actor, $destination);
        $accounts = $this->seedFinance($branch, $actor);
        [$customers, $sales] = $this->seedSales($branch, $actor, $products, $accounts, $users);
        $this->seedReservations($branch, $actor, $products['OF-210']);
        $this->seedWorkshop($branch, $actor, $customers['RUSAPE-FLEET'], $products['OF-210'], $sales[0]);
        $this->seedStockOperations($branch, $actor, $destination, $products);
        $this->seedOverdueAndExpiring($branch, $actor, $products, $customers, $users);
        $this->seedHrAndPayroll($branch, $actor, $users['manager']);
        $this->seedLoyaltyAndContent($branch, $actor, $customers['MAYA']);
        $this->seedTasks($branch, $actor, $users['manager']);
        $this->seedCustomerRequests($branch, $actor, $customers, $products);
        $this->seedMonthlyTarget($branch, $actor);
        $this->seedSyncOperations($branch, $actor);
    }

    public function seedBranchEndpoint(Branch $branch): JsonResponse
    {
        DB::transaction(function () use ($branch): void {
            $actor = $this->resolveActor($branch, true);
            $this->seedBranch($branch, $actor);
            $branch->forceFill(['demo_seeded_at' => now()])->save();
        });

        if (! app()->environment('testing') && is_file(database_path('seeders/data/taziva_catalogue.json'))) {
            Artisan::call('catalogue:import', ['--apply' => true, '--hide-others' => true]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Demo data seeded successfully for '.$branch->name.'.',
        ]);
    }

    public function wipe(): JsonResponse
    {
        $platform = Platform::first();
        $allBranches = Branch::withTrashed()->where('code', 'not like', 'DEMO-DST-%')->get();
        $createdIds = $this->demoCreatedBranchIds($platform);
        $branchesToDelete = $createdIds !== []
            ? $allBranches->whereIn('id', $createdIds)->values()->all()
            : [];
        $branchesToWipe = $allBranches->values()->all();

        DB::transaction(function () use ($branchesToWipe, $branchesToDelete, $platform): void {
            foreach ($branchesToWipe as $branch) {
                $wasDemoSeeded = $branch->demo_seeded_at !== null;
                $this->wipeBranch($branch);
                $branch->forceFill(['demo_seeded_at' => null])->save();

                // If this branch was only demo-seeded and has no remaining real data, remove the empty branch.
                if ($wasDemoSeeded && ! in_array($branch->id, array_map(fn ($b) => $b->id, $branchesToDelete), true)) {
                    $this->purgeDemoCreatedBranch($branch);
                }
            }

            foreach ($branchesToDelete as $branch) {
                // demo-created branches: remove all their rows, then delete the branch record
                $this->purgeDemoCreatedBranch($branch);
            }

            $this->clearDemoCreatedBranchIds($platform);
        });

        PublicSiteController::flushCache();

        $deleted = count($branchesToDelete);
        return response()->json([
            'success' => true,
            'branches_wiped' => count($branchesToWipe),
            'branches_deleted' => $deleted,
            'message' => $deleted > 0
                ? 'System demo data wiped. Demo-created branches were removed; manually created branches were kept.'
                : 'System demo data wiped across all branches. Branches were kept.',
        ]);
    }

    public function wipeBranchEndpoint(Branch $branch): JsonResponse
    {
        DB::transaction(function () use ($branch): void {
            $this->wipeBranch($branch);
            $branch->forceFill(['demo_seeded_at' => null])->save();
        });

        return response()->json([
            'success' => true,
            'message' => 'Demo data wiped successfully.',
        ]);
    }

    private function resolveBranch(): Branch
    {
        $routeBranch = request()->route('branch');

        if ($routeBranch instanceof Branch) {
            return $routeBranch;
        }

        if (is_string($routeBranch) || is_int($routeBranch)) {
            return Branch::findOrFail($routeBranch);
        }

        return Branch::where('code', 'TMS-01')->firstOrFail();
    }

    private function resolveActor(Branch $branch, bool $ensureMembership): User
    {
        $actor = User::where('email', config('seeding.admin_email'))
            ->where('is_active', true)
            ->first();

        if (! $actor instanceof User) {
            $actor = User::where('is_platform_admin', true)
                ->where('is_active', true)
                ->first();
        }

        if (! $actor instanceof User) {
            throw new \RuntimeException('An active admin user is required to seed demo data.');
        }

        if ($ensureMembership) {
            $this->ensureMembership($branch, $actor, Roles::ADMIN);
        }

        return $actor;
    }

    private function ensureDestinationBranch(Branch $branch, User $actor): Branch
    {
        $code = 'DEMO-DST-'.$branch->code;
        $slug = 'demo-dst-'.$branch->slug;
        $name = str_ends_with($branch->name, ' Demo Destination')
            ? $branch->name
            : $branch->name.' Demo Destination';

        $destination = Branch::withTrashed()->firstOrCreate(
            ['code' => $code],
            [
                'platform_id' => $branch->platform_id,
                'name' => $name,
                'slug' => $slug,
                'status' => Branch::STATUS_ACTIVE,
                'timezone' => $branch->timezone,
                'currency_code' => $branch->currency_code,
                'approved_at' => now(),
                'approved_by' => $actor->id,
            ],
        );

        if ($destination->trashed()) {
            $destination->restore();
        }

        $destination->update([
            'platform_id' => $branch->platform_id,
            'name' => $name,
            'slug' => $slug,
            'status' => Branch::STATUS_ACTIVE,
            'timezone' => $branch->timezone,
            'currency_code' => $branch->currency_code,
            'approved_at' => now(),
            'approved_by' => $actor->id,
        ]);

        $this->ensureMembership($destination, $actor, Roles::ADMIN);

        return $destination->refresh();
    }

    /**
     * @return array<string, User>
     */
    private function seedUsers(Branch $branch): array
    {
        $definitions = [
            'manager' => ['Manager', 'manager'],
            'cashier' => ['Cashier', 'cashier'],
            'storekeeper' => ['Storekeeper', 'storekeeper'],
            'accountant' => ['Accountant', 'accountant'],
        ];

        $users = [];

        foreach ($definitions as $key => [$label, $role]) {
            $email = $this->demoEmails($branch)[$key];

            $user = User::firstOrCreate(
                ['email' => $email],
                [
                    'name' => 'Demo '.$label,
                    'password' => Hash::make('password'),
                    'is_active' => true,
                ],
            );

            $user->update(['is_active' => true]);
            $this->ensureMembership($branch, $user, $role);
            $users[$key] = $user;
        }

        return $users;
    }

    /**
     * @return array<string, Product>
     */
    private function seedCatalogue(Branch $branch, User $actor, Branch $destination): array
    {
        $piece = Unit::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'PCS'],
            ['name' => 'Piece', 'symbol' => 'pc', 'is_active' => true],
        );
        $set = Unit::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'SET'],
            ['name' => 'Set', 'symbol' => 'set', 'is_active' => true],
        );
        $box = Unit::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'BOX'],
            ['name' => 'Box', 'symbol' => 'box', 'is_active' => true],
        );

        foreach ([
            'Engine Parts' => 'Filters, belts and engine components',
            'Brakes' => 'Brake pads, discs and shoes',
            'Suspension' => 'Shocks, joints and steering links',
            'Filters' => 'Oil, air and fuel filters',
            'Electrical' => 'Plugs, lamps and sensors',
            'Transmission' => 'Clutch and drivetrain',
            'Batteries' => 'Starting power batteries',
            'Lubricants' => 'Oils and fluids',
        ] as $name => $description) {
            Category::firstOrCreate(
                ['branch_id' => $branch->id, 'name' => $name],
                ['slug' => Str::slug($name), 'description' => $description, 'is_active' => true],
            );
        }

        $categoryId = static fn (string $name): ?string => Category::where('branch_id', $branch->id)
            ->where('name', $name)
            ->value('id');

        $definitions = [
            [
                'sku' => 'BP-104',
                'name' => 'Brake Pad Set',
                'slug' => 'brake-pad-set',
                'description' => 'Quiet, dependable brake pads for daily commutes and fleet vehicles.',
                'image' => '/images/products/brake-pad-set.webp',
                'image_alt' => 'Photo of a brake pad set',
                'category' => 'Brakes',
                'unit' => $set,
                'price' => 3850,
                'stock' => '12',
            ],
            [
                'sku' => 'OF-210',
                'name' => 'Oil Filter',
                'slug' => 'oil-filter',
                'description' => 'High-filtration oil filter that protects engines between service intervals.',
                'image' => '/images/products/oil-filter.webp',
                'image_alt' => 'Photo of an oil filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 975,
                'stock' => '24',
            ],
            [
                'sku' => 'SP-4',
                'name' => 'Spark Plugs (4 Pack)',
                'slug' => 'spark-plugs-4-pack',
                'description' => 'Four reliable spark plugs for smooth starting and efficient combustion.',
                'image' => '/images/products/spark-plugs-4-pack.webp',
                'image_alt' => 'Photo of four spark plugs',
                'category' => 'Electrical',
                'unit' => $set,
                'price' => 1850,
                'stock' => '18',
            ],
            [
                'sku' => 'AF-115',
                'name' => 'Air Filter',
                'slug' => 'air-filter',
                'description' => 'Clean airflow filter that helps maintain engine performance and economy.',
                'image' => '/images/products/air-filter.webp',
                'image_alt' => 'Photo of an air filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1450,
                'stock' => '20',
            ],
            [
                'sku' => 'SA-490',
                'name' => 'Shock Absorber',
                'slug' => 'shock-absorber',
                'description' => 'Durable front shock absorber for stable handling on rough roads.',
                'image' => '/images/products/shock-absorber.webp',
                'image_alt' => 'Photo of a shock absorber',
                'category' => 'Suspension',
                'unit' => $piece,
                'price' => 6500,
                'stock' => '8',
            ],
            [
                'sku' => 'BP-204',
                'name' => 'Rear Brake Pad Set',
                'slug' => 'rear-brake-pad-set',
                'description' => 'Rear axle brake pads with consistent stopping power for passenger cars.',
                'image' => '/images/products/brake-pad-set.webp',
                'image_alt' => 'Photo of a brake pad set',
                'category' => 'Brakes',
                'unit' => $set,
                'price' => 3450,
                'stock' => '10',
            ],
            [
                'sku' => 'AF-220',
                'name' => 'Heavy Duty Air Filter',
                'slug' => 'heavy-duty-air-filter',
                'description' => 'High-capacity air filter for dusty roads and commercial vehicles.',
                'image' => '/images/products/air-filter.webp',
                'image_alt' => 'Photo of an air filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1650,
                'stock' => '14',
            ],
            [
                'sku' => 'OF-330',
                'name' => 'Diesel Oil Filter',
                'slug' => 'diesel-oil-filter',
                'description' => 'Oil filter built for diesel engines and long service intervals.',
                'image' => '/images/products/oil-filter.webp',
                'image_alt' => 'Photo of an oil filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1120,
                'stock' => '16',
            ],
            [
                'sku' => 'SP-1',
                'name' => 'Iridium Spark Plug',
                'slug' => 'iridium-spark-plug',
                'description' => 'Single iridium spark plug for a stronger spark and smoother idle.',
                'image' => '/images/products/spark-plugs-4-pack.webp',
                'image_alt' => 'Photo of spark plugs',
                'category' => 'Electrical',
                'unit' => $piece,
                'price' => 850,
                'stock' => '30',
            ],
            [
                'sku' => 'SA-495',
                'name' => 'Rear Shock Absorber',
                'slug' => 'rear-shock-absorber',
                'description' => 'Rear shock absorber that steadies the ride over rough roads.',
                'image' => '/images/products/shock-absorber.webp',
                'image_alt' => 'Photo of a shock absorber',
                'category' => 'Suspension',
                'unit' => $piece,
                'price' => 5900,
                'stock' => '7',
            ],
            [
                'sku' => 'BP-310',
                'name' => 'Ceramic Brake Pad Set',
                'slug' => 'ceramic-brake-pad-set',
                'description' => 'Low-dust ceramic pads for quieter braking and longer life.',
                'image' => '/images/products/brake-pad-set.webp',
                'image_alt' => 'Photo of a brake pad set',
                'category' => 'Brakes',
                'unit' => $set,
                'price' => 4200,
                'stock' => '9',
            ],
            [
                'sku' => 'AF-300',
                'name' => 'Performance Air Filter',
                'slug' => 'performance-air-filter',
                'description' => 'Washable high-flow air filter for improved breathing and economy.',
                'image' => '/images/products/air-filter.webp',
                'image_alt' => 'Photo of an air filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 2100,
                'stock' => '11',
            ],
            [
                'sku' => 'BP-105',
                'name' => 'Front Brake Pad Set',
                'slug' => 'front-brake-pad-set',
                'description' => 'Front axle brake pads with steady pedal feel for everyday driving.',
                'image' => '/images/products/brake-pad-set.webp',
                'image_alt' => 'Photo of a brake pad set',
                'category' => 'Brakes',
                'unit' => $set,
                'price' => 3650,
                'stock' => '15',
            ],
            [
                'sku' => 'AF-140',
                'name' => 'Panel Air Filter',
                'slug' => 'panel-air-filter',
                'description' => 'Flat panel air filter that keeps intake air clean on petrol engines.',
                'image' => '/images/products/air-filter.webp',
                'image_alt' => 'Photo of an air filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1550,
                'stock' => '22',
            ],
            [
                'sku' => 'OF-215',
                'name' => 'Heavy Duty Oil Filter',
                'slug' => 'heavy-duty-oil-filter',
                'description' => 'Reinforced oil filter for high-mileage engines and fleet service.',
                'image' => '/images/products/oil-filter.webp',
                'image_alt' => 'Photo of an oil filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1250,
                'stock' => '18',
            ],
            [
                'sku' => 'SP-2',
                'name' => 'Platinum Spark Plug',
                'slug' => 'platinum-spark-plug',
                'description' => 'Single platinum plug for reliable ignition and a longer service life.',
                'image' => '/images/products/spark-plugs-4-pack.webp',
                'image_alt' => 'Photo of spark plugs',
                'category' => 'Electrical',
                'unit' => $piece,
                'price' => 950,
                'stock' => '26',
            ],
            [
                'sku' => 'SA-491',
                'name' => 'Front Shock Absorber',
                'slug' => 'front-shock-absorber',
                'description' => 'Front shock absorber tuned for load carrying and rough roads.',
                'image' => '/images/products/shock-absorber.webp',
                'image_alt' => 'Photo of a shock absorber',
                'category' => 'Suspension',
                'unit' => $piece,
                'price' => 6800,
                'stock' => '8',
            ],
            [
                'sku' => 'BP-410',
                'name' => 'Premium Brake Pad Set',
                'slug' => 'premium-brake-pad-set',
                'description' => 'Premium compound pads for heavy vehicles and demanding routes.',
                'image' => '/images/products/brake-pad-set.webp',
                'image_alt' => 'Photo of a brake pad set',
                'category' => 'Brakes',
                'unit' => $set,
                'price' => 5100,
                'stock' => '6',
            ],
            [
                'sku' => 'AF-150',
                'name' => 'Sport Air Filter',
                'slug' => 'sport-air-filter',
                'description' => 'High-flow air filter for improved breathing and throttle response.',
                'image' => '/images/products/air-filter.webp',
                'image_alt' => 'Photo of an air filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1900,
                'stock' => '13',
            ],
            [
                'sku' => 'OF-340',
                'name' => 'Diesel Turbo Oil Filter',
                'slug' => 'diesel-turbo-oil-filter',
                'description' => 'Oil filter built for turbo diesel engines and dusty conditions.',
                'image' => '/images/products/oil-filter.webp',
                'image_alt' => 'Photo of an oil filter',
                'category' => 'Filters',
                'unit' => $piece,
                'price' => 1380,
                'stock' => '17',
            ],
        ];

        $extraParts = [
            ['BP-501', 'Front Brake Pad Set - Heavy Duty', 'front-brake-pad-set-heavy-duty', 'Brakes', 'set', 4500, '18', 'brake-pad-set.jpg', 'Long-life front pads for heavy loads and fleet use.'],
            ['BP-502', 'Rear Brake Pad Set - Ceramic', 'rear-brake-pad-set-ceramic', 'Brakes', 'set', 4100, '16', 'brake-pad-set.jpg', 'Low-dust ceramic rear pads for quiet braking.'],
            ['AF-201', 'Air Filter - Compact', 'air-filter-compact', 'Filters', 'piece', 1300, '25', 'air-filter.jpg', 'Compact panel filter for small petrol engines.'],
            ['AF-202', 'Air Filter - Diesel', 'air-filter-diesel', 'Filters', 'piece', 1750, '21', 'air-filter.jpg', 'High-capacity filter for diesel intake systems.'],
            ['OF-401', 'Oil Filter - Petrol', 'oil-filter-petrol', 'Filters', 'piece', 1050, '28', 'oil-filter.jpg', 'Oil filter for everyday petrol engines.'],
            ['OF-402', 'Oil Filter - Compact', 'oil-filter-compact', 'Filters', 'piece', 980, '30', 'oil-filter.jpg', 'Short-body oil filter for compact engine bays.'],
            ['SP-3', 'Spark Plug - Iridium Set', 'spark-plug-iridium-set', 'Electrical', 'set', 2400, '14', 'spark-plugs-4-pack.jpg', 'Four iridium plugs for a stronger, smoother spark.'],
            ['SP-5', 'Spark Plug - Standard', 'spark-plug-standard', 'Electrical', 'piece', 600, '40', 'spark-plugs-4-pack.jpg', 'Standard copper plug for routine servicing.'],
            ['SA-501', 'Shock Absorber - Rear Heavy Duty', 'shock-absorber-rear-heavy-duty', 'Suspension', 'piece', 7200, '9', 'shock-absorber.jpg', 'Rear shock for loaded vehicles and rough roads.'],
            ['SA-502', 'Shock Absorber - Front Comfort', 'shock-absorber-front-comfort', 'Suspension', 'piece', 6100, '11', 'shock-absorber.jpg', 'Front shock tuned for a comfortable ride.'],
            ['BR-601', 'Brake Disc - Front Pair', 'brake-disc-front-pair', 'Brakes', 'set', 8900, '7', 'brake-pad-set.jpg', 'Front brake discs matched as a pair.'],
            ['BR-602', 'Brake Disc - Rear Pair', 'brake-disc-rear-pair', 'Brakes', 'set', 7600, '8', 'brake-pad-set.jpg', 'Rear brake discs matched as a pair.'],
            ['CL-701', 'Clutch Kit', 'clutch-kit', 'Transmission', 'set', 12500, '5', 'shock-absorber.jpg', 'Clutch disc, pressure plate and release bearing kit.'],
            ['BT-801', 'Battery 12V 60Ah', 'battery-12v-60ah', 'Batteries', 'piece', 9800, '6', 'oil-filter.jpg', 'Maintenance-free starting battery for cars and light trucks.'],
            ['LB-901', 'Engine Oil 5W-30 5L', 'engine-oil-5w-30-5l', 'Lubricants', 'piece', 4200, '20', 'oil-filter.jpg', 'Five-litre pack of 5W-30 engine oil.'],
            ['LB-902', 'Brake Fluid DOT 4', 'brake-fluid-dot-4', 'Lubricants', 'piece', 950, '24', 'oil-filter.jpg', 'DOT 4 brake fluid for hydraulic brake systems.'],
        ];

        foreach ($extraParts as [$sku, $name, $slug, $category, $unitKind, $price, $stock, $image, $description]) {
            $definitions[] = [
                'sku' => $sku,
                'name' => $name,
                'slug' => $slug,
                'description' => $description,
                'image' => '/images/products/'.$image,
                'image_alt' => 'Photo of '.mb_strtolower($name),
                'category' => $category,
                'unit' => $unitKind === 'set' ? $set : $piece,
                'price' => $price,
                'stock' => $stock,
            ];
        }

        foreach ($definitions as $definition) {
            $family = match (true) {
                str_starts_with($definition['sku'], 'AF-') => 'Air Filter',
                str_starts_with($definition['sku'], 'OF-') => 'Oil Filter',
                str_starts_with($definition['sku'], 'BR-') => 'Brake Disc',
                str_starts_with($definition['sku'], 'BP-') => 'Brake Pad Set',
                default => null,
            };

            $attributes = [
                'name' => $definition['name'],
                'family_name' => $family,
                'family_slug' => $family !== null ? Str::slug($family) : null,
                'base_unit_id' => $definition['unit']->id,
                'category_id' => $categoryId($definition['category']),
                'selling_price_minor' => $definition['price'],
                'currency_code' => $branch->currency_code,
                'track_stock' => true,
                'is_active' => true,
                'public_slug' => $definition['slug'],
                'public_description' => $definition['description'],
                'is_public' => true,
                'public_image_url' => $definition['image'],
                'public_image_alt' => $definition['image_alt'],
            ];

            $product = Product::firstOrCreate(
                ['branch_id' => $branch->id, 'sku' => $definition['sku']],
                $attributes,
            );
            // Give demo products a unit cost so profit reporting has data.
            $attributes['unit_cost_minor'] = (int) round($definition['price'] * 0.6);

            $product->update($attributes);

            $level = StockLevel::firstOrCreate(
                ['branch_id' => $branch->id, 'product_id' => $product->id],
                ['quantity_on_hand' => '0', 'quantity_reserved' => '0'],
            );

            $hasOpening = StockMovement::where('branch_id', $branch->id)
                ->where('product_id', $product->id)
                ->where('opening_marker', StockMovement::OPENING_MARKER)
                ->exists();

            if (! $hasOpening && bccomp((string) $level->quantity_on_hand, '0', 4) > 0) {
                $level->update(['quantity_on_hand' => '0']);
            }

            app(StockLedger::class)->postOpening(
                $branch,
                $product,
                $definition['stock'],
                $definition['unit']->id,
                'Demo opening stock',
                $actor,
                'demo-opening:'.$branch->id.':'.$definition['sku'],
            );

            $products[$definition['sku']] = $product->refresh();
        }

        ProductUnit::firstOrCreate(
            ['product_id' => $products['OF-210']->id, 'unit_id' => $box->id],
            [
                'branch_id' => $branch->id,
                'conversion_factor' => '12',
                'selling_price_minor' => 11700,
                'is_active' => true,
            ],
        );

        $this->seedDestinationProduct($destination);
        $this->seedFitments($branch, $products);

        return $products;
    }

    /**
     * @param  array<string, Product>  $products
     */
    private function seedFitments(Branch $branch, array $products): void
    {
        $vehicles = [
            ['Toyota', 'Corolla', '2005', '2018', '1.8 Petrol'],
            ['Toyota', 'Hilux', '2008', '2020', '2.4 Diesel'],
            ['Nissan', 'NP300', '2010', '2022', '2.5 Diesel'],
            ['Mazda', 'BT-50', '2011', '2020', '3.2 Diesel'],
            ['Honda', 'Civic', '2006', '2019', '1.8 Petrol'],
            ['Isuzu', 'D-Max', '2007', '2021', '3.0 Diesel'],
            ['Ford', 'Ranger', '2012', '2022', '2.2 Diesel'],
            ['Volkswagen', 'Polo', '2005', '2018', '1.4 Petrol'],
            ['Hyundai', 'i20', '2010', '2020', '1.4 Petrol'],
            ['Mitsubishi', 'L200', '2009', '2019', '2.4 Diesel'],
        ];

        $index = 0;

        foreach ($products as $sku => $product) {
            foreach ([$vehicles[$index % count($vehicles)], $vehicles[($index + 3) % count($vehicles)]] as [$make, $model, $from, $to, $engine]) {
                ProductFitment::firstOrCreate(
                    [
                        'branch_id' => $branch->id,
                        'product_id' => $product->id,
                        'make' => $make,
                        'model' => $model,
                        'year_from' => $from,
                        'year_to' => $to,
                        'engine' => $engine,
                        'source_ref' => "demo:{$sku}:{$make}:{$model}",
                    ],
                    [
                        'source' => 'demo-seed',
                        'verified' => 'verified',
                    ],
                );
            }

            ProductOemRef::firstOrCreate(
                [
                    'branch_id' => $branch->id,
                    'product_id' => $product->id,
                    'oem_number' => $sku,
                    'source_ref' => "demo:oem:{$sku}",
                ],
                [
                    'brand' => $product->category?->name,
                    'source' => 'demo-seed',
                    'verified' => 'verified',
                ],
            );

            $index++;
        }
    }

    private function seedDestinationProduct(Branch $destination): void
    {
        $unit = Unit::firstOrCreate(
            ['branch_id' => $destination->id, 'code' => 'PCS'],
            ['name' => 'Piece', 'symbol' => 'pc', 'is_active' => true],
        );

        $category = Category::firstOrCreate(
            ['branch_id' => $destination->id, 'name' => 'Demo Transfers'],
            ['slug' => 'demo-transfers', 'description' => 'Demo transfer receiving stock', 'is_active' => true],
        );

        $product = Product::firstOrCreate(
            ['branch_id' => $destination->id, 'sku' => 'DEMO-RECV-001'],
            [
                'name' => 'Demo Transfer Receiver',
                'base_unit_id' => $unit->id,
                'category_id' => $category->id,
                'selling_price_minor' => 1500,
                'currency_code' => $destination->currency_code,
                'track_stock' => true,
                'is_active' => true,
                'is_public' => false,
            ],
        );

        StockLevel::firstOrCreate(
            ['branch_id' => $destination->id, 'product_id' => $product->id],
            ['quantity_on_hand' => '0', 'quantity_reserved' => '0'],
        );
    }

    /**
     * @return array<string, PaymentAccount>
     */
    private function seedFinance(Branch $branch, User $actor): array
    {
        $cash = PaymentAccount::firstOrCreate(
            ['branch_id' => $branch->id, 'name' => 'Cash Drawer'],
            ['type' => 'cash', 'currency_code' => $branch->currency_code, 'is_active' => true, 'is_demo' => true],
        );
        $bank = PaymentAccount::firstOrCreate(
            ['branch_id' => $branch->id, 'name' => 'Bank Account'],
            ['type' => 'bank', 'currency_code' => $branch->currency_code, 'is_active' => true, 'is_demo' => true],
        );

        foreach ([$cash, $bank] as $account) {
            if (! $account->is_demo) {
                $account->forceFill(['is_demo' => true])->save();
            }
        }

        $movements = app(MoneyMovementService::class);
        $currency = $branch->currency_code;

        $movements->postMovement($branch, $cash, 'opening', 500000, $currency, 'DEMO-OPENING', 'Demo opening cash balance', 'demo', 'demo-opening', $actor, 'demo-cash-opening');
        $movements->postMovement($branch, $bank, 'adjustment_in', 80000, $currency, 'DEMO-CASH-IN', 'Demo customer receipt', 'demo', 'demo-cash-in', $actor, 'demo-cash-in');
        $movements->postMovement($branch, $cash, 'adjustment_out', 25000, $currency, 'DEMO-CASH-OUT', 'Demo petty cash payment', 'demo', 'demo-cash-out', $actor, 'demo-cash-out');

        $expense = Expense::firstOrCreate(
            ['branch_id' => $branch->id, 'category' => 'Utilities', 'description' => 'Demo electricity bill'],
            [
                'amount_minor' => 12000,
                'currency_code' => $currency,
                'incurred_date' => now()->toDateString(),
                'paid_date' => now()->toDateString(),
                'payment_account_id' => $bank->id,
                'status' => 'paid',
                'actor_id' => $actor->id,
            ],
        );

        $assetExpense = Expense::firstOrCreate(
            ['branch_id' => $branch->id, 'category' => 'Equipment', 'description' => 'Demo diagnostic scanner'],
            [
                'amount_minor' => 150000,
                'currency_code' => $currency,
                'incurred_date' => now()->subDays(10)->toDateString(),
                'paid_date' => now()->subDays(10)->toDateString(),
                'payment_account_id' => $bank->id,
                'status' => 'paid',
                'actor_id' => $actor->id,
            ],
        );

        $bill = SupplierBill::firstOrCreate(
            ['branch_id' => $branch->id, 'supplier_name' => 'Apex Auto Parts', 'bill_number' => 'DEMO-INV-001'],
            [
                'amount_minor' => 250000,
                'currency_code' => $currency,
                'bill_date' => now()->subDays(5)->toDateString(),
                'due_date' => now()->addDays(14)->toDateString(),
                'paid_minor' => 100000,
                'status' => 'partial',
                'actor_id' => $actor->id,
            ],
        );

        if (! SupplierBillPayment::where('branch_id', $branch->id)
            ->where('supplier_bill_id', $bill->id)
            ->where('reference', 'DEMO-BILL-PAYMENT')
            ->exists()) {
            SupplierBillPayment::create([
                'branch_id' => $branch->id,
                'supplier_bill_id' => $bill->id,
                'payment_account_id' => $bank->id,
                'amount_minor' => 100000,
                'currency_code' => $currency,
                'paid_at' => now()->toDateString(),
                'reference' => 'DEMO-BILL-PAYMENT',
                'actor_id' => $actor->id,
            ]);
        }

        $asset = Asset::where('branch_id', $branch->id)
            ->where('source_type', Asset::SOURCE_EXPENSE)
            ->where('source_id', $assetExpense->id)
            ->first();

        if (! $asset instanceof Asset) {
            $asset = app(AssetService::class)->acquire($branch, $actor, [
                'name' => 'Demo Diagnostic Scanner',
                'description' => 'Workshop diagnostic tool used in demo jobs.',
                'acquisition_date' => now()->subDays(10)->toDateString(),
                'cost_minor' => 150000,
                'currency_code' => $currency,
                'location' => 'Workshop',
                'custodian' => 'Service Manager',
                'source_type' => Asset::SOURCE_EXPENSE,
                'source_id' => $assetExpense->id,
            ]);
        }

        if (! AssetMaintenance::where('branch_id', $branch->id)->where('asset_id', $asset->id)->exists()) {
            app(AssetService::class)->recordMaintenance($branch, $asset, $actor, [
                'performed_date' => now()->subDays(3)->toDateString(),
                'cost_minor' => 5000,
                'currency_code' => $currency,
                'provider' => 'Demo Service Provider',
                'description' => 'Demo calibration service.',
                'expense_id' => $expense->id,
            ]);
        }

        return ['cash' => $cash, 'bank' => $bank];
    }

    /**
     * @param  array<string, Product>  $products
     * @param  array<string, PaymentAccount>  $accounts
     * @param  array<string, User>  $users
     * @return array{0: array<string, Customer>, 1: array<int, Sale>}
     */
    private function seedSales(Branch $branch, User $actor, array $products, array $accounts, array $users): array
    {
        $customerDefinitions = [
            'RUSAPE-FLEET' => ['Rusape Fleet Services', '+263771234567', 'fleet@rusape.co.zw'],
            'TINO' => ['Tino Mutasa', '+263779876543', 'tino@example.com'],
            'MAYA' => ['Maya Ncube', '+263772345678', 'maya@example.com'],
        ];

        $customers = [];

        foreach ($customerDefinitions as $key => [$name, $phone, $email]) {
            $attributes = [
                'name' => $name,
                'email' => $email,
                'address' => 'Rusape, Zimbabwe',
                'is_active' => true,
            ];

            if ($key === 'MAYA') {
                $attributes['marketing_consent_at'] = now()->subDays(120);
                $attributes['marketing_channel'] = 'sms';
                $attributes['marketing_channel_active'] = true;
            }

            $customers[$key] = Customer::firstOrCreate(
                ['branch_id' => $branch->id, 'phone' => $phone],
                $attributes,
            );
        }

        $specs = [
            [
                'key' => 'one',
                'customer' => 'RUSAPE-FLEET',
                'lines' => ['BP-104' => '1', 'OF-210' => '1', 'SP-4' => '1', 'AF-115' => '1', 'SA-490' => '1'],
            ],
            [
                'key' => 'two',
                'customer' => 'TINO',
                'lines' => ['OF-210' => '2', 'AF-115' => '1', 'SP-4' => '1'],
            ],
            [
                'key' => 'three',
                'customer' => 'RUSAPE-FLEET',
                'lines' => ['BP-104' => '1', 'SA-490' => '2', 'OF-210' => '1'],
            ],
            [
                'key' => 'four',
                'customer' => 'MAYA',
                'lines' => ['BP-204' => '1', 'AF-220' => '1', 'OF-330' => '1', 'SP-1' => '1', 'SA-495' => '1', 'BP-310' => '1', 'AF-300' => '1'],
            ],
            [
                'key' => 'five',
                'customer' => 'TINO',
                'lines' => ['BP-105' => '1', 'AF-140' => '1', 'OF-215' => '1', 'SP-2' => '1', 'SA-491' => '1', 'BP-410' => '1', 'AF-150' => '1', 'OF-340' => '1'],
            ],
            [
                'key' => 'six',
                'customer' => 'MAYA',
                'lines' => ['BP-501' => '1', 'BP-502' => '1', 'AF-201' => '1', 'AF-202' => '1', 'OF-401' => '1', 'OF-402' => '1', 'SP-3' => '1', 'SP-5' => '1', 'SA-501' => '1', 'SA-502' => '1', 'BR-601' => '1', 'BR-602' => '1', 'CL-701' => '1', 'BT-801' => '1', 'LB-901' => '1', 'LB-902' => '1'],
            ],
        ];

        $checkout = app(CheckoutService::class);
        $sales = [];

        foreach ($specs as $spec) {
            $sales[] = $checkout->checkout(
                $branch,
                $actor,
                $this->salePayload($branch, $customers[$spec['customer']], $products, $spec['lines'], $spec['key'], $accounts),
                'demo-sale:'.$branch->id.':'.$spec['key'],
                null,
                true,
            );
        }

        // 12 months of sales with varied payment methods and unit costs for dashboard charts.
        $monthSkus = array_keys($products);
        $methods = ['cash_usd', 'ecocash_usd', 'card_usd', 'bank_transfer_usd', 'cash_zwg'];
        for ($i = 0; $i < 12; $i++) {
            $monthDate = now()->startOfMonth()->subMonths($i)->addDays(3)->setTime(10, 0);
            $skuA = $monthSkus[$i % count($monthSkus)];
            $skuB = $monthSkus[($i + 3) % count($monthSkus)];
            $qtyA = (string) (1 + ($i % 3));
            $qtyB = '1';
            $method = $methods[$i % count($methods)];
            $existing = Sale::where('branch_id', $branch->id)->where('idempotency_key', 'demo-sale:'.$branch->id.':month-'.$i)->first();
            if ($existing instanceof Sale) {
                $sales[] = $existing;
                continue;
            }
            $sale = $checkout->checkout(
                $branch,
                $actor,
                $this->salePayload($branch, $customers[['RUSAPE-FLEET','TINO','MAYA'][$i % 3]], $products, [$skuA => $qtyA, $skuB => $qtyB], 'month-'.$i, $accounts, $method),
                'demo-sale:'.$branch->id.':month-'.$i,
                null,
                true,
            );
            $sale->forceFill(['created_at' => $monthDate, 'updated_at' => $monthDate])->save();
            $sale->items()->update(['created_at' => $monthDate]);
            $sale->payments()->update(['created_at' => $monthDate]);
            $sale->refresh();
            $sales[] = $sale;
        }

        $firstSale = $sales[0];
        $firstItem = $firstSale->items->first();

        if ($firstItem instanceof SaleItem) {
            $returnIdempotency = 'demo-return:'.$branch->id.':one';

            if (! SaleReturn::where('branch_id', $branch->id)->where('idempotency_key', $returnIdempotency)->exists()) {
                $returns = app(SaleReturnService::class);
                $saleReturn = $returns->create($branch, $firstSale, $actor, [
                    'reason' => 'Demo: customer changed mind on one item.',
                    'items' => [
                        ['sale_item_id' => $firstItem->id, 'quantity' => '1'],
                    ],
                ], $returnIdempotency);
                $returns->approve($branch, $saleReturn, $accounts['cash'], $actor);
            }
        }

        $lapsedCustomer = Customer::firstOrCreate(
            ['branch_id' => $branch->id, 'phone' => '+263771000001'],
            [
                'name' => 'Demo Lapsed Trade',
                'email' => 'lapsed@example.com',
                'address' => 'Mutare, Zimbabwe',
                'is_active' => true,
            ],
        );
        $customers['LAPSED'] = $lapsedCustomer;

        $lapsedKey = 'demo-sale:'.$branch->id.':lapsed';
        $lapsedSale = Sale::where('branch_id', $branch->id)->where('idempotency_key', $lapsedKey)->first();

        if (! $lapsedSale instanceof Sale) {
            $lapsedSale = $checkout->checkout(
                $branch,
                $actor,
                $this->salePayload($branch, $lapsedCustomer, $products, ['BP-104' => '1', 'SP-4' => '1'], 'lapsed', $accounts),
                $lapsedKey,
                null,
                true,
            );
            $lapsedDate = now()->subDays(120)->setTime(9, 30);
            $lapsedSale->forceFill(['created_at' => $lapsedDate, 'updated_at' => $lapsedDate])->save();
            $lapsedSale->items()->update(['created_at' => $lapsedDate]);
            $lapsedSale->payments()->update(['created_at' => $lapsedDate]);
            $lapsedSale->refresh();
        }

        $sales[] = $lapsedSale;

        return [$customers, $sales];
    }

    /**
     * Device sync history so the dashboard can show a real "all data synced" state.
     */
    private function seedSyncOperations(Branch $branch, User $actor): void
    {
        $definitions = [
            ['operation_type' => 'checkout', 'minutesAgo' => 4, 'status' => 'completed'],
            ['operation_type' => 'stock_movement', 'minutesAgo' => 26, 'status' => 'completed'],
            ['operation_type' => 'customer_create', 'minutesAgo' => 140, 'status' => 'completed'],
            ['operation_type' => 'collection', 'minutesAgo' => 1600, 'status' => 'completed'],
        ];

        foreach ($definitions as $index => $definition) {
            $idempotencyKey = 'demo-sync:'.$branch->id.':'.$index;

            if (SyncOperation::where('branch_id', $branch->id)->where('idempotency_key', $idempotencyKey)->exists()) {
                continue;
            }

            $clientTime = now()->subMinutes($definition['minutesAgo']);

            SyncOperation::create([
                'branch_id' => $branch->id,
                'device_id' => 'DEMO-DEVICE-01',
                'actor_id' => $actor->id,
                'operation_type' => $definition['operation_type'],
                'operation_id' => 'DEMO-SYNC-'.$index,
                'payload_version' => 1,
                'idempotency_key' => $idempotencyKey,
                'status' => $definition['status'],
                'client_time' => $clientTime,
                'server_time' => $clientTime,
                'payload' => ['demo' => true, 'sequence' => $index],
                'result' => ['applied' => true],
                'attempt_count' => 1,
            ]);
        }
    }

    /**
     * @param  array<string, Product>  $products
     * @param  array<string, string>  $lines
     * @param  array<string, PaymentAccount>  $accounts
     * @return array<string, mixed>
     */
    private function salePayload(Branch $branch, Customer $customer, array $products, array $lines, string $key, array $accounts, string $method = 'cash_usd'): array
    {
        $payloadLines = [];
        $totalMinor = 0;

        foreach ($lines as $sku => $quantity) {
            $product = $products[$sku];
            $payloadLines[] = [
                'product_id' => $product->id,
                'unit_id' => $product->base_unit_id,
                'quantity' => $quantity,
                'discount_percent' => 0.0,
                'floor_price_minor' => 0,
                'tax_rate_percent' => 0.0,
            ];
            $totalMinor += $product->selling_price_minor * (int) $quantity;
        }

        return [
            'customer_id' => $customer->id,
            'lines' => $payloadLines,
            'payments' => [
                [
                    'method' => $method,
                    'amount_minor' => $totalMinor,
                    'currency_code' => $branch->currency_code,
                    'reference' => 'DEMO-SALE-'.$key,
                    'payment_account_id' => $accounts['cash']->id,
                ],
            ],
        ];
    }

    private function seedReservations(Branch $branch, User $actor, Product $product): void
    {
        $services = app(ReservationService::class);
        $idempotencyKey = $this->stableUuid($branch->id.'|reservation|oil-filter');

        $result = $services->create($branch, $product, [
            'name' => 'Demo Online Customer',
            'email' => 'online@example.com',
            'phone' => '+263771111111',
            'quantity' => '1',
        ], $idempotencyKey, $actor);

        $result['reservation']->update(['expires_at' => now()->addDays(30)]);
    }

    private function seedWorkshop(Branch $branch, User $actor, Customer $customer, Product $product, Sale $sale): void
    {
        $jobs = app(JobService::class);

        $service = WorkshopService::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'DEMO-SERVICE'],
            [
                'name' => 'Demo General Service',
                'description' => 'Demo labour service.',
                'default_hours' => '1.00',
                'default_rate_minor' => 5000,
                'currency_code' => $branch->currency_code,
                'is_active' => true,
            ],
        );

        $job = ServiceJob::where('branch_id', $branch->id)
            ->where('complaint', self::JOB_MARKER)
            ->first();

        if (! $job instanceof ServiceJob) {
            $job = $jobs->createJob($branch, $actor, [
                'customer_id' => $customer->id,
                'technician_id' => $actor->id,
                'vehicle_make' => 'Toyota',
                'vehicle_model' => 'Hilux',
                'vehicle_registration' => 'DEMO-123',
                'vehicle_year' => '2018',
                'complaint' => self::JOB_MARKER,
            ]);

            $jobs->addLabourLine($job, $actor, [
                'workshop_service_id' => $service->id,
                'description' => 'Demo brake inspection',
                'hours' => '1.00',
                'rate_minor' => 5000,
            ]);
            $jobs->addPartLine($job, $actor, [
                'product_id' => $product->id,
                'unit_id' => $product->base_unit_id,
                'quantity' => '2',
                'unit_price_minor' => $product->selling_price_minor,
            ], 'demo-job-part:'.$branch->id);
            $jobs->updateJob($job, $actor, ['diagnosis' => 'Demo: worn brake pads and oil filter due for replacement.']);
            $job = $jobs->estimate($job, $actor);
            $job = $jobs->approve($job, $actor, ['approval_reference' => 'DEMO-APPROVAL']);
            $job = $jobs->start($job, $actor);
            $job = $jobs->complete($job, $actor);
        }

        if ($job->sale_id === null && in_array($job->status, [
            ServiceJob::STATUS_APPROVED,
            ServiceJob::STATUS_IN_PROGRESS,
            ServiceJob::STATUS_COMPLETED,
        ], true)) {
            $jobs->linkInvoice($job, $actor, $sale->id);
        }
    }

    /**
     * @param  array<string, Product>  $products
     */
    private function seedStockOperations(Branch $branch, User $actor, Branch $destination, array $products): void
    {
        $transfers = app(StockTransferService::class);
        $destinationProduct = Product::where('branch_id', $destination->id)
            ->where('sku', 'DEMO-RECV-001')
            ->firstOrFail();

        $transfer = StockTransfer::where('source_branch_id', $branch->id)
            ->where('destination_branch_id', $destination->id)
            ->where('product_id', $products['SA-490']->id)
            ->first();

        if (! $transfer instanceof StockTransfer) {
            $level = StockLevel::where('branch_id', $branch->id)->where('product_id', $products['SA-490']->id)->first();
            $available = $level ? max(0, (float) $level->quantity_on_hand - (float) $level->quantity_reserved) : 0;
            if ($available >= 1) {
                $qty = $available >= 3 ? '3' : ((string) (int) floor($available));
                if ((float) $qty >= 1) {
                    try {
                        $transfer = $transfers->create($branch, $actor, [
                            'destination_branch_id' => $destination->id,
                            'product_id' => $products['SA-490']->id,
                            'unit_id' => $products['SA-490']->base_unit_id,
                            'destination_product_id' => $destinationProduct->id,
                            'destination_unit_id' => $destinationProduct->base_unit_id,
                            'quantity' => $qty,
                            'reason' => 'Demo interstate stock balancing.',
                        ]);
                        $transfer = $transfers->dispatch($transfer, $actor);
                        $transfers->markInTransit($transfer, $actor);
                    } catch (\Throwable $e) {
                        // best-effort demo transfer
                    }
                }
            }
        } elseif ($transfer->status === StockTransfer::STATUS_DISPATCHED) {
            try { $transfers->markInTransit($transfer, $actor); } catch (\Throwable $e) {}
        }

        $stocktakes = app(StocktakeService::class);

        if (! Stocktake::where('branch_id', $branch->id)->where('reason', self::STOCKTAKE_REASON)->exists()) {
            $levels = StockLevel::where('branch_id', $branch->id)->get()->keyBy('product_id');
            $lines = [];
            $adjustments = ['1', '-1', '0', '0', '0'];
            $index = 0;

            foreach ($products as $product) {
                $level = $levels->get($product->id);
                $adjustment = $adjustments[$index % count($adjustments)];
                $counted = bcadd((string) $level->quantity_on_hand, $adjustment, 4);
                $lines[] = [
                    'product_id' => $product->id,
                    'unit_id' => $product->base_unit_id,
                    'counted_quantity' => $counted,
                    'reason' => bccomp($adjustment, '0', 4) === 0 ? '' : 'Demo counted variance',
                ];
                $index++;
            }

            $stocktake = $stocktakes->create($branch, $actor, [
                'reason' => self::STOCKTAKE_REASON,
                'lines' => $lines,
            ]);
            $stocktake = $stocktakes->review($stocktake, $actor);
            $stocktakes->approve($stocktake, $actor, ['approval_reference' => 'DEMO-STOCKTAKE']);
        }
    }

    private function seedHrAndPayroll(Branch $branch, User $actor, User $manager): void
    {
        $grade = SalaryGrade::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'DEMO-MONTHLY'],
            [
                'name' => 'Demo Monthly Staff',
                'pay_basis' => SalaryGrade::BASIS_MONTHLY,
                'base_rate_minor' => 250000,
                'overtime_multiplier' => '1.50',
                'overtime_hourly_rate_minor' => 10000,
                'currency_code' => $branch->currency_code,
                'is_active' => true,
            ],
        );

        PayrollStatutoryRule::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'DEMO-PAYE'],
            [
                'name' => 'Demo PAYE',
                'applies_to' => 'gross',
                'employee_rate' => '10.0000',
                'employer_rate' => '5.0000',
                'fixed_employee_minor' => 0,
                'fixed_employer_minor' => 0,
                'effective_from' => now()->subYear()->toDateString(),
                'is_active' => true,
            ],
        );

        $leaveType = LeaveType::firstOrCreate(
            ['branch_id' => $branch->id, 'code' => 'DEMO-ANNUAL'],
            [
                'name' => 'Demo Annual Leave',
                'is_paid' => true,
                'requires_approval' => true,
                'max_days_per_year' => '21.00',
                'counts_weekends' => false,
                'is_active' => true,
            ],
        );

        $periodStart = now()->startOfMonth();
        $periodEnd = now()->endOfMonth();
        $period = PayrollPeriod::where('branch_id', $branch->id)
            ->whereDate('start_date', $periodStart->toDateString())
            ->whereDate('end_date', $periodEnd->toDateString())
            ->first();

        if (! $period instanceof PayrollPeriod) {
            $period = PayrollPeriod::create([
                'branch_id' => $branch->id,
                'start_date' => $periodStart->toDateString(),
                'end_date' => $periodEnd->toDateString(),
                'pay_date' => $periodEnd->toDateString(),
                'status' => PayrollPeriod::STATUS_OPEN,
            ]);
        }

        $employeeDefinitions = [
            ['DEMO-EMP-001', 'Alice', 'Chipo', 'Store Supervisor'],
            ['DEMO-EMP-002', 'Brian', 'Takunda', 'Sales Assistant'],
        ];

        foreach ($employeeDefinitions as [$number, $firstName, $lastName, $title]) {
            $employee = Employee::firstOrCreate(
                ['branch_id' => $branch->id, 'employee_number' => $number],
                [
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'email' => strtolower($firstName.'.'.$lastName.'@demo.test'),
                    'job_title' => $title,
                    'department' => 'Operations',
                    'employment_type' => 'full_time',
                    'hire_date' => now()->subYear()->toDateString(),
                    'status' => Employee::STATUS_ACTIVE,
                ],
            );

            if (! EmployeeSalaryAssignment::where('branch_id', $branch->id)
                ->where('employee_id', $employee->id)
                ->where('salary_grade_id', $grade->id)
                ->whereDate('effective_from', now()->subYear()->toDateString())
                ->exists()) {
                EmployeeSalaryAssignment::create([
                    'branch_id' => $branch->id,
                    'employee_id' => $employee->id,
                    'salary_grade_id' => $grade->id,
                    'effective_from' => now()->subYear()->toDateString(),
                ]);
            }

            if (! EmployeePayComponent::where('branch_id', $branch->id)
                ->where('employee_id', $employee->id)
                ->where('code', 'DEMO-ALLOWANCE')
                ->exists()) {
                EmployeePayComponent::create([
                    'branch_id' => $branch->id,
                    'employee_id' => $employee->id,
                    'type' => 'allowance',
                    'code' => 'DEMO-ALLOWANCE',
                    'label' => 'Demo transport allowance',
                    'amount_minor' => 10000,
                    'effective_from' => now()->subYear()->toDateString(),
                    'is_active' => true,
                ]);
            }

            $attendanceDate = CarbonImmutable::parse($periodStart->toDateString());
            $lastAttendanceDate = CarbonImmutable::parse(now()->toDateString())->min(CarbonImmutable::parse($periodEnd->toDateString()));

            while ($attendanceDate->lessThanOrEqualTo($lastAttendanceDate)) {
                if (! $attendanceDate->isWeekend()) {
                    $exists = AttendanceRecord::where('branch_id', $branch->id)
                        ->where('employee_id', $employee->id)
                        ->whereDate('work_date', $attendanceDate->toDateString())
                        ->exists();

                    if (! $exists) {
                        AttendanceRecord::create([
                            'branch_id' => $branch->id,
                            'employee_id' => $employee->id,
                            'work_date' => $attendanceDate->toDateString(),
                            'status' => 'present',
                            'scheduled_minutes' => 480,
                            'worked_minutes' => 480,
                            'overtime_minutes' => 0,
                            'recorded_by' => $actor->id,
                        ]);
                    }
                }

                $attendanceDate = $attendanceDate->addDay();
            }

            $leaveStart = CarbonImmutable::parse($periodStart->toDateString())->addDays(7)->toDateString();

            if (! LeaveRequest::where('branch_id', $branch->id)
                ->where('employee_id', $employee->id)
                ->whereDate('start_date', $leaveStart)
                ->exists()) {
                LeaveRequest::create([
                    'branch_id' => $branch->id,
                    'employee_id' => $employee->id,
                    'leave_type_id' => $leaveType->id,
                    'start_date' => $leaveStart,
                    'end_date' => CarbonImmutable::parse($periodStart->toDateString())->addDays(8)->toDateString(),
                    'days_requested' => '2.00',
                    'reason' => 'Demo personal leave.',
                    'status' => 'approved',
                    'decided_by' => $actor->id,
                    'decided_at' => now(),
                    'created_by' => $actor->id,
                ]);
            }

            $disciplinary = DisciplinaryRecord::firstOrCreate(
                ['branch_id' => $branch->id, 'employee_id' => $employee->id, 'summary' => 'Demo late arrival coaching'],
                [
                    'incident_date' => now()->subDays(20)->toDateString(),
                    'category' => 'attendance',
                    'severity' => 'verbal',
                    'status' => 'resolved',
                    'issued_by' => $actor->id,
                    'issued_at' => now()->subDays(20),
                    'resolved_at' => now()->subDays(19),
                    'resolution_note' => 'Demo coaching completed.',
                ],
            );

            HrAttachment::firstOrCreate(
                [
                    'branch_id' => $branch->id,
                    'employee_id' => $employee->id,
                    'attachable_type' => 'disciplinary_record',
                    'attachable_id' => $disciplinary->id,
                    'original_name' => 'demo-note.txt',
                ],
                [
                    'path' => 'demo/hr/demo-note.txt',
                    'mime_type' => 'text/plain',
                    'size_bytes' => 24,
                    'uploaded_by' => $actor->id,
                ],
            );
        }

        $run = $period->runs()->where('kind', PayrollRun::KIND_REGULAR)->first();

        if (! $run instanceof PayrollRun) {
            $run = app(PayrollEngine::class)->generate($period, $actor->id);
        }

        if ($run->status === PayrollRun::STATUS_DRAFT) {
            $run = app(PayrollEngine::class)->approve($run, $actor->id);
        }

        if ($run->status === PayrollRun::STATUS_APPROVED) {
            $payments = app(PayrollPaymentService::class);
            $payments->accrue($run, $actor);

            if ($run->net_minor > 0 && ! PayrollPayment::where('branch_id', $branch->id)
                ->where('idempotency_key', 'demo-payroll-payment:'.$run->id)
                ->exists()) {
                $payments->allocate($branch, $run, PaymentAccount::where('branch_id', $branch->id)
                    ->where('name', 'Bank Account')
                    ->firstOrFail(), [
                        'amount_minor' => min($run->net_minor, 100000),
                        'paid_at' => now()->toDateTimeString(),
                        'method' => 'bank_transfer',
                        'reference' => 'DEMO-PAYROLL',
                    ], $actor, 'demo-payroll-payment:'.$run->id);
            }
        }
    }

    private function seedLoyaltyAndContent(Branch $branch, User $actor, Customer $maya): void
    {
        app(LoyaltyConfigService::class)->forBranch($branch);

        app(LoyaltyQualificationService::class)->recordSaleEvent($branch, [
            'customer_id' => $maya->id,
            'event_key' => 'demo-legacy:'.$branch->id,
            'source' => 'import',
            'source_ref' => 'DEMO-LEGACY',
            'total_minor' => 15000,
            'occurred_at' => '2020-01-01T00:00:00+00:00',
        ]);

        app(LoyaltyQualificationService::class)->recalculate($branch, $actor);

        app(SettingService::class)->set(
            'branch',
            $branch->id,
            'registration_notes',
            'Demo branch: demo users share the password "password".',
            $actor,
            app(AuditLogger::class),
        );

        $page = CmsPage::firstOrCreate(
            ['slug' => self::CMS_SLUG],
            [
                'title' => 'Demo Store Guide',
                'current_version' => 1,
                'created_by' => $actor->id,
            ],
        );

        CmsPageVersion::firstOrCreate(
            ['cms_page_id' => $page->id, 'version' => 1],
            [
                'title' => 'Demo Store Guide',
                'slug' => self::CMS_SLUG,
                'sections' => [
                    ['type' => 'hero', 'title' => 'Welcome to the demo store', 'body' => 'Browse stock, reserve online and review workshop services.'],
                ],
                'media_ids' => [],
                'created_by' => $actor->id,
            ],
        );

        $page->update([
            'title' => 'Demo Store Guide',
            'current_version' => 1,
            'published_version' => 1,
            'published_slug' => self::CMS_SLUG,
            'published_at' => now(),
        ]);
    }

    private function seedTasks(Branch $branch, User $actor, User $manager): void
    {
        $tasks = app(TaskService::class);

        $definitions = [
            ['Demo: check reorder suggestions', 'Review demo reorder suggestions and confirm stock levels.', now()->addDays(3), 'normal', Task::STATUS_OPEN],
            ['Demo: follow up overdue supplier bill', 'Contact the demo supplier and confirm payment timing.', now()->subDays(2), 'high', Task::STATUS_OPEN], // overdue
            ['Demo: restock fast movers', 'Restock demo fast moving parts for the weekend.', now()->addDay(), 'high', Task::STATUS_IN_PROGRESS],
        ];

        foreach ($definitions as [$title, $description, $dueAt, $priority, $status]) {
            $task = Task::where('branch_id', $branch->id)->where('title', $title)->first();
            if (! $task instanceof Task) {
                $task = $tasks->create($branch, $actor, [
                    'title' => $title,
                    'description' => $description,
                    'assigned_to' => $manager->id,
                    'priority' => $priority,
                    'due_at' => $dueAt,
                ]);
            }
            if ($task->status !== $status) {
                $task->forceFill(['status' => $status])->save();
            }
            if ($task->due_at?->format('Y-m-d H:i') !== $dueAt->format('Y-m-d H:i')) {
                $task->forceFill(['due_at' => $dueAt])->save();
            }
        }
    }

    /**
     * @param  array<string, \App\Models\Customer>  $customers
     * @param  array<string, \App\Models\Product>  $products
     */
    private function seedCustomerRequests(Branch $branch, User $actor, array $customers, array $products): void
    {
        $defs = [
            ['requested_name' => 'Front Brake Pad Set', 'vehicle_make' => 'Toyota', 'vehicle_model' => 'Hilux', 'was_in_stock' => false, 'customer' => 'RUSAPE-FLEET', 'product' => null, 'quantity' => '2', 'notes' => 'Demo: asked for but not in stock.'],
            ['requested_name' => 'Diesel Oil Filter', 'vehicle_make' => 'Nissan', 'vehicle_model' => 'NP300', 'was_in_stock' => false, 'customer' => 'TINO', 'product' => null, 'quantity' => '1', 'notes' => 'Demo: missed sale.'],
            ['requested_name' => $products['OF-210']->name, 'vehicle_make' => 'Toyota', 'vehicle_model' => 'Corolla', 'was_in_stock' => true, 'customer' => 'MAYA', 'product' => $products['OF-210']->id, 'quantity' => '1', 'notes' => 'Demo: in stock request.'],
        ];
        foreach ($defs as $i => $def) {
            $existing = \App\Models\CustomerRequest::where('branch_id', $branch->id)
                ->where('requested_name', $def['requested_name'])
                ->where('vehicle_make', $def['vehicle_make'])
                ->where('vehicle_model', $def['vehicle_model'])
                ->where('is_demo', true)
                ->first();
            $payload = [
                'customer_id' => $customers[$def['customer']]->id ?? null,
                'product_id' => $def['product'],
                'requested_name' => $def['requested_name'],
                'vehicle_make' => $def['vehicle_make'],
                'vehicle_model' => $def['vehicle_model'],
                'was_in_stock' => $def['was_in_stock'],
                'quantity' => $def['quantity'],
                'notes' => $def['notes'],
                'status' => \App\Models\CustomerRequest::STATUS_OPEN,
                'is_demo' => true,
                'requested_at' => now()->subDays(5 - $i),
                'actor_id' => $actor->id,
            ];
            if ($existing instanceof \App\Models\CustomerRequest) {
                $existing->forceFill($payload)->save();
            } else {
                \App\Models\CustomerRequest::create(array_merge($payload, ['branch_id' => $branch->id]));
            }
        }
    }

    private function seedMonthlyTarget(Branch $branch, User $actor): void
    {
        // Monthly target in USD minor units so the dashboard shows progress.
        $this->settingsSet($branch, 'monthly_sales_target', 500000, $actor);
    }

    private function settingsSet(Branch $branch, string $key, mixed $value, User $actor): void
    {
        $setting = \App\Models\Setting::where('scope_type', 'branch')->where('scope_id', $branch->id)->where('key', $key)->first();
        if ($setting) {
            $setting->forceFill(['value' => ['value' => $value], 'updated_by' => $actor->id])->save();
        } else {
            \App\Models\Setting::create(['scope_type' => 'branch', 'scope_id' => $branch->id, 'key' => $key, 'value' => ['value' => $value], 'updated_by' => $actor->id]);
        }
    }

    /**
     * @param  array<string, \App\Models\Product>  $products
     * @param  array<string, \App\Models\Customer>  $customers
     * @param  array<string, \App\Models\User>  $users
     */
    private function seedOverdueAndExpiring(Branch $branch, User $actor, array $products, array $customers, array $users): void
    {
        // Overdue supplier bill (overdue item)
        $overdueBill = SupplierBill::firstOrCreate(
            ['branch_id' => $branch->id, 'supplier_name' => 'Apex Auto Parts', 'bill_number' => 'DEMO-INV-OVERDUE'],
            [
                'amount_minor' => 80000,
                'currency_code' => $branch->currency_code,
                'bill_date' => now()->subDays(40)->toDateString(),
                'due_date' => now()->subDays(5)->toDateString(),
                'paid_minor' => 0,
                'status' => 'unpaid',
                'actor_id' => $actor->id,
            ]
        );
        $overdueBill->forceFill(['due_date' => now()->subDays(5)->toDateString(), 'status' => 'unpaid', 'paid_minor' => 0])->save();

        // Expiring reservation (expires today)
        $expiringKey = $this->stableUuid($branch->id.'|reservation|expiring-today');
        $product = $products['AF-115'];
        $existing = Reservation::query()->where('branch_id', $branch->id)->where('idempotency_key', $expiringKey)->first();
        if (! $existing instanceof Reservation) {
            $level = StockLevel::where('branch_id', $branch->id)->where('product_id', $product->id)->first();
            if (! $level) {
                $level = StockLevel::create(['branch_id' => $branch->id, 'product_id' => $product->id, 'quantity_on_hand' => '5', 'quantity_reserved' => '0']);
            }
            if (bccomp((string) $level->quantity_on_hand, '1', 4) < 0) {
                $level->update(['quantity_on_hand' => '5']);
            }
            try {
                $result = app(ReservationService::class)->create($branch, $product, [
                    'name' => 'Demo Expiring Customer',
                    'email' => 'expiring@example.com',
                    'phone' => '+263772220000',
                    'quantity' => '1',
                ], $expiringKey, $actor);
                $existing = $result['reservation'];
            } catch (\Throwable) {
                $existing = null;
            }
        }
        if (! $existing instanceof Reservation) {
            $existing = Reservation::updateOrCreate(
                ['branch_id' => $branch->id, 'idempotency_key' => $expiringKey],
                [
                    'product_id' => $product->id,
                    'unit_id' => $product->base_unit_id,
                    'reservation_number' => 'DEMO-EXP-'.substr($branch->id, -6),
                    'product_name' => $product->name,
                    'quantity' => '1',
                    'amount_minor' => $product->selling_price_minor,
                    'currency_code' => $branch->currency_code,
                    'customer_name' => 'Demo Expiring Customer',
                    'customer_email' => 'expiring@example.com',
                    'customer_phone' => '+263772220000',
                    'token_hash' => hash('sha256', $expiringKey),
                    'request_hash' => hash('sha256', 'expiring'),
                    'status' => Reservation::STATUS_AWAITING_PAYMENT,
                    'expires_at' => now()->endOfDay(),
                    'actor_id' => $actor->id,
                ]
            );
        }
        $existing->forceFill([
            'reservation_number' => 'DEMO-EXP-'.substr($branch->id, -6),
            'customer_name' => 'Demo Expiring Customer',
            'customer_email' => 'expiring@example.com',
            'expires_at' => now()->endOfDay(),
            'status' => Reservation::STATUS_AWAITING_PAYMENT,
        ])->save();

        // Asset needing service (service due overdue)
        $asset = Asset::where('branch_id', $branch->id)->where('name', 'Demo Diagnostic Scanner')->first();
        if ($asset instanceof Asset) {
            $asset->forceFill(['next_service_due' => now()->subDays(1)->toDateString()])->save();
        }

        // Workshop job waiting for parts (overdue-ish attention item)
        $waitingJob = ServiceJob::where('branch_id', $branch->id)->where('complaint', 'Demo: waiting for brake pads delivery')->first();
        if (! $waitingJob instanceof ServiceJob) {
            $jobs = app(JobService::class);
            $waitingJob = $jobs->createJob($branch, $actor, [
                'customer_id' => $customers['TINO']->id,
                'technician_id' => $actor->id,
                'vehicle_make' => 'Nissan',
                'vehicle_model' => 'NP300',
                'vehicle_registration' => 'DEMO-WAIT-1',
                'vehicle_year' => '2016',
                'complaint' => 'Demo: waiting for brake pads delivery',
            ]);
            $partLine = $jobs->addPartLine($waitingJob, $actor, [
                'product_id' => $products['BP-104']->id,
                'unit_id' => $products['BP-104']->base_unit_id,
                'quantity' => '1',
                'unit_price_minor' => $products['BP-104']->selling_price_minor,
            ], 'demo-job-wait-part:'.$branch->id);
            $waitingJob = $jobs->estimate($waitingJob, $actor);
            $waitingJob = $jobs->approve($waitingJob, $actor, ['approval_reference' => 'DEMO-WAIT-APPROVAL']);
            $waitingJob = $jobs->start($waitingJob, $actor);
            $jobs->updateJob($waitingJob, $actor, ['status' => ServiceJob::STATUS_WAITING_FOR_PARTS, 'waiting_part_line_id' => $partLine->id]);
        }

        // Ensure at least one demo stock transfer is in transit for dashboard attention.
        $inTransit = StockTransfer::where('source_branch_id', $branch->id)
            ->where('reason', 'like', 'Demo %')
            ->where('status', StockTransfer::STATUS_IN_TRANSIT)
            ->first();
        if (! $inTransit instanceof StockTransfer) {
            $anyDemo = StockTransfer::where('source_branch_id', $branch->id)->where('reason', 'like', 'Demo %')->first();
            if ($anyDemo instanceof StockTransfer && $anyDemo->status === StockTransfer::STATUS_DISPATCHED) {
                try { app(StockTransferService::class)->markInTransit($anyDemo, $actor); } catch (\Throwable $e) {}
            }
        }
    }

    private function ensureMembership(Branch $branch, User $user, string $role): void
    {
        $membership = BranchUser::firstOrCreate(
            ['branch_id' => $branch->id, 'user_id' => $user->id],
            ['role' => $role, 'is_active' => true],
        );

        $needsAdmin = $role === Roles::ADMIN
            && ! $membership->hasPermission(Permissions::BRANCH_TRANSFERS_MANAGE);

        if (! $membership->is_active || $needsAdmin) {
            $membership->update(['role' => $role, 'is_active' => true]);
        }
    }

    /**
     * @return array<string, string>
     */
    private function demoEmails(Branch $branch): array
    {
        $slug = Str::slug($branch->code);

        return [
            'manager' => 'manager@demo-'.$slug.'.test',
            'cashier' => 'cashier@demo-'.$slug.'.test',
            'storekeeper' => 'storekeeper@demo-'.$slug.'.test',
            'accountant' => 'accountant@demo-'.$slug.'.test',
        ];
    }

    private function stableUuid(string $value): string
    {
        $hash = md5($value);

        return sprintf(
            '%s-%s-%s-%s-%s',
            substr($hash, 0, 8),
            substr($hash, 8, 4),
            substr($hash, 12, 4),
            substr($hash, 16, 4),
            substr($hash, 20, 12),
        );
    }

    private function deleteDemoDestinationBranch(Branch $branch): void
    {
        $destination = Branch::withTrashed()
            ->where('code', 'DEMO-DST-'.$branch->code)
            ->where('platform_id', $branch->platform_id)
            ->first();

        if (! $destination instanceof Branch) {
            return;
        }

        $this->purgeDemoCreatedBranch($destination);
    }

    private function purgeDemoCreatedBranch(Branch $branch): void
    {
        $branchId = $branch->id;
        // Branch was created by demo seeder. Remove demo-marked records only; delete branch only if no real data remains.
        $this->wipeBranch($branch);

        $hasRealData = DB::table('sales')->where('branch_id', $branchId)->exists()
            || DB::table('customers')->where('branch_id', $branchId)->exists()
            || DB::table('products')->where('branch_id', $branchId)->exists()
            || DB::table('service_jobs')->where('branch_id', $branchId)->exists()
            || DB::table('stock_movements')->where('branch_id', $branchId)->exists()
            || DB::table('money_movements')->where('branch_id', $branchId)->exists()
            || DB::table('payment_accounts')->where('branch_id', $branchId)->where('is_demo', false)->exists()
            || DB::table('expenses')->where('branch_id', $branchId)->exists()
            || DB::table('supplier_bills')->where('branch_id', $branchId)->exists()
            || DB::table('customer_requests')->where('branch_id', $branchId)->where('is_demo', false)->exists();

        if ($hasRealData) {
            // keep branch and any real records; only demo records were removed above
            $branch->forceFill(['demo_seeded_at' => null])->save();
            return;
        }

        // no real data remains: remove remaining demo scaffold rows and delete the demo-created branch
        $transferIds = DB::table('stock_transfers')->where(function ($q) use ($branchId) {
            $q->where('source_branch_id', $branchId)->orWhere('destination_branch_id', $branchId);
        })->pluck('id');
        if ($transferIds->isNotEmpty()) {
            DB::table('stock_transfers')->whereIn('id', $transferIds)->delete();
        }

        $movementIds = DB::table('stock_movements')->where('branch_id', $branchId)->pluck('id');
        if ($movementIds->isNotEmpty()) {
            DB::table('stock_transfers')->whereIn('source_movement_id', $movementIds)->update(['source_movement_id' => null]);
            DB::table('stock_transfers')->whereIn('destination_movement_id', $movementIds)->update(['destination_movement_id' => null]);
            DB::table('stock_transfers')->whereIn('cancellation_movement_id', $movementIds)->update(['cancellation_movement_id' => null]);
            DB::table('job_part_lines')->whereIn('stock_movement_id', $movementIds)->update(['stock_movement_id' => null]);
            DB::table('stock_movements')->whereIn('reverses_movement_id', $movementIds)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $movementIds)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $movementIds)->delete();
        }
        $moneyMovementIds = DB::table('money_movements')->where('branch_id', $branchId)->pluck('id');
        if ($moneyMovementIds->isNotEmpty()) {
            DB::table('money_movements')->whereIn('reverses_movement_id', $moneyMovementIds)->update(['reverses_movement_id' => null]);
            DB::table('money_movements')->whereIn('related_movement_id', $moneyMovementIds)->update(['related_movement_id' => null]);
            DB::table('money_movements')->whereIn('id', $moneyMovementIds)->delete();
        }

        $returnIds = DB::table('sale_returns')->where('branch_id', $branchId)->pluck('id');
        if ($returnIds->isNotEmpty()) {
            DB::table('payments')->whereIn('return_id', $returnIds)->delete();
            DB::table('receipts')->whereIn('sale_return_id', $returnIds)->delete();
            DB::table('sale_return_items')->whereIn('sale_return_id', $returnIds)->delete();
            DB::table('sale_returns')->whereIn('id', $returnIds)->delete();
        }
        $saleIds = DB::table('sales')->where('branch_id', $branchId)->pluck('id');
        if ($saleIds->isNotEmpty()) {
            DB::table('loyalty_sale_events')->whereIn('sale_id', $saleIds)->delete();
            DB::table('payments')->whereIn('sale_id', $saleIds)->delete();
            DB::table('receipts')->whereIn('sale_id', $saleIds)->delete();
            DB::table('sale_items')->whereIn('sale_id', $saleIds)->delete();
            DB::table('sales')->whereIn('id', $saleIds)->delete();
        }
        DB::table('payments')->where('branch_id', $branchId)->delete();
        DB::table('receipts')->where('branch_id', $branchId)->delete();

        $reservationIds = DB::table('reservations')->where('branch_id', $branchId)->pluck('id');
        if ($reservationIds->isNotEmpty()) {
            DB::table('reservation_payments')->whereIn('reservation_id', $reservationIds)->delete();
            DB::table('reservation_notification_deliveries')->whereIn('reservation_id', $reservationIds)->delete();
            DB::table('reservations')->whereIn('id', $reservationIds)->delete();
        }

        $jobIds = DB::table('service_jobs')->where('branch_id', $branchId)->pluck('id');
        if ($jobIds->isNotEmpty()) {
            DB::table('job_part_lines')->whereIn('job_id', $jobIds)->delete();
            DB::table('job_labour_lines')->whereIn('job_id', $jobIds)->delete();
            DB::table('service_jobs')->whereIn('id', $jobIds)->delete();
        }
        DB::table('workshop_services')->where('branch_id', $branchId)->delete();

        $stocktakeIds = DB::table('stocktakes')->where('branch_id', $branchId)->pluck('id');
        if ($stocktakeIds->isNotEmpty()) {
            DB::table('stocktake_lines')->whereIn('stocktake_id', $stocktakeIds)->delete();
            DB::table('stocktakes')->whereIn('id', $stocktakeIds)->delete();
        }
        DB::table('stocktake_lines')->where('branch_id', $branchId)->delete();
        DB::table('customer_requests')->where('branch_id', $branchId)->delete();
        DB::table('product_fitments')->where('branch_id', $branchId)->delete();
        DB::table('product_oem_refs')->where('branch_id', $branchId)->delete();
        DB::table('product_units')->where('branch_id', $branchId)->delete();
        DB::table('stock_levels')->where('branch_id', $branchId)->delete();
        DB::table('products')->where('branch_id', $branchId)->delete();
        DB::table('categories')->where('branch_id', $branchId)->delete();
        DB::table('units')->where('branch_id', $branchId)->delete();

        DB::table('supplier_bill_payments')->where('branch_id', $branchId)->delete();
        DB::table('supplier_bills')->where('branch_id', $branchId)->delete();
        DB::table('expenses')->where('branch_id', $branchId)->delete();
        DB::table('payroll_payments')->where('branch_id', $branchId)->delete();
        DB::table('payroll_accruals')->where('branch_id', $branchId)->delete();
        $payslipIds = DB::table('payslips')->where('branch_id', $branchId)->pluck('id');
        if ($payslipIds->isNotEmpty()) { DB::table('payslip_lines')->whereIn('payslip_id', $payslipIds)->delete(); DB::table('payslips')->whereIn('id', $payslipIds)->delete(); }
        DB::table('payroll_adjustments')->whereIn('payroll_run_id', DB::table('payroll_runs')->where('branch_id', $branchId)->pluck('id'))->delete();
        DB::table('payroll_runs')->where('branch_id', $branchId)->delete();
        DB::table('payroll_periods')->where('branch_id', $branchId)->delete();
        DB::table('employee_pay_components')->where('branch_id', $branchId)->delete();
        DB::table('employee_salary_assignments')->where('branch_id', $branchId)->delete();
        DB::table('loan_repayments')->where('branch_id', $branchId)->delete();
        DB::table('employee_loans')->where('branch_id', $branchId)->delete();
        DB::table('hr_attachments')->where('branch_id', $branchId)->delete();
        DB::table('disciplinary_records')->where('branch_id', $branchId)->delete();
        DB::table('leave_requests')->where('branch_id', $branchId)->delete();
        DB::table('attendance_records')->where('branch_id', $branchId)->delete();
        DB::table('employees')->where('branch_id', $branchId)->delete();
        DB::table('salary_grades')->where('branch_id', $branchId)->delete();
        DB::table('leave_types')->where('branch_id', $branchId)->delete();
        DB::table('payroll_statutory_rules')->where('branch_id', $branchId)->delete();
        DB::table('asset_maintenances')->where('branch_id', $branchId)->delete();
        DB::table('assets')->where('branch_id', $branchId)->delete();
        DB::table('loyalty_qualifications')->where('branch_id', $branchId)->delete();
        DB::table('loyalty_sale_events')->where('branch_id', $branchId)->delete();
        DB::table('loyalty_configs')->where('branch_id', $branchId)->delete();
        DB::table('notification_deliveries')->where('branch_id', $branchId)->delete();
        DB::table('notification_preferences')->where('branch_id', $branchId)->delete();
        DB::table('tasks')->where('branch_id', $branchId)->delete();
        DB::table('payment_accounts')->where('branch_id', $branchId)->delete();
        DB::table('customers')->where('branch_id', $branchId)->delete();
        DB::table('report_exports')->where('scope_type', 'branch')->where('scope_id', $branchId)->delete();

        DB::table('branch_users')->where('branch_id', $branchId)->delete();
        DB::table('settings')->where('scope_type', 'branch')->where('scope_id', $branchId)->delete();
        Branch::withTrashed()->where('id', $branchId)->forceDelete();
    }

    private function wipeBranch(Branch $branch): void
    {
        $branchId = $branch->id;

        $pageIds = DB::table('cms_pages')->where('slug', self::CMS_SLUG)->pluck('id');
        DB::table('cms_page_versions')->whereIn('cms_page_id', $pageIds)->delete();
        DB::table('cms_pages')->whereIn('id', $pageIds)->delete();

        $demoReservationIds = DB::table('reservations')
            ->where('branch_id', $branchId)
            ->where(function ($q) {
                $q->whereIn('customer_email', ['online@example.com', 'expiring@example.com'])
                    ->orWhere('customer_name', 'like', 'Demo %')
                    ->orWhere('reservation_number', 'like', 'RES-DEMO-%')
                    ->orWhere('idempotency_key', 'like', 'demo-%');
            })
            ->pluck('id');
        if ($demoReservationIds->isNotEmpty()) {
            DB::table('reservation_payments')->whereIn('reservation_id', $demoReservationIds)->delete();
            DB::table('reservation_notification_deliveries')->whereIn('reservation_id', $demoReservationIds)->delete();
            DB::table('reservations')->whereIn('id', $demoReservationIds)->delete();
        }

        $demoTaskIds = DB::table('tasks')
            ->where('branch_id', $branchId)
            ->where(function ($q) {
                $q->where('title', 'like', 'Demo:%')
                    ->orWhere('description', 'like', 'Demo %');
            })
            ->pluck('id');
        if ($demoTaskIds->isNotEmpty()) {
            DB::table('notification_deliveries')->whereIn('task_id', $demoTaskIds)->delete();
            DB::table('task_completions')->whereIn('task_id', $demoTaskIds)->delete();
            DB::table('task_events')->whereIn('task_id', $demoTaskIds)->delete();
            DB::table('tasks')->whereIn('id', $demoTaskIds)->delete();
        }
        DB::table('notification_preferences')->where('branch_id', $branchId)->where('event_type', 'like', 'demo%')->delete();

        $demoAssetIds = DB::table('assets')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('name', 'like', 'Demo %')->orWhere('source_type', 'demo');
        })->pluck('id');
        if ($demoAssetIds->isNotEmpty()) {
            DB::table('asset_maintenances')->whereIn('asset_id', $demoAssetIds)->delete();
            DB::table('assets')->whereIn('id', $demoAssetIds)->delete();
        }

        $demoStocktakeIds = DB::table('stocktakes')->where('branch_id', $branchId)->where('reason', self::STOCKTAKE_REASON)->pluck('id');
        if ($demoStocktakeIds->isNotEmpty()) {
            DB::table('stocktake_lines')->whereIn('stocktake_id', $demoStocktakeIds)->delete();
            DB::table('stocktakes')->whereIn('id', $demoStocktakeIds)->delete();
        }

        $demoJobIds = DB::table('service_jobs')->where('branch_id', $branchId)->where('complaint', 'like', 'Demo:%')->pluck('id');
        if ($demoJobIds->isNotEmpty()) {
            DB::table('job_part_lines')->whereIn('job_id', $demoJobIds)->delete();
            DB::table('job_labour_lines')->whereIn('job_id', $demoJobIds)->delete();
            DB::table('service_jobs')->whereIn('id', $demoJobIds)->delete();
        }
        DB::table('workshop_services')->where('branch_id', $branchId)->where('code', 'DEMO-SERVICE')->delete();

        DB::table('loyalty_qualifications')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('last_event_key', 'like', 'demo-%')->orWhere('source', 'demo');
        })->delete();
        DB::table('loyalty_sale_events')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('event_key', 'like', 'demo-%')->orWhere('source_ref', 'like', 'DEMO-%')->orWhere('source', 'demo');
        })->delete();
        $hasRealLoyalty = DB::table('loyalty_sale_events')->where('branch_id', $branchId)->exists()
            || DB::table('loyalty_qualifications')->where('branch_id', $branchId)->exists();
        if (! $hasRealLoyalty) {
            DB::table('loyalty_configs')->where('branch_id', $branchId)->delete();
        }

        DB::table('stock_transfers')->where(function ($q) use ($branchId) {
            $q->where('source_branch_id', $branchId)->orWhere('destination_branch_id', $branchId);
        })->where('reason', 'like', 'Demo %')->delete();

        $demoPayslipIds = DB::table('payslips')->where('branch_id', $branchId)
            ->whereIn('payroll_run_id', DB::table('payroll_runs')->where('branch_id', $branchId)->pluck('id'))
            ->whereIn('employee_id', DB::table('employees')->where('branch_id', $branchId)->where('employee_number', 'like', 'DEMO-EMP-%')->pluck('id'))
            ->pluck('id');
        DB::table('payslip_lines')->whereIn('payslip_id', $demoPayslipIds)->delete();
        DB::table('payroll_payments')->where('branch_id', $branchId)->where('idempotency_key', 'like', 'demo-payroll-payment:%')->delete();
        DB::table('payroll_accruals')->where('branch_id', $branchId)->whereIn('payslip_id', $demoPayslipIds)->delete();
        DB::table('payslips')->whereIn('id', $demoPayslipIds)->delete();
        // only delete runs/periods when no non-demo payslips remain
        $nonDemoPayslipExists = DB::table('payslips')->where('branch_id', $branchId)->exists();
        if (! $nonDemoPayslipExists) {
            DB::table('payroll_payments')->where('branch_id', $branchId)->where('reference', 'like', 'DEMO-%')->delete();
            DB::table('payroll_accruals')->where('branch_id', $branchId)->delete();
            DB::table('payroll_adjustments')->whereIn('payroll_run_id', DB::table('payroll_runs')->where('branch_id', $branchId)->pluck('id'))->delete();
            $runIds = DB::table('payroll_runs')->where('branch_id', $branchId)->pluck('id');
            DB::table('payroll_runs')->where('branch_id', $branchId)->delete();
            DB::table('payroll_periods')->where('branch_id', $branchId)->delete();
            // remove demo-seeded payroll accrual expenses left by removed demo runs (no real payroll remains)
            DB::table('expenses')->where('branch_id', $branchId)
                ->where('category', 'Payroll')
                ->where('description', 'like', 'Payroll accrual run %')
                ->delete();
        }

        $demoEmployeeIds = DB::table('employees')->where('branch_id', $branchId)->where('employee_number', 'like', 'DEMO-EMP-%')->pluck('id');
        if ($demoEmployeeIds->isNotEmpty()) {
            DB::table('loan_repayments')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('employee_loans')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('employee_pay_components')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('employee_salary_assignments')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('hr_attachments')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('disciplinary_records')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('leave_requests')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('attendance_records')->where('branch_id', $branchId)->whereIn('employee_id', $demoEmployeeIds)->delete();
            DB::table('employees')->whereIn('id', $demoEmployeeIds)->delete();
        }
        DB::table('salary_grades')->where('branch_id', $branchId)->where('code', 'DEMO-MONTHLY')->delete();
        DB::table('leave_types')->where('branch_id', $branchId)->where('code', 'DEMO-ANNUAL')->delete();
        DB::table('payroll_statutory_rules')->where('branch_id', $branchId)->where('code', 'DEMO-PAYE')->delete();

        $demoCustomerIds = DB::table('customers')->where('branch_id', $branchId)->whereIn('phone', ['+263771234567', '+263779876543', '+263772345678', '+263771111111', '+263771000001'])->pluck('id');
        $demoProductIds = DB::table('products')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('sku', 'like', 'BP-%')->orWhere('sku', 'like', 'OF-%')->orWhere('sku', 'like', 'SP-%')
                ->orWhere('sku', 'like', 'AF-%')->orWhere('sku', 'like', 'SA-%')->orWhere('sku', 'like', 'BR-%')
                ->orWhere('sku', 'like', 'CL-%')->orWhere('sku', 'like', 'BT-%')->orWhere('sku', 'like', 'LB-%')
                ->orWhere('sku', 'like', 'DEMO-%');
        })->pluck('id');

        $demoSaleIds = DB::table('sales')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('idempotency_key', 'like', 'demo-sale:%')->orWhere('idempotency_key', 'like', 'demo-%');
        })->pluck('id');
        $demoReturnIds = DB::table('sale_returns')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('idempotency_key', 'like', 'demo-return:%')->orWhere('reason', 'like', 'Demo:%');
        })->pluck('id');
        if ($demoReturnIds->isNotEmpty()) {
            DB::table('payments')->whereIn('return_id', $demoReturnIds)->delete();
            DB::table('receipts')->whereIn('sale_return_id', $demoReturnIds)->delete();
            DB::table('sale_return_items')->whereIn('sale_return_id', $demoReturnIds)->delete();
            DB::table('sale_returns')->whereIn('id', $demoReturnIds)->delete();
        }
        if ($demoSaleIds->isNotEmpty()) {
            $returnIdsForSales = DB::table('sale_returns')->whereIn('original_sale_id', $demoSaleIds)->pluck('id');
            if ($returnIdsForSales->isNotEmpty()) {
                DB::table('payments')->whereIn('return_id', $returnIdsForSales)->delete();
                DB::table('receipts')->whereIn('sale_return_id', $returnIdsForSales)->delete();
                DB::table('sale_return_items')->whereIn('sale_return_id', $returnIdsForSales)->delete();
                DB::table('sale_returns')->whereIn('id', $returnIdsForSales)->delete();
            }
            DB::table('loyalty_sale_events')->whereIn('sale_id', $demoSaleIds)->delete();
            DB::table('payments')->whereIn('sale_id', $demoSaleIds)->delete();
            DB::table('receipts')->whereIn('sale_id', $demoSaleIds)->delete();
            DB::table('sale_items')->whereIn('sale_id', $demoSaleIds)->delete();
            DB::table('service_jobs')->whereIn('sale_id', $demoSaleIds)->update(['sale_id' => null]);
            DB::table('sales')->whereIn('id', $demoSaleIds)->delete();
        }
        // demo payments/movements by markers (covers any not tied to demo sales)
        DB::table('payments')->where('branch_id', $branchId)->where(function ($q) {
            $q->where('reference', 'like', 'DEMO-%')->orWhere('idempotency_key', 'like', 'demo-%');
        })->delete();

        DB::table('sync_operations')->where('branch_id', $branchId)->where('idempotency_key', 'like', 'demo-sync:%')->delete();

        DB::table('supplier_bill_payments')->where('branch_id', $branchId)->where('reference', 'like', 'DEMO-%')->delete();
        DB::table('supplier_bills')->where('branch_id', $branchId)->where('bill_number', 'like', 'DEMO-%')->delete();
        DB::table('expenses')->where('branch_id', $branchId)->where('description', 'like', 'Demo %')->delete();
        $demoMovementIds = DB::table('money_movements')->where('branch_id', $branchId)->where(function ($q) use ($demoSaleIds, $demoReturnIds) {
            $q->where('source', 'demo')
                ->orWhere('reference', 'like', 'DEMO-%')
                ->orWhere('idempotency_key', 'like', 'demo-%');
            if ($demoSaleIds->isNotEmpty()) {
                $q->orWhere(function ($q2) use ($demoSaleIds) {
                    $q2->where('source', 'sale_payment')->whereIn('source_id', $demoSaleIds);
                })->orWhere(function ($q2) use ($demoSaleIds) {
                    $q2->where('movement_type', 'sale_void_refund')->whereIn('source_id', $demoSaleIds);
                });
            }
            if ($demoReturnIds->isNotEmpty()) {
                $q->orWhere(function ($q2) use ($demoReturnIds) {
                    $q2->where('movement_type', 'sale_return_refund')->whereIn('source_id', $demoReturnIds);
                });
            }
        })->pluck('id');
        if ($demoMovementIds->isNotEmpty()) {
            DB::table('money_movements')->whereIn('reverses_movement_id', $demoMovementIds)->update(['reverses_movement_id' => null]);
            DB::table('money_movements')->whereIn('related_movement_id', $demoMovementIds)->update(['related_movement_id' => null]);
            DB::table('money_movements')->whereIn('id', $demoMovementIds)->delete();
        }

        $demoMovementIds = DB::table('stock_movements')->where('branch_id', $branchId)->where(function ($q) use ($demoProductIds) {
            $q->where('reason', 'like', 'Demo %')
                ->orWhere('idempotency_key', 'like', 'demo-%')
                ->orWhereIn('product_id', $demoProductIds);
        })->pluck('id');
        if ($demoMovementIds->isNotEmpty()) {
            DB::table('stock_transfers')->whereIn('source_movement_id', $demoMovementIds)->update(['source_movement_id' => null]);
            DB::table('stock_transfers')->whereIn('destination_movement_id', $demoMovementIds)->update(['destination_movement_id' => null]);
            DB::table('stock_transfers')->whereIn('cancellation_movement_id', $demoMovementIds)->update(['cancellation_movement_id' => null]);
            DB::table('job_part_lines')->whereIn('stock_movement_id', $demoMovementIds)->update(['stock_movement_id' => null]);
            DB::table('stock_movements')->whereIn('reverses_movement_id', $demoMovementIds)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $demoMovementIds)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $demoMovementIds)->delete();
        }
        // also detach/delete any remaining movements for demo products before product delete
        $remainingDemoProductMovements = DB::table('stock_movements')->where('branch_id', $branchId)->whereIn('product_id', $demoProductIds)->pluck('id');
        if ($remainingDemoProductMovements->isNotEmpty()) {
            DB::table('job_part_lines')->whereIn('stock_movement_id', $remainingDemoProductMovements)->update(['stock_movement_id' => null]);
            DB::table('stock_movements')->whereIn('reverses_movement_id', $remainingDemoProductMovements)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $remainingDemoProductMovements)->update(['reverses_movement_id' => null]);
            DB::table('stock_movements')->whereIn('id', $remainingDemoProductMovements)->delete();
        }

        $demoReservationIds = DB::table('reservations')->where('branch_id', $branchId)
            ->where(function($q) use ($demoProductIds){ $q->whereIn('product_id', $demoProductIds)->orWhere('email','like','%example.com')->orWhere('name','like','Demo %')->orWhere('idempotency_key','like','demo-%'); })
            ->pluck('id');
        if ($demoReservationIds->isNotEmpty()) {
            DB::table('reservation_payments')->whereIn('reservation_id', $demoReservationIds)->delete();
            DB::table('reservation_notification_deliveries')->whereIn('reservation_id', $demoReservationIds)->delete();
        }
        $demoStocktakeIds = DB::table('stocktakes')->where('branch_id', $branchId)->where('reason', self::STOCKTAKE_REASON)->pluck('id');
        if ($demoStocktakeIds->isNotEmpty()) {
            DB::table('stocktake_lines')->whereIn('stocktake_id', $demoStocktakeIds)->delete();
            DB::table('stocktakes')->whereIn('id', $demoStocktakeIds)->delete();
        }
        $nonDemoSaleIds = DB::table('sales')->where('branch_id', $branchId)->whereNotIn('id', $demoSaleIds)->pluck('id');
        $protectedProductIds = collect()
            ->merge(DB::table('sale_items')->whereIn('sale_id', $nonDemoSaleIds)->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('sale_return_items')->where('branch_id', $branchId)->whereNotIn('sale_return_id', $demoReturnIds)->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('job_part_lines')->whereIn('job_id', DB::table('service_jobs')->where('branch_id', $branchId)->where('complaint', 'not like', 'Demo:%')->pluck('id'))->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('customer_requests')->where('branch_id', $branchId)->where('is_demo', false)->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('reservations')->where('branch_id', $branchId)->whereNotIn('id', $demoReservationIds)->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('stock_transfers')->where(function ($q) use ($branchId) { $q->where('source_branch_id', $branchId)->orWhere('destination_branch_id', $branchId); })->where('reason', 'not like', 'Demo %')->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('stock_transfers')->where(function ($q) use ($branchId) { $q->where('source_branch_id', $branchId)->orWhere('destination_branch_id', $branchId); })->where('reason', 'not like', 'Demo %')->whereNotNull('destination_product_id')->pluck('destination_product_id'))
            ->merge(DB::table('stock_movements')->where('branch_id', $branchId)->whereNotIn('id', $demoMovementIds)->whereNotIn('id', $remainingDemoProductMovements)->whereNotNull('product_id')->pluck('product_id'))
            ->merge(DB::table('stocktake_lines')->where('branch_id', $branchId)->whereNotIn('stocktake_id', $demoStocktakeIds)->whereNotNull('product_id')->pluck('product_id'))
            ->unique()->all();
        $deletableProductIds = collect($demoProductIds)->diff($protectedProductIds)->values();

        // remove demo-marked transfers that reference deletable products (safety; real transfers protected above)
        if ($deletableProductIds->isNotEmpty()) {
            DB::table('stock_transfers')->where(function ($q) use ($branchId) {
                $q->where('source_branch_id', $branchId)->orWhere('destination_branch_id', $branchId);
            })->where('reason', 'like', 'Demo %')->where(function ($q) use ($deletableProductIds) {
                $q->whereIn('product_id', $deletableProductIds)->orWhereIn('destination_product_id', $deletableProductIds);
            })->delete();
        }

        DB::table('stocktake_lines')->whereIn('product_id', $deletableProductIds)->whereIn('stocktake_id', $demoStocktakeIds)->delete();
        DB::table('job_part_lines')->whereIn('job_id', $demoJobIds)->delete();
        DB::table('reservations')->whereIn('id', $demoReservationIds)->delete();
        DB::table('product_fitments')->where('branch_id', $branchId)->whereIn('product_id', $deletableProductIds)->delete();
        DB::table('product_oem_refs')->where('branch_id', $branchId)->whereIn('product_id', $deletableProductIds)->delete();
        DB::table('product_units')->where('branch_id', $branchId)->whereIn('product_id', $deletableProductIds)->delete();
        DB::table('stock_levels')->where('branch_id', $branchId)->whereIn('product_id', $deletableProductIds)->delete();
        $stillReferenced = collect();
        if ($deletableProductIds->isNotEmpty()) {
            $stillReferenced = $stillReferenced
                ->merge(DB::table('sale_items')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('sale_return_items')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('stock_movements')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('job_part_lines')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('reservations')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('customer_requests')->whereIn('product_id', $deletableProductIds)->where('is_demo', false)->pluck('product_id'))
                ->merge(DB::table('stocktake_lines')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('stock_transfers')->whereIn('product_id', $deletableProductIds)->pluck('product_id'))
                ->merge(DB::table('stock_transfers')->whereIn('destination_product_id', $deletableProductIds)->pluck('destination_product_id'))
                ->unique();
            $deletableProductIds = collect($deletableProductIds)->diff($stillReferenced)->values();
        }
        if ($deletableProductIds->isNotEmpty()) {
            DB::table('products')->where('branch_id', $branchId)->whereIn('id', $deletableProductIds)->delete();
        }

        // remove demo categories/units only when unreferenced by remaining products.
        $usedCategoryIds = DB::table('products')->where('branch_id', $branchId)->whereNotNull('category_id')->pluck('category_id');
        DB::table('categories')->where('branch_id', $branchId)
            ->where(function ($q) {
                $q->whereIn('name', ['Engine Parts','Brakes','Suspension','Filters','Electrical','Transmission','Batteries','Lubricants'])
                    ->orWhere('name', 'like', 'Demo %');
            })->whereNotIn('id', $usedCategoryIds)->delete();
        $usedUnitIds = DB::table('products')->where('branch_id', $branchId)->pluck('base_unit_id')
            ->merge(DB::table('product_units')->where('branch_id', $branchId)->pluck('unit_id'))
            ->merge(DB::table('sale_items')->where('branch_id', $branchId)->pluck('unit_id'))
            ->merge(DB::table('stock_movements')->where('branch_id', $branchId)->pluck('unit_id'));
        DB::table('units')->where('branch_id', $branchId)
            ->where(function ($q) {
                $q->whereIn('code', ['PCS','SET','BOX'])->orWhere('name', 'like', 'Demo %');
            })->whereNotIn('id', $usedUnitIds)->delete();

        DB::table('customer_requests')->where('branch_id', $branchId)->where('is_demo', true)->delete();
        // remove demo loyalty rows for demo customers (demo-marked) before customer deletion
        DB::table('loyalty_qualifications')->where('branch_id', $branchId)->whereIn('customer_id', $demoCustomerIds)->delete();
        DB::table('loyalty_sale_events')->where('branch_id', $branchId)->whereIn('customer_id', $demoCustomerIds)->delete();
        // only delete demo customers that have no remaining real (non-demo) references
        $remainingCustomerIds = collect()
            ->merge(DB::table('sales')->where('branch_id', $branchId)->whereNotNull('customer_id')->pluck('customer_id'))
            ->merge(DB::table('customer_requests')->where('branch_id', $branchId)->whereNotNull('customer_id')->where('is_demo', false)->pluck('customer_id'))
            ->merge(DB::table('service_jobs')->where('branch_id', $branchId)->whereNotNull('customer_id')->where('complaint', 'not like', 'Demo:%')->pluck('customer_id'))
            ->merge(DB::table('loyalty_qualifications')->where('branch_id', $branchId)->whereNotNull('customer_id')->pluck('customer_id'))
            ->merge(DB::table('loyalty_sale_events')->where('branch_id', $branchId)->whereNotNull('customer_id')->pluck('customer_id'));
        if (\Illuminate\Support\Facades\Schema::hasTable('customer_deposits')) {
            $remainingCustomerIds = $remainingCustomerIds
                ->merge(DB::table('customer_deposits')->where('branch_id', $branchId)->whereNotNull('customer_id')->pluck('customer_id'));
        }
        $remainingCustomerIds = $remainingCustomerIds->unique()->all();
        // detach demo customers only from demo-marked records that are being removed; keep real links intact
        DB::table('sales')->where('branch_id', $branchId)->whereIn('customer_id', $demoCustomerIds)->whereIn('id', $demoSaleIds)->update(['customer_id' => null]);
        DB::table('customer_requests')->where('branch_id', $branchId)->whereIn('customer_id', $demoCustomerIds)->where('is_demo', true)->update(['customer_id' => null]);
        // demo jobs are deleted above; non-demo jobs keep their customer (and we will not delete that customer)
        DB::table('customers')->where('branch_id', $branchId)
            ->where(function ($q) use ($demoCustomerIds) {
                $q->whereIn('id', $demoCustomerIds)->orWhere('name', 'like', 'Demo %');
            })->whereNotIn('id', $remainingCustomerIds)->delete();

        $demoAccountIds = DB::table('payment_accounts')
            ->where('branch_id', $branchId)
            ->where('is_demo', true)
            ->pluck('id');
        if ($demoAccountIds->isNotEmpty()) {
            DB::table('expenses')->whereIn('payment_account_id', $demoAccountIds)->where('description', 'like', 'Demo %')->update(['payment_account_id' => null]);
            DB::table('supplier_bill_payments')->whereIn('payment_account_id', $demoAccountIds)->where('reference', 'like', 'DEMO-%')->delete();
            DB::table('payroll_payments')->whereIn('payment_account_id', $demoAccountIds)->where(function ($q) { $q->where('reference', 'like', 'DEMO-%')->orWhere('idempotency_key', 'like', 'demo-%'); })->delete();
            $referenced = DB::table('money_movements')->whereIn('payment_account_id', $demoAccountIds)->pluck('payment_account_id')
                ->merge(DB::table('expenses')->whereIn('payment_account_id', $demoAccountIds)->pluck('payment_account_id'))
                ->merge(DB::table('supplier_bill_payments')->whereIn('payment_account_id', $demoAccountIds)->pluck('payment_account_id'))
                ->merge(DB::table('payroll_payments')->whereIn('payment_account_id', $demoAccountIds)->pluck('payment_account_id'))
                ->unique()->all();
            $deletableAccounts = collect($demoAccountIds)->diff($referenced)->values();
            if ($deletableAccounts->isNotEmpty()) {
                DB::table('payment_accounts')->whereIn('id', $deletableAccounts)->delete();
            }
        }

        $demoUserIds = User::whereIn('email', array_values($this->demoEmails($branch)))->pluck('id');
        DB::table('report_exports')->whereIn('created_by', $demoUserIds)->delete();
        // remove only demo-set settings (registration_notes is demo-authored; do not touch other real settings)
        DB::table('settings')->where('scope_type', 'branch')->where('scope_id', $branchId)
            ->where('key', 'registration_notes')->delete();
        DB::table('branch_users')->where('branch_id', $branchId)->whereIn('user_id', $demoUserIds)->delete();
        User::whereIn('id', $demoUserIds)
            ->where('is_platform_admin', false)
            ->doesntHave('branchMemberships')
            ->delete();

        $this->deleteDemoDestinationBranch($branch);
    }
}
