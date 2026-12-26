<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\Platform;
use Carbon\CarbonImmutable;

final class RevenueForecastService
{
    public function __construct(
        private readonly FinancialAnalyticsService $analytics,
        private readonly ForecastEngine $engine,
    ) {}

    public function forBranch(Branch $branch, ?string $asOf): array
    {
        $asOfDate = $this->analytics->asOfDate($asOf);
        $series = $this->series($branch, $asOfDate);
        $forecast = $this->forecast($branch, $asOfDate, $series);

        return array_merge([
            'scope' => 'branch',
            'scope_id' => (string) $branch->id,
            'scope_name' => $branch->name,
        ], $forecast);
    }

    public function forPlatform(Platform $platform, ?string $asOf): array
    {
        $asOfDate = $this->analytics->asOfDate($asOf);
        $branches = Branch::query()
            ->where('platform_id', $platform->id)
            ->orderBy('name')
            ->get();

        $branchForecasts = [];
        $groups = [];
        $insufficientBranches = 0;

        foreach ($branches as $branch) {
            $series = $this->series($branch, $asOfDate);
            $forecast = $this->forecast($branch, $asOfDate, $series);
            $branchForecasts[] = array_merge([
                'branch_id' => (string) $branch->id,
                'branch_name' => $branch->name,
                'branch_code' => $branch->code,
                'branch_status' => $branch->status,
            ], $forecast);

            if ($forecast['status'] !== 'ok') {
                $insufficientBranches++;

                continue;
            }

            $currency = $forecast['currency_code'];
            $groups[$currency] ??= [
                'currency_code' => $currency,
                'branch_count' => 0,
                'points' => [],
                'selected_models' => [],
                'accuracy' => [],
            ];
            $groups[$currency]['branch_count']++;
            $groups[$currency]['selected_models'][$forecast['selected_model']['label']] = ($groups[$currency]['selected_models'][$forecast['selected_model']['label']] ?? 0) + 1;

            foreach (['mae', 'rmse', 'mape', 'r2', 'directional_accuracy'] as $metric) {
                $value = $forecast['accuracy'][$metric];

                if ($value !== null) {
                    $groups[$currency]['accuracy'][$metric][] = $value;
                }
            }

            foreach ($forecast['forecast'] as $point) {
                $groups[$currency]['points'][$point['step']] ??= [
                    'step' => $point['step'],
                    'date' => $point['date'],
                    'predicted_minor' => 0,
                    'lower_minor' => 0,
                    'upper_minor' => 0,
                ];
                $groups[$currency]['points'][$point['step']]['predicted_minor'] += $point['predicted'];
                $groups[$currency]['points'][$point['step']]['lower_minor'] += $point['lower'];
                $groups[$currency]['points'][$point['step']]['upper_minor'] += $point['upper'];
            }
        }

        $currencies = [];
        $warnings = [];

        foreach ($groups as $group) {
            $accuracy = [];

            foreach ($group['accuracy'] as $metric => $values) {
                $accuracy[$metric] = round(array_sum($values) / count($values), $metric === 'r2' ? 4 : 2);
            }

            $seriesPoints = array_values($group['points']);
            $totalForecast = (int) array_sum(array_column($seriesPoints, 'predicted_minor'));
            $concentration = [];

            foreach ($branchForecasts as $branchForecast) {
                if ($branchForecast['currency_code'] !== $group['currency_code'] || $branchForecast['status'] !== 'ok') {
                    continue;
                }

                $branchTotal = (int) array_sum(array_column($branchForecast['forecast'], 'predicted'));

                $concentration[] = [
                    'branch_id' => $branchForecast['branch_id'],
                    'branch_name' => $branchForecast['branch_name'],
                    'forecast_minor' => $branchTotal,
                    'share_percent' => $totalForecast > 0 ? round(($branchTotal / $totalForecast) * 100, 2) : 0.0,
                ];
            }

            usort($concentration, static fn (array $left, array $right): int => $right['forecast_minor'] <=> $left['forecast_minor']);
            $currencies[] = [
                'currency_code' => $group['currency_code'],
                'branch_count' => $group['branch_count'],
                'total_forecast_minor' => $totalForecast,
                'average_accuracy' => $accuracy,
                'selected_models' => $group['selected_models'],
                'forecast' => $seriesPoints,
                'concentration' => array_slice($concentration, 0, 8),
            ];
        }

        if (count($currencies) > 1) {
            $warnings[] = [
                'code' => 'mixed_currency_portfolio',
                'message' => 'Branches use different currencies. Platform forecasts are grouped by currency and are not FX converted.',
            ];
        }

        if ($insufficientBranches > 0) {
            $warnings[] = [
                'code' => 'branches_without_forecast',
                'message' => "{$insufficientBranches} branches do not have enough history for a validated forecast.",
            ];
        }

        if ($branches->isEmpty()) {
            $warnings[] = [
                'code' => 'no_branches',
                'message' => 'This platform has no branches to forecast.',
            ];
        }

        return [
            'scope' => 'platform',
            'scope_id' => (string) $platform->id,
            'as_of' => $asOfDate->toDateString(),
            'branch_count' => $branches->count(),
            'horizon_days' => max(1, (int) config('analytics.forecast.horizon_days', 14)),
            'currencies' => $currencies,
            'branches' => $branchForecasts,
            'data_quality' => [
                'status' => $warnings === [] ? 'PASS' : 'WARNING',
                'warnings' => $warnings,
            ],
            'assumptions' => [
                'Each branch is modelled independently from its own posted sales history.',
                'Currency mixing is never summed or FX converted; platform totals are grouped by currency code.',
                'Concentration share uses the selected horizon forecast for each branch within the same currency.',
            ],
        ];
    }

    private function series(Branch $branch, CarbonImmutable $asOfDate): array
    {
        $historyDays = max(1, (int) config('analytics.forecast.history_window_days', 90));

        return $this->analytics->dailySeries(
            $branch,
            $asOfDate->subDays($historyDays)->startOfDay(),
            $asOfDate->endOfDay(),
        );
    }

    private function forecast(Branch $branch, CarbonImmutable $asOfDate, array $series): array
    {
        $historyDays = max(1, (int) config('analytics.forecast.history_window_days', 90));
        $horizonDays = max(1, (int) config('analytics.forecast.horizon_days', 14));
        $minimumObservations = max(2, (int) config('analytics.forecast.minimum_observations', 14));
        $backtestOrigins = max(1, (int) config('analytics.forecast.backtest_origins', 28));
        $values = array_map(static fn (array $day): int => $day['revenue_minor'], $series);
        $analysis = $this->engine->analyze($values, $horizonDays, $minimumObservations, $backtestOrigins);
        $warnings = $analysis['warnings'];
        $observedRevenue = (int) array_sum($values);

        if ($observedRevenue <= 0) {
            $warnings[] = [
                'code' => 'no_revenue_history',
                'message' => 'No posted sales revenue was found in the training window; forecasts are suppressed.',
            ];
        }

        if ($observedRevenue <= 0 && $analysis['status'] === 'ok') {
            $analysis['status'] = 'insufficient';
            $analysis['forecast'] = [];
            $analysis['selected_model'] = null;
        }

        $forecast = [];

        foreach ($analysis['forecast'] as $point) {
            $forecast[] = [
                'step' => $point['step'],
                'date' => $asOfDate->addDays($point['step'])->toDateString(),
                'predicted' => $point['predicted'],
                'lower' => $point['lower'],
                'upper' => $point['upper'],
            ];
        }

        $stats = $this->stats($values);

        return [
            'status' => $analysis['status'],
            'currency_code' => $branch->currency_code,
            'as_of' => $asOfDate->toDateString(),
            'from' => $asOfDate->subDays($historyDays)->toDateString(),
            'history_window_days' => $historyDays,
            'horizon_days' => $horizonDays,
            'training_days' => count($values),
            'observed_revenue_minor' => $observedRevenue,
            'average_daily_revenue_minor' => $stats['mean'],
            'revenue_volatility_percent' => $stats['volatility'],
            'recent_trend_percent' => $stats['trend'],
            'selected_model' => $analysis['selected_model'],
            'accuracy' => $analysis['selected_model']['metrics'] ?? null,
            'evaluations' => $analysis['evaluations'],
            'forecast' => $forecast,
            'backtest' => $analysis['backtest'],
            'data_quality' => [
                'status' => $warnings === [] ? 'PASS' : 'WARNING',
                'warnings' => $warnings,
            ],
            'assumptions' => [
                'Training data is daily posted sales revenue over the configured history window; voided sales are excluded.',
                'All candidate models are validated with rolling-origin one-step backtests before the best model is selected.',
                'Forecast intervals are illustrative 80 percent ranges derived from backtest residuals, not guaranteed bounds.',
                'No FX conversion is applied; values remain in the branch currency minor units.',
            ],
        ];
    }

    private function stats(array $values): array
    {
        $count = count($values);

        if ($count === 0) {
            return ['mean' => 0, 'volatility' => 0.0, 'trend' => 0.0];
        }

        $mean = (int) round(array_sum($values) / $count);
        $variance = 0.0;

        foreach ($values as $value) {
            $variance += ((float) $value - $mean) ** 2;
        }

        $deviation = $count > 1 ? sqrt($variance / ($count - 1)) : 0.0;
        $recent = array_slice($values, -7);
        $prior = array_slice($values, -14, 7);
        $recentTotal = array_sum($recent);
        $priorTotal = array_sum($prior);
        $trend = 0.0;

        if ($priorTotal > 0) {
            $trend = (($recentTotal - $priorTotal) / $priorTotal) * 100;
        } elseif ($recentTotal > 0) {
            $trend = 100.0;
        }

        return [
            'mean' => $mean,
            'volatility' => $mean > 0 ? round(($deviation / $mean) * 100, 2) : 0.0,
            'trend' => round($trend, 2),
        ];
    }
}
