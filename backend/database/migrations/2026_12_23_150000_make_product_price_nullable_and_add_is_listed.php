<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->unsignedBigInteger('selling_price_minor')->nullable()->change();
            $table->boolean('is_listed')->default(true)->after('is_public');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropColumn('is_listed');
            $table->unsignedBigInteger('selling_price_minor')->default(0)->nullable(false)->change();
        });
    }
};
