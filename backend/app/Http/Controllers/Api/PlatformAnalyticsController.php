<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Platform;
use App\Support\RevenueForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAnalyticsController extends Controller
{
    public function __construct(
        private readonly RevenueForecastService $forecast,
    ) {}

    public function revenueForecast(Request $request, Platform $platform): JsonResponse
    {
        $data = $request->validate([
            'as_of' => ['nullable', 'date_format:Y-m-d'],
        ]);

        return response()->json([
            'data' => $this->forecast->forPlatform($platform, $data['as_of'] ?? null),
        ]);
    }
}
