<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\DemoController;
use Illuminate\Console\Command;

class SeedDemoData extends Command
{
    protected $signature = 'demo:seed {--wipe : Wipe demo data instead of seeding}';

    protected $description = 'Seed or wipe demo data using the existing demo seeder (safe demo-marked records only).';

    public function handle(DemoController $demo): int
    {
        if (app()->environment('production')) {
            $this->error('Demo seeding is disabled in production.');

            return self::FAILURE;
        }

        if ($this->option('wipe')) {
            $payload = $demo->wipe()->getData(true);
            $this->info($payload['message'] ?? 'Demo data wiped.');

            return self::SUCCESS;
        }

        $payload = $demo->seed()->getData(true);
        $this->info($payload['message'] ?? 'Demo data seeded.');

        return self::SUCCESS;
    }
}
