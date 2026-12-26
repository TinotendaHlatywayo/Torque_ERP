<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Support\AuditLogger;
use App\Support\PaymentMethods;
use App\Support\SettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentMethodController extends Controller
{
    public function __construct(private readonly SettingService $settings) {}

    public function index(Branch $branch): JsonResponse
    {
        return response()->json(['data' => PaymentMethods::forBranch($branch->id)]);
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'methods' => ['required', 'array', 'min:1', 'max:20'],
            'methods.*.value' => ['required', 'string', 'max:40', 'regex:/^[a-z][a-z0-9_]*$/'],
            'methods.*.label' => ['required', 'string', 'max:60'],
        ]);

        $methods = collect($data['methods'])
            ->map(fn (array $method): array => [
                'value' => $method['value'],
                'label' => trim($method['label']),
            ])
            ->unique('value')
            ->values()
            ->all();

        $this->settings->set(
            'branch',
            $branch->id,
            PaymentMethods::SETTING_KEY,
            $methods,
            $request->user(),
            app(AuditLogger::class),
        );

        return response()->json(['data' => PaymentMethods::forBranch($branch->id)]);
    }
}
