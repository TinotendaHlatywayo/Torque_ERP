<?php

namespace Tests\Feature\Sales;

use App\Models\Branch;
use App\Models\Customer;
use App\Models\Platform;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\AccessControl\InteractsWithBranchAccess;
use Tests\TestCase;

class CustomerRequestTest extends TestCase
{
    use InteractsWithBranchAccess;
    use RefreshDatabase;

    public function test_branch_user_can_log_and_list_customer_requests(): void
    {
        [$branch] = $this->branchFixture();
        $user = $this->user('Cashier');
        $this->membership($branch, $user, 'cashier');
        $customer = Customer::create(['branch_id' => $branch->id, 'name' => 'Walk-in']);

        $this->withAuthToken($user)
            ->postJson("/api/branches/{$branch->id}/customer-requests", [
                'customer_id' => $customer->id,
                'requested_name' => 'Honda Fit CV joint',
                'vehicle_make' => 'Honda',
                'vehicle_model' => 'Fit',
                'quantity' => 2,
                'was_in_stock' => false,
                'notes' => 'Asked at counter',
            ])
            ->assertCreated()
            ->assertJsonPath('data.requested_name', 'Honda Fit CV joint')
            ->assertJsonPath('data.vehicle_make', 'Honda')
            ->assertJsonPath('data.vehicle_model', 'Fit')
            ->assertJsonPath('data.was_in_stock', false)
            ->assertJsonPath('data.status', 'open');

        $this->withAuthToken($user)
            ->getJson("/api/branches/{$branch->id}/customer-requests")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.requested_name', 'Honda Fit CV joint')
            ->assertJsonPath('data.0.vehicle_make', 'Honda')
            ->assertJsonPath('data.0.was_in_stock', false)
            ->assertJsonPath('data.0.customer.name', 'Walk-in');
    }

    public function test_customer_request_requires_sales_create_permission(): void
    {
        [$branch] = $this->branchFixture();
        $viewer = $this->user('Viewer');
        $this->membership($branch, $viewer, 'viewer');

        $this->withAuthToken($viewer)
            ->postJson("/api/branches/{$branch->id}/customer-requests", [
                'requested_name' => 'Brake pads',
            ])
            ->assertForbidden();
    }

    public function test_customer_request_is_branch_scoped(): void
    {
        $platform = $this->platform();
        $branchA = $this->branch($platform, 'A');
        $branchB = $this->branch($platform, 'B');
        $user = $this->user('Admin');
        $this->membership($branchA, $user, 'admin');
        $this->membership($branchB, $user, 'admin');

        $this->withAuthToken($user)
            ->postJson("/api/branches/{$branchA->id}/customer-requests", ['requested_name' => 'Oil filter'])
            ->assertCreated();

        $this->withAuthToken($user)
            ->getJson("/api/branches/{$branchB->id}/customer-requests")
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    private function branchFixture(): array
    {
        $platform = $this->platform();
        $branch = $this->branch($platform, 'MAIN');

        return [$branch, $platform];
    }
}
