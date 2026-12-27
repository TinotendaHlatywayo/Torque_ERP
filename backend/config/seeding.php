<?php

return [
    'admin_email' => env('SEED_ADMIN_EMAIL', 'sadmin@tms.co.zw'),
    'admin_password' => env('SEED_ADMIN_PASSWORD', 'admin123'),
    'branches' => [
        ['code' => 'TMS-01', 'name' => 'TMS Rusape Main Branch', 'slug' => 'tms-rusape-main'],
        ['code' => 'TMS-02', 'name' => 'TMS Mutare Main Branch', 'slug' => 'tms-mutare-main'],
        ['code' => 'TMS-03', 'name' => 'TMS Gweru Main Branch', 'slug' => 'tms-gweru-main'],
    ],
    'branch_admins' => [
        'tms-rusape-main' => ['email' => env('SEED_RUSAPE_ADMIN_EMAIL', 'radmin@tms.co.zw'), 'password' => env('SEED_RUSAPE_ADMIN_PASSWORD', 'admin123')],
        'tms-mutare-main' => ['email' => env('SEED_MUTARE_ADMIN_EMAIL', 'madmin@tms.co.zw'), 'password' => env('SEED_MUTARE_ADMIN_PASSWORD', 'admin123')],
        'tms-gweru-main' => ['email' => env('SEED_GWERU_ADMIN_EMAIL', 'gadmin@tms.co.zw'), 'password' => env('SEED_GWERU_ADMIN_PASSWORD', 'admin123')],
    ],
];
