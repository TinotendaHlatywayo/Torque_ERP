<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branch_users', function (Blueprint $table) {
            $table->json('revoked_permissions')->nullable()->after('permissions');
        });
    }

    public function down(): void
    {
        Schema::table('branch_users', function (Blueprint $table) {
            $table->dropColumn('revoked_permissions');
        });
    }
};
