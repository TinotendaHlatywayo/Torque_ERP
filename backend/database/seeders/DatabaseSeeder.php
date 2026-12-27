<?php

namespace Database\Seeders;

use App\Models\Platform;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Platform::firstOrCreate(
            ['slug' => 'taziva-platform'],
            [
                'name' => 'Taziva Motor Spares Platform',
                'currency_code' => 'USD',
            ]
        );

        $email = config('seeding.admin_email', 'sadmin@tms.co.zw');
        $password = config('seeding.admin_password', 'admin123');

        if (! $password && app()->environment('production')) {
            throw new RuntimeException('SEED_ADMIN_PASSWORD must be set before seeding production.');
        }

        $user = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => 'System Administrator',
                'password' => Hash::make($password),
                'is_active' => true,
                'is_platform_admin' => true,
            ]
        );

        $user->forceFill([
            'email' => $email,
            'password' => Hash::make($password),
            'is_active' => true,
            'is_platform_admin' => true,
        ])->save();
    }
}
