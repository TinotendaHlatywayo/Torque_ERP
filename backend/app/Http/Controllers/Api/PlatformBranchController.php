<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\BranchUser;
use App\Models\Platform;
use App\Models\User;
use App\Models\Product;
use App\Models\Reservation;
use App\Models\Sale;
use App\Models\Customer;
use App\Models\StockLevel;
use App\Support\AuditLogger;
use App\Support\Roles;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PlatformBranchController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');

        $branches = Branch::query()
            ->with(['platform:id,name', 'approver:id,name', 'suspender:id,name'])
            ->withCount([
                'memberships as users_count',
                'memberships as active_users_count' => fn ($q) => $q->where('is_active', true),
            ])
            ->where('code', 'not like', 'DEMO-DST-%')
            ->when(is_string($status) && $status !== '', fn ($query) => $query->where('status', $status))
            ->orderBy('name')
            ->get();

        $branchIds = $branches->pluck('id')->all();
        $productCounts = Product::query()
            ->selectRaw('branch_id, count(*) as total, sum(case when is_active = 1 then 1 else 0 end) as active_total')
            ->whereIn('branch_id', $branchIds)
            ->groupBy('branch_id')
            ->get()
            ->keyBy('branch_id');

        return response()->json([
            'data' => $branches->map(fn (Branch $branch) => $this->payload($branch, $productCounts->get($branch->id)))->all(),
        ]);
    }

    public function show(Branch $branch): JsonResponse
    {
        $branch->load(['platform:id,name', 'approver:id,name', 'suspender:id,name', 'memberships.user']);
        $productCounts = Product::query()
            ->selectRaw('branch_id, count(*) as total, sum(case when is_active = 1 then 1 else 0 end) as active_total')
            ->where('branch_id', $branch->id)
            ->groupBy('branch_id')
            ->first();

        $users = $branch->memberships->map(function ($m) {
            return [
                'id' => $m->id,
                'user_id' => $m->user_id,
                'name' => $m->user?->name,
                'email' => $m->user?->email,
                'role' => $m->role,
                'is_active' => (bool) $m->is_active,
                'last_login_at' => $m->user?->last_login_at?->toIso8601String(),
                'created_at' => $m->created_at?->toIso8601String(),
            ];
        })->values()->all();

        $salesCount = Sale::where('branch_id', $branch->id)->count();
        $customersCount = Customer::where('branch_id', $branch->id)->count();
        $pendingReservations = Reservation::where('branch_id', $branch->id)->where('status', 'pending')->count();
        $stockValue = (int) (StockLevel::query()
            ->join('products', 'products.id', '=', 'stock_levels.product_id')
            ->where('stock_levels.branch_id', $branch->id)
            ->selectRaw('COALESCE(SUM(stock_levels.quantity * COALESCE(products.cost_minor, 0)),0) as v')
            ->value('v') ?? 0);

        $lastSale = Sale::where('branch_id', $branch->id)->latest('created_at')->first();

        return response()->json([
            'data' => $this->payload($branch, $productCounts),
            'details' => [
                'users' => $users,
                'stats' => [
                    'products_total' => (int) ($productCounts->total ?? 0),
                    'products_active' => (int) ($productCounts->active_total ?? 0),
                    'sales_count' => $salesCount,
                    'customers_count' => $customersCount,
                    'pending_reservations' => $pendingReservations,
                    'inventory_value_minor' => $stockValue,
                    'last_sale_at' => $lastSale?->created_at?->toIso8601String(),
                ],
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'platform_id' => ['required', 'string'],
            'name' => ['required', 'string', 'max:180'],
            'code' => ['required', 'string', 'max:40', 'unique:branches,code'],
            'slug' => ['required', 'string', 'max:80', 'unique:branches,slug'],
            'host' => ['nullable', 'string', 'max:180', 'unique:branches,host'],
            'timezone' => ['required', 'string', 'max:64'],
            'currency_code' => ['required', 'string', 'size:3'],
            'registration_notes' => ['nullable', 'string', 'max:1000'],
            'admin_name' => ['nullable', 'string', 'max:120'],
            'admin_email' => ['nullable', 'email', 'max:190'],
            'admin_password' => ['nullable', 'string', 'min:6', 'max:120'],
        ]);

        $platform = Platform::findOrFail($data['platform_id']);

        $branch = $platform->branches()->create([
            'name' => $data['name'],
            'code' => strtoupper($data['code']),
            'slug' => $data['slug'],
            'host' => $data['host'] ?? null,
            'timezone' => $data['timezone'],
            'currency_code' => strtoupper($data['currency_code']),
            'status' => Branch::STATUS_PENDING,
            'settings' => isset($data['registration_notes']) ? ['registration_notes' => $data['registration_notes']] : null,
        ]);

        $adminPayload = null;
        $adminEmail = trim((string) ($data['admin_email'] ?? ''));
        if ($adminEmail !== '') {
            $password = (string) ($data['admin_password'] ?? '');
            $generated = false;
            if ($password === '') {
                $password = Str::password(12);
                $generated = true;
            }
            $adminName = trim((string) ($data['admin_name'] ?? '')) ?: ('Branch Administrator - '.$branch->name);
            $user = User::firstOrCreate(
                ['email' => $adminEmail],
                [
                    'name' => $adminName,
                    'password' => Hash::make($password),
                    'is_active' => true,
                    'is_platform_admin' => false,
                ]
            );
            if ($user->wasRecentlyCreated === false) {
                $user->forceFill(['name' => $adminName, 'is_active' => true])->save();
                if (($data['admin_password'] ?? '') !== '') {
                    $user->forceFill(['password' => Hash::make($password)])->save();
                }
            }
            BranchUser::updateOrCreate(
                ['branch_id' => $branch->id, 'user_id' => $user->id],
                ['role' => Roles::ADMIN, 'is_active' => true]
            );
            $adminPayload = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'temporary_password' => $generated ? $password : null,
            ];
        }

        return response()->json(['data' => $this->payload($branch), 'admin' => $adminPayload], 201);
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'code' => ['required', 'string', 'max:40', Rule::unique('branches', 'code')->ignore($branch->id)],
            'slug' => ['required', 'string', 'max:80', Rule::unique('branches', 'slug')->ignore($branch->id)],
            'host' => ['nullable', 'string', 'max:180', Rule::unique('branches', 'host')->ignore($branch->id)],
            'timezone' => ['required', 'string', 'max:64'],
            'currency_code' => ['required', 'string', 'size:3'],
            'registration_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $before = [
            'name' => $branch->name,
            'code' => $branch->code,
            'slug' => $branch->slug,
            'host' => $branch->host,
            'timezone' => $branch->timezone,
            'currency_code' => $branch->currency_code,
            'registration_notes' => is_array($branch->settings) ? ($branch->settings['registration_notes'] ?? null) : null,
        ];

        $settings = is_array($branch->settings) ? $branch->settings : [];
        if (array_key_exists('registration_notes', $data)) {
            $settings['registration_notes'] = $data['registration_notes'];
        } else {
            unset($settings['registration_notes']);
        }

        $branch->update([
            'name' => $data['name'],
            'code' => strtoupper($data['code']),
            'slug' => $data['slug'],
            'host' => $data['host'] ?: null,
            'timezone' => $data['timezone'],
            'currency_code' => strtoupper($data['currency_code']),
            'settings' => $settings === [] ? null : $settings,
        ]);

        $this->audit->log(
            'platform.branch.updated',
            $branch,
            $before,
            [
                'name' => $branch->name,
                'code' => $branch->code,
                'slug' => $branch->slug,
                'host' => $branch->host,
                'timezone' => $branch->timezone,
                'currency_code' => $branch->currency_code,
                'registration_notes' => is_array($branch->settings) ? ($branch->settings['registration_notes'] ?? null) : null,
            ],
            null,
            $request->user(),
        );

        return response()->json(['data' => $this->payload($branch->refresh())]);
    }

    public function approve(Request $request, Branch $branch): JsonResponse
    {
        if ($branch->status !== Branch::STATUS_PENDING) {
            return response()->json(['message' => 'Only pending branches can be approved.'], 422);
        }

        $branch->update([
            'status' => Branch::STATUS_ACTIVE,
            'approved_at' => now(),
            'approved_by' => $request->user()->id,
        ]);

        return response()->json(['data' => $this->payload($branch->refresh())]);
    }

    public function suspend(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        if ($branch->status === Branch::STATUS_ARCHIVED) {
            return response()->json(['message' => 'Archived branches cannot be suspended.'], 422);
        }

        $branch->update([
            'status' => Branch::STATUS_SUSPENDED,
            'suspended_at' => now(),
            'suspended_by' => $request->user()->id,
            'suspension_reason' => $data['reason'],
        ]);

        return response()->json(['data' => $this->payload($branch->refresh())]);
    }

    public function activate(Request $request, Branch $branch): JsonResponse
    {
        if (! in_array($branch->status, [Branch::STATUS_SUSPENDED, Branch::STATUS_PENDING], true)) {
            return response()->json(['message' => 'Only pending or suspended branches can be activated.'], 422);
        }

        $branch->update([
            'status' => Branch::STATUS_ACTIVE,
            'suspended_at' => null,
            'suspended_by' => null,
            'suspension_reason' => null,
            'approved_at' => $branch->approved_at ?? now(),
            'approved_by' => $branch->approved_by ?? $request->user()->id,
        ]);

        return response()->json(['data' => $this->payload($branch->refresh())]);
    }

    public function archive(Request $request, Branch $branch): JsonResponse
    {
        $branch->update([
            'status' => Branch::STATUS_ARCHIVED,
            'archived_at' => now(),
        ]);

        $branch->delete();

        return response()->json(['data' => $this->payload($branch->refresh())]);
    }

    private function payload(Branch $branch, $productCounts = null): array
    {
        return [
            'id' => $branch->id,
            'platform_id' => $branch->platform_id,
            'platform' => $branch->platform?->name,
            'name' => $branch->name,
            'code' => $branch->code,
            'slug' => $branch->slug,
            'status' => $branch->status,
            'host' => $branch->host,
            'timezone' => $branch->timezone,
            'currency_code' => $branch->currency_code,
            'approved_at' => $branch->approved_at?->toIso8601String(),
            'approved_by' => $branch->approver?->name,
            'suspended_at' => $branch->suspended_at?->toIso8601String(),
            'suspended_by' => $branch->suspender?->name,
            'suspension_reason' => $branch->suspension_reason,
            'registration_notes' => is_array($branch->settings) ? ($branch->settings['registration_notes'] ?? null) : null,
            'archived_at' => $branch->archived_at?->toIso8601String(),
            'demo_seeded' => $branch->demo_seeded_at !== null,
            'demo_seeded_at' => $branch->demo_seeded_at?->toIso8601String(),
            'created_at' => $branch->created_at?->toIso8601String(),
            'users_count' => (int) ($branch->users_count ?? $branch->memberships()->count()),
            'active_users_count' => (int) ($branch->active_users_count ?? $branch->memberships()->where('is_active', true)->count()),
            'products_count' => (int) ($productCounts->total ?? 0),
            'active_products_count' => (int) ($productCounts->active_total ?? 0),
        ];
    }
}
