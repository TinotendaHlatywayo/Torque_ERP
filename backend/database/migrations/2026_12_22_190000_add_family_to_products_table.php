<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->string('family_name', 160)->nullable()->after('name');
            $table->string('family_slug', 160)->nullable()->after('family_name');
            $table->index(['branch_id', 'family_slug'], 'products_branch_family_idx');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropIndex('products_branch_family_idx');
            $table->dropColumn(['family_name', 'family_slug']);
        });
    }
};
