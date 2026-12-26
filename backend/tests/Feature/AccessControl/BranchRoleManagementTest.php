<?php

namespace Tests\Feature\AccessControl;

use App\Models\Branch;
use App\Models\BranchRole;
use App\Models\Platform;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BranchRoleManagementTest extends TestCase
{
    use InteractsWithBranchAccess;
    use RefreshDatabase;

    private Platform $platform;

    private Branch $branch;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->platform = $this->platform();
        $this->branch = $this->branch($this->platform, 'ROL');
        $this->admin = $this->user('Branch Admin');
        $this->membership($this->branch, $this->admin, 'admin');
    }

    public function test_editing_a_role_changes_what_its_members_can_do(): void
    {
        $cashier = $this->user('Cashier');
        $this->membership($this->branch, $cashier, 'cashier');

        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/roles/cashier", [
                'label' => 'Cashier',
                'permissions' => ['branch.sales.view', 'branch.inventory.view'],
            ])
            ->assertOk();

        $members = $this->withAuthToken($this->admin)->getJson("/api/branches/{$this->branch->id}/users")->json('data');
        $cashierRow = collect($members)->firstWhere('role', 'cashier');

        $this->assertSame(['branch.sales.view', 'branch.inventory.view'], $cashierRow['effective_permissions']);
    }

    public function test_a_custom_role_can_be_created_and_assigned(): void
    {
        $this->withAuthToken($this->admin)
            ->postJson("/api/branches/{$this->branch->id}/roles", [
                'label' => 'Inventory Supervisor',
                'permissions' => ['branch.inventory.view', 'branch.inventory.manage'],
            ])
            ->assertCreated();

        $this->assertDatabaseHas('branch_roles', [
            'branch_id' => $this->branch->id,
            'name' => 'inventory_supervisor',
            'label' => 'Inventory Supervisor',
        ]);

        $user = $this->user('Supervisor');
        $this->membership($this->branch, $user, 'inventory_supervisor');

        $this->withAuthToken($this->admin)
            ->getJson("/api/branches/{$this->branch->id}/users")
            ->assertOk()
            ->assertJsonFragment(['role' => 'inventory_supervisor', 'role_label' => 'Inventory Supervisor']);
    }

    public function test_a_single_member_can_have_permissions_granted_or_revoked(): void
    {
        $cashier = $this->user('Cashier');
        $membership = $this->membership($this->branch, $cashier, 'cashier');

        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/users/{$membership->id}", [
                'role' => 'cashier',
                'is_active' => true,
                'permissions' => ['branch.sales.create'],
                'revoked_permissions' => ['branch.sales.view'],
            ])
            ->assertOk();

        $membership->refresh();

        $this->assertContains('branch.sales.create', $membership->effectivePermissions());
        $this->assertNotContains('branch.sales.view', $membership->effectivePermissions());
    }

    public function test_the_last_administrator_cannot_lose_user_management(): void
    {
        $this->withAuthToken($this->admin)
            ->patchJson("/api/branches/{$this->branch->id}/roles/admin", [
                'label' => 'Branch administrator',
                'permissions' => ['branch.sales.view'],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('permissions');
    }

    public function test_a_member_cannot_have_a_role_from_another_branch(): void
    {
        $other = $this->branch($this->platform, 'OTH');
        BranchRole::create([
            'branch_id' => $other->id,
            'name' => 'other_role',
            'label' => 'Other Role',
            'permissions' => ['branch.sales.view'],
            'is_system' => false,
        ]);

        $this->withAuthToken($this->admin)
            ->postJson("/api/branches/{$this->branch->id}/users", [
                'name' => 'Foreign Role User',
                'email' => 'foreign-role@example.com',
                'password' => 'password123',
                'role' => 'other_role',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
    }
}
