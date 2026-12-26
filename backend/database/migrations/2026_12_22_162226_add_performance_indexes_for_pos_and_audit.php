<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->index(['branch_id', 'is_active', 'name'], 'products_branch_active_name_index');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->index(['branch_id', 'actor_id'], 'sales_branch_actor_index');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->index(['branch_id', 'action'], 'audit_logs_branch_action_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_branch_active_name_index');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex('sales_branch_actor_index');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex('audit_logs_branch_action_index');
        });
    }
};
