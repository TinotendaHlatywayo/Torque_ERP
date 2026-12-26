<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->string('fulfilment_type', 20)->nullable()->after('customer_id');
            $table->string('delivery_address', 500)->nullable()->after('fulfilment_type');
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropColumn(['fulfilment_type', 'delivery_address']);
        });
    }
};
