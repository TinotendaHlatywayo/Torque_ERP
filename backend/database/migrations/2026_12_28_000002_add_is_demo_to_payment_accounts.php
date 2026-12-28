<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_accounts', function (Blueprint $table): void {
            $table->boolean('is_demo')->default(false)->after('is_active');
            $table->index(['branch_id', 'is_demo']);
        });
    }

    public function down(): void
    {
        Schema::table('payment_accounts', function (Blueprint $table): void {
            $table->dropIndex(['branch_id', 'is_demo']);
            $table->dropColumn('is_demo');
        });
    }
};
