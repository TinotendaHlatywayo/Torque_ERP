<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\BranchRole;
use Illuminate\Support\Collection;

final class RoleCatalogue
{
    /**
     * @return array<int, array{name: string, label: string, permissions: array<int, string>, is_system: bool}>
     */
    public static function forBranch(Branch $branch): array
    {
        return self::forBranchId($branch->id);
    }

    /**
     * @return array<int, array{name: string, label: string, permissions: array<int, string>, is_system: bool}>
     */
    public static function forBranchId(string $branchId): array
    {
        /** @var Collection<string, BranchRole> $stored */
        $stored = BranchRole::where('branch_id', $branchId)->orderBy('created_at')->get()->keyBy('name');
        $labels = Roles::labels();
        $roles = [];

        foreach (Roles::names() as $name) {
            $row = $stored->get($name);
            $roles[] = [
                'name' => $name,
                'label' => $row?->label ?? $labels[$name],
                'permissions' => self::sanitize($row?->permissions ?? Roles::permissions($name)),
                'is_system' => true,
            ];
        }

        foreach ($stored as $row) {
            if (in_array($row->name, Roles::names(), true)) {
                continue;
            }

            $roles[] = [
                'name' => $row->name,
                'label' => $row->label,
                'permissions' => self::sanitize($row->permissions),
                'is_system' => false,
            ];
        }

        return $roles;
    }

    /**
     * @return array<int, string>
     */
    public static function permissions(string $branchId, string $role): array
    {
        $row = BranchRole::where('branch_id', $branchId)->where('name', $role)->first();

        return self::sanitize($row?->permissions ?? Roles::permissions($role));
    }

    public static function label(string $branchId, string $role): string
    {
        $row = BranchRole::where('branch_id', $branchId)->where('name', $role)->first();

        return $row?->label ?? Roles::labels()[$role] ?? $role;
    }

    /**
     * @return array<string, string>
     */
    public static function labels(string $branchId): array
    {
        $labels = [];

        foreach (self::forBranchId($branchId) as $role) {
            $labels[$role['name']] = $role['label'];
        }

        return $labels;
    }

    public static function exists(string $branchId, string $role): bool
    {
        return in_array($role, Roles::names(), true)
            || BranchRole::where('branch_id', $branchId)->where('name', $role)->exists();
    }

    /**
     * @param  array<int, mixed>|null  $permissions
     * @return array<int, string>
     */
    private static function sanitize(?array $permissions): array
    {
        return array_values(array_unique(array_intersect((array) $permissions, Permissions::branch())));
    }
}
