<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_requests', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('branch_id')->constrained('branches')->cascadeOnUpdate()->restrictOnDelete();
            $table->foreignUlid('customer_id')->nullable()->constrained('customers')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignUlid('product_id')->nullable()->constrained('products')->cascadeOnUpdate()->nullOnDelete();
            $table->string('requested_name', 180);
            $table->string('vehicle_make', 120)->nullable();
            $table->string('vehicle_model', 120)->nullable();
            $table->boolean('was_in_stock')->default(false);
            $table->decimal('quantity', 18, 4)->default(1);
            $table->text('notes')->nullable();
            $table->string('status', 24)->default('open');
            $table->boolean('is_demo')->default(false);
            $table->timestamp('requested_at');
            $table->foreignId('actor_id')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamps();

            $table->index(['branch_id', 'status', 'requested_at']);
            $table->index(['branch_id', 'requested_name']);
            $table->index(['branch_id', 'vehicle_make', 'vehicle_model'], 'customer_requests_vehicle_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_requests');
    }
};
