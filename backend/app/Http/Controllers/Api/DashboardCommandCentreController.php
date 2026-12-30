<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Support\DashboardCommandCentreService;
use App\Support\Permissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class DashboardCommandCentreController extends Controller
{
    private const PERMISSION_MAP = [
        Permissions::BRANCH_TASKS_VIEW,
        Permissions::BRANCH_RESERVATIONS_VIEW,
        Permissions::BRANCH_INVENTORY_VIEW,
        Permissions::BRANCH_FINANCE_VIEW,
        Permissions::BRANCH_JOBS_VIEW,
        Permissions::BRANCH_PAYROLL_VIEW,
        Permissions::BRANCH_ASSETS_VIEW,
        Permissions::BRANCH_LOYALTY_VIEW,
        Permissions::BRANCH_CUSTOMERS_VIEW,
        Permissions::BRANCH_TRANSFERS_VIEW,
        Permissions::BRANCH_HR_VIEW,
        Permissions::BRANCH_SALES_VIEW,
    ];

    public function __construct(
        private readonly DashboardCommandCentreService $service,
    ) {}

    public function overview(Request $request, Branch $branch): JsonResponse
    {
        $permissions = $this->permissions($request);

        if (! $permissions[Permissions::BRANCH_INVENTORY_VIEW] && ! $permissions[Permissions::BRANCH_FINANCE_VIEW] && ! $permissions[Permissions::BRANCH_SALES_VIEW]) {
            throw new AccessDeniedHttpException('You do not have permission to view the dashboard.');
        }

        return response()->json([
            'data' => $this->service->overview($branch, $permissions),
        ]);
    }

    public function sales(Request $request, Branch $branch): JsonResponse
    {
        $permissions = $this->permissions($request);

        if (! $permissions[Permissions::BRANCH_SALES_VIEW] && ! $permissions[Permissions::BRANCH_FINANCE_VIEW] && ! $permissions[Permissions::BRANCH_INVENTORY_VIEW]) {
            throw new AccessDeniedHttpException('You do not have permission to view sales analytics.');
        }

        $validated = $request->validate([
            'days' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'limit' => ['sometimes', 'integer', 'min:5', 'max:20'],
        ]);

        return response()->json([
            'data' => $this->service->sales($branch, (int) ($validated['days'] ?? 30), (int) ($validated['limit'] ?? 15), $permissions),
        ]);
    }

    public function inventory(Request $request, Branch $branch): JsonResponse
    {
        $permissions = $this->permissions($request);

        if (! $permissions[Permissions::BRANCH_INVENTORY_VIEW] && ! $permissions[Permissions::BRANCH_SALES_VIEW] && ! $permissions[Permissions::BRANCH_FINANCE_VIEW]) {
            throw new AccessDeniedHttpException('You do not have permission to view inventory analytics.');
        }

        return response()->json([
            'data' => $this->service->inventory($branch, $permissions),
        ]);
    }

    /**
     * @return array<string, bool>
     */
    private function permissions(Request $request): array
    {
        $membership = $request->attributes->get('branch_user');

        $permissions = [];

        foreach (self::PERMISSION_MAP as $permission) {
            $permissions[$permission] = $membership?->hasPermission($permission) ?? false;
        }

        return $permissions;
    }
}
