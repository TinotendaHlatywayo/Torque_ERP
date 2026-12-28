<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assets', function (Blueprint $table): void {
            $table->date('next_service_due')->nullable()->after('custodian');
            $table->index(['branch_id', 'status', 'next_service_due'], 'as_branch_service_due_idx');
        });

        Schema::table('service_jobs', function (Blueprint $table): void {
            $table->foreignUlid('waiting_part_line_id')
                ->nullable()
                ->after('status')
                ->constrained('job_part_lines', 'id', 'sj_waiting_part_fk')
                ->cascadeOnUpdate()
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('service_jobs', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('waiting_part_line_id');
        });

        Schema::table('assets', function (Blueprint $table): void {
            $table->dropIndex('as_branch_service_due_idx');
            $table->dropColumn('next_service_due');
        });
    }
};
