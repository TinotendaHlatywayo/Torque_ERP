<?php

namespace App\Support;

use App\Models\Setting;
use Closure;
use Illuminate\Support\Str;

final class PaymentMethods
{
    public const SETTING_KEY = 'payment_methods';

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function defaults(): array
    {
        return [
            ['value' => 'cash_usd', 'label' => 'Cash (USD)'],
            ['value' => 'cash_zwg', 'label' => 'Cash (ZWG)'],
            ['value' => 'ecocash_usd', 'label' => 'EcoCash (USD)'],
            ['value' => 'ecocash_zwg', 'label' => 'EcoCash (ZWG)'],
            ['value' => 'innbucks_usd', 'label' => 'InnBucks (USD)'],
            ['value' => 'innbucks_zwg', 'label' => 'InnBucks (ZWG)'],
            ['value' => 'onemoney_usd', 'label' => 'OneMoney (USD)'],
            ['value' => 'onemoney_zwg', 'label' => 'OneMoney (ZWG)'],
            ['value' => 'card_usd', 'label' => 'Card (USD)'],
            ['value' => 'bank_transfer_usd', 'label' => 'Bank transfer (USD)'],
            ['value' => 'other', 'label' => 'Other'],
        ];
    }

    /**
     * Older method names that already exist on historical sales and clients.
     *
     * @return array<int, string>
     */
    public static function legacy(): array
    {
        return ['cash', 'card', 'bank_transfer', 'mobile_money'];
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function forBranch(string $branchId): array
    {
        $setting = Setting::where('scope_type', 'branch')
            ->where('scope_id', $branchId)
            ->where('key', self::SETTING_KEY)
            ->first();

        $configured = $setting?->value['value'] ?? null;

        if (! is_array($configured) || $configured === []) {
            return self::defaults();
        }

        $methods = [];

        foreach ($configured as $entry) {
            if (is_string($entry)) {
                $entry = ['value' => $entry, 'label' => Str::headline($entry)];
            }

            if (! is_array($entry) || ! isset($entry['value'], $entry['label'])) {
                continue;
            }

            $value = preg_replace('/[^a-z0-9_]/', '', strtolower((string) $entry['value'])) ?? '';
            $label = trim((string) $entry['label']);

            if ($value === '' || $label === '') {
                continue;
            }

            $methods[$value] = ['value' => $value, 'label' => $label];
        }

        return $methods === [] ? self::defaults() : array_values($methods);
    }

    /**
     * @return array<int, string>
     */
    public static function values(string $branchId): array
    {
        return array_values(array_unique(array_merge(
            array_column(self::forBranch($branchId), 'value'),
            self::legacy(),
            ['other'],
        )));
    }

    public static function rule(?string $branchId): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($branchId): void {
            $allowed = $branchId !== null
                ? self::values($branchId)
                : array_merge(array_column(self::defaults(), 'value'), self::legacy());

            if (! is_string($value) || ! in_array($value, $allowed, true)) {
                $fail('The selected payment method is not available for this branch.');
            }
        };
    }

    public static function label(string $method): string
    {
        foreach (self::defaults() as $option) {
            if ($option['value'] === $method) {
                return $option['label'];
            }
        }

        return Str::headline(str_replace('_', ' ', $method));
    }
}
