<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\RoleCatalogue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class MeController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'password' => ['sometimes', 'string', 'min:6'],
        ]);

        if (isset($data['name'])) {
            $user->name = $data['name'];
        }
        if (isset($data['email'])) {
            $user->email = $data['email'];
        }
        if (! empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_active' => $user->is_active,
                'is_platform_admin' => $user->is_platform_admin,
            ],
        ]);
    }

    public function __invoke(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $memberships = $user->activeBranchMemberships()
            ->with('branch')
            ->orderBy('created_at')
            ->get()
            ->filter(fn ($membership) => $membership->branch !== null && ! str_starts_with($membership->branch->code, 'DEMO-DST-'));

        $impersonatorId = $request->hasSession() ? $request->session()->get('platform.impersonator_id') : null;
        $impersonatedBranchId = $request->hasSession() ? $request->session()->get('platform.impersonated_branch_id') : null;
        $isImpersonating = $impersonatorId !== null && (string) $impersonatorId !== (string) $user->id;

        if ($isImpersonating) {
            $accountType = 'branch_impersonation';
            $defaultDestination = '/app';
        } elseif ($user->is_platform_admin) {
            $accountType = 'platform';
            $defaultDestination = '/platform';
        } elseif ($memberships->isNotEmpty()) {
            $accountType = 'branch';
            $defaultDestination = '/app';
        } else {
            $accountType = 'customer';
            $defaultDestination = '/account';
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_active' => $user->is_active,
                'is_platform_admin' => $user->is_platform_admin,
            ],
            'branches' => $memberships->map(fn ($membership): array => [
                'id' => $membership->branch_id,
                'name' => $membership->branch->name,
                'code' => $membership->branch->code,
                'role' => $membership->role,
                'role_label' => RoleCatalogue::label($membership->branch_id, $membership->role),
                'permissions' => $membership->effectivePermissions(),
            ])->values(),
            'platform_permissions' => $user->platformPermissions(),
            'account_type' => $accountType,
            'default_destination' => $defaultDestination,
            'impersonation' => [
                'active' => $isImpersonating,
                'branch_id' => $isImpersonating ? $impersonatedBranchId : null,
                'platform_user_id' => $isImpersonating ? (int) $impersonatorId : null,
            ],
        ]);
    }
}
