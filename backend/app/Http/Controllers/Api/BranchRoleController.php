<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\BranchRole;
use App\Models\BranchUser;
use App\Support\AuditLogger;
use App\Support\Permissions;
use App\Support\RoleCatalogue;
use App\Support\Roles;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class BranchRoleController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Branch $branch): JsonResponse
    {
        return response()->json($this->cataloguePayload($branch));
    }

    public function store(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:120'],
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string', Rule::in(Permissions::branch())],
        ]);

        $name = Str::slug($data['label'], '_');

        if ($name === '' || strlen($name) > 64) {
            throw ValidationException::withMessages(['label' => 'Use a label that produces a valid role name.']);
        }

        if (in_array($name, Roles::names(), true) || BranchRole::where('branch_id', $branch->id)->where('name', $name)->exists()) {
            throw ValidationException::withMessages(['label' => 'A role with a similar name already exists.']);
        }

        $role = BranchRole::create([
            'branch_id' => $branch->id,
            'name' => $name,
            'label' => $data['label'],
            'permissions' => array_values(array_unique($data['permissions'])),
            'is_system' => false,
        ]);

        $this->audit->log('branch_role.created', $role, null, [
            'name' => $role->name,
            'label' => $role->label,
            'permissions' => $role->permissions,
        ], $branch->id, $request->user());

        return response()->json(['data' => RoleCatalogue::forBranch($branch)], 201);
    }

    public function update(Request $request, Branch $branch, string $role): JsonResponse
    {
        $data = $request->validate([
            'label' => ['sometimes', 'string', 'max:120'],
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string', Rule::in(Permissions::branch())],
        ]);

        $permissions = array_values(array_unique($data['permissions']));

        if ($role === Roles::ADMIN && ! in_array(Permissions::BRANCH_USERS_MANAGE, $permissions, true)) {
            throw ValidationException::withMessages([
                'permissions' => 'The branch administrator role must keep the permission to manage users.',
            ]);
        }

        $record = BranchRole::firstOrNew(['branch_id' => $branch->id, 'name' => $role]);
        $isDefault = in_array($role, Roles::names(), true);

        if (! $isDefault && ! $record->exists) {
            abort(404);
        }

        $before = $record->exists
            ? ['label' => $record->label, 'permissions' => $record->permissions]
            : ['label' => Roles::labels()[$role] ?? $role, 'permissions' => Roles::permissions($role)];

        $record->fill([
            'label' => $data['label'] ?? $record->label ?? Roles::labels()[$role] ?? $role,
            'permissions' => $permissions,
            'is_system' => $isDefault,
        ])->save();

        $this->audit->log('branch_role.updated', $record, $before, [
            'label' => $record->label,
            'permissions' => $record->permissions,
        ], $branch->id, $request->user());

        return response()->json(['data' => RoleCatalogue::forBranch($branch)]);
    }

    public function destroy(Request $request, Branch $branch, string $role): Response
    {
        if (in_array($role, Roles::names(), true)) {
            throw ValidationException::withMessages(['role' => 'Built-in roles cannot be deleted.']);
        }

        $record = BranchRole::where('branch_id', $branch->id)->where('name', $role)->first();

        if (! $record) {
            abort(404);
        }

        if (BranchUser::withTrashed()->where('branch_id', $branch->id)->where('role', $role)->exists()) {
            throw ValidationException::withMessages(['role' => 'Reassign the members using this role before deleting it.']);
        }

        $before = ['label' => $record->label, 'permissions' => $record->permissions];
        $record->delete();

        $this->audit->log('branch_role.deleted', $record, $before, null, $branch->id, $request->user());

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function cataloguePayload(Branch $branch): array
    {
        $labels = Permissions::branchLabels();

        return [
            'roles' => RoleCatalogue::forBranch($branch),
            'permissions' => array_map(
                fn (string $permission): array => [
                    'name' => $permission,
                    'label' => $labels[$permission] ?? $permission,
                ],
                Permissions::branch(),
            ),
        ];
    }
}
