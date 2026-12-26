<?php

namespace App\Models;

use App\Support\Permissions;
use App\Support\RoleCatalogue;
use App\Support\Roles;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class BranchUser extends Model
{
    use HasUlids, SoftDeletes;

    protected $fillable = ['branch_id', 'user_id', 'role', 'permissions', 'revoked_permissions', 'is_active'];

    protected $casts = [
        'permissions' => 'array',
        'revoked_permissions' => 'array',
        'is_active' => 'boolean',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return array<int, string>
     */
    public function rolePermissions(): array
    {
        return RoleCatalogue::permissions($this->branch_id, $this->role);
    }

    /**
     * @return array<int, string>
     */
    public function effectivePermissions(): array
    {
        $permissions = $this->rolePermissions();

        foreach ((array) ($this->permissions ?? []) as $permission) {
            if (is_string($permission) && Permissions::isBranch($permission)) {
                $permissions[] = $permission;
            }
        }

        $revoked = array_filter((array) ($this->revoked_permissions ?? []), 'is_string');

        $permissions = array_diff($permissions, $revoked);

        return array_values(array_unique(array_intersect($permissions, Permissions::branch())));
    }

    public function hasPermission(string $permission): bool
    {
        return in_array($permission, $this->effectivePermissions(), true);
    }

    public function isAdmin(): bool
    {
        return $this->role === Roles::ADMIN;
    }
}
