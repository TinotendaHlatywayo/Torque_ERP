<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Support\FinancialAnalyticsService;
use App\Support\RevenueForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchAnalyticsController extends Controller
{
    public function __construct(
        private readonly FinancialAnalyticsService $financial,
        private readonly RevenueForecastService $forecast,
    ) {}

    public function financial(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'as_of' => ['nullable', 'date_format:Y-m-d'],
        ]);

        return response()->json([
            'data' => $this->financial->overview($branch, $data['as_of'] ?? null),
        ]);
    }

    public function revenueForecast(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'as_of' => ['nullable', 'date_format:Y-m-d'],
        ]);

        return response()->json([
            'data' => $this->forecast->forBranch($branch, $data['as_of'] ?? null),
        ]);
    }
}
