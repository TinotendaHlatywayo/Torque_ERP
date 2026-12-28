<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\PaymentAccount;
use Illuminate\Validation\ValidationException;

final class PaymentAccountResolver
{
    public static function resolve(Branch $branch, string $currencyCode, ?string $method = null, ?string $accountId = null): PaymentAccount
    {
        if ($accountId !== null && $accountId !== '') {
            $explicit = PaymentAccount::where('branch_id', $branch->id)
                ->whereKey($accountId)
                ->first();

            if (! $explicit) {
                throw ValidationException::withMessages([
                    'payments' => 'The selected payment account must belong to this branch.',
                ]);
            }

            if (! $explicit->is_active || $explicit->currency_code !== $currencyCode) {
                throw ValidationException::withMessages([
                    'payments' => 'The payment account must be active and use the payment currency.',
                ]);
            }

            if (self::isDemoAccount($explicit)) {
                throw ValidationException::withMessages([
                    'payments' => 'Demo accounts cannot be used for real payments.',
                ]);
            }

            return $explicit;
        }

        $accounts = PaymentAccount::where('branch_id', $branch->id)
            ->where('is_active', true)
            ->where('currency_code', $currencyCode)
            ->orderByRaw("CASE WHEN type = 'cash' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get();

        $realAccounts = $accounts->reject(fn (PaymentAccount $account): bool => self::isDemoAccount($account));

        if ($realAccounts->isEmpty()) {
            if ($accounts->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'payments' => 'No real payment account for this currency is configured. Demo accounts cannot be used for real payments.',
                ]);
            }

            return PaymentAccount::create([
                'branch_id' => $branch->id,
                'name' => 'Cash Drawer',
                'type' => 'cash',
                'currency_code' => $currencyCode,
                'is_active' => true,
            ]);
        }

        $preferredCash = $method !== null && str_contains($method, 'cash');

        return $preferredCash
            ? ($realAccounts->firstWhere('type', 'cash') ?? $realAccounts->first())
            : $realAccounts->first();
    }

    private static function isDemoAccount(PaymentAccount $account): bool
    {
        return str_starts_with((string) $account->name, 'Demo ');
    }
}
