<?php

namespace App\Support;

final class ForecastEngine
{
    private const MODELS = [
        'naive' => 'Naive last value',
        'seasonal_naive_7' => 'Seasonal naive (7-day)',
        'moving_average_7' => '7-day moving average',
        'linear_trend_weekly' => 'Linear trend with weekly cycle',
        'holt_linear' => 'Holt linear trend',
    ];

    public function models(): array
    {
        return array_map(
            static fn (string $label, string $key): array => ['key' => $key, 'label' => $label],
            self::MODELS,
            array_keys(self::MODELS),
        );
    }

    public function analyze(array $values, int $horizon, int $minimumObservations, int $backtestOrigins): array
    {
        $count = count($values);
        $warnings = [];

        if ($count < $minimumObservations) {
            return [
                'status' => 'insufficient',
                'selected_model' => null,
                'evaluations' => [],
                'forecast' => [],
                'warnings' => [[
                    'code' => 'insufficient_history',
                    'message' => "Only {$count} daily observations are available; at least {$minimumObservations} are required to train and validate a model.",
                ]],
                'backtest' => [
                    'method' => 'rolling_origin_one_step',
                    'origins' => 0,
                    'minimum_observations' => $minimumObservations,
                ],
            ];
        }

        if ($count < 28) {
            $warnings[] = [
                'code' => 'short_weekly_history',
                'message' => 'Fewer than 28 daily observations are available; weekly seasonality estimates are indicative only.',
            ];
        }

        if ($this->standardDeviation($values) < 1.0) {
            $warnings[] = [
                'code' => 'low_variance_series',
                'message' => 'The series is nearly flat; the selected model will produce a near-constant forecast.',
            ];
        }

        $start = max($minimumObservations, $count - max(1, $backtestOrigins));
        $actual = [];
        $previousActual = [];
        $modelPredictions = array_fill_keys(array_keys(self::MODELS), []);

        for ($origin = $start; $origin < $count; $origin++) {
            $train = array_slice($values, 0, $origin);
            $actual[] = (float) $values[$origin];
            $previousActual[] = (float) $values[$origin - 1];

            foreach (array_keys(self::MODELS) as $key) {
                $result = $this->prediction($key, $train, 1);
                $modelPredictions[$key][] = $result['available'] ? (float) $result['values'][0] : null;
            }
        }

        $evaluations = [];

        foreach (self::MODELS as $key => $label) {
            $pairs = [];

            foreach ($modelPredictions[$key] as $index => $predicted) {
                if ($predicted !== null && is_finite($predicted)) {
                    $pairs[] = [
                        'actual' => $actual[$index],
                        'previous' => $previousActual[$index],
                        'predicted' => $predicted,
                    ];
                }
            }

            if (count($pairs) < max(3, (int) ceil(count($actual) / 2))) {
                continue;
            }

            $fullResult = $this->prediction($key, $values, $horizon);

            if (! $fullResult['available']) {
                continue;
            }

            $evaluations[] = [
                'key' => $key,
                'label' => $label,
                'parameters' => $fullResult['parameters'],
                'metrics' => $this->metrics($pairs),
                'validation_points' => count($pairs),
            ];
        }

        if ($evaluations === []) {
            return [
                'status' => 'insufficient',
                'selected_model' => null,
                'evaluations' => [],
                'forecast' => [],
                'warnings' => [[
                    'code' => 'no_valid_models',
                    'message' => 'No candidate model could be validated from the available history.',
                ]],
                'backtest' => [
                    'method' => 'rolling_origin_one_step',
                    'origins' => count($actual),
                    'minimum_observations' => $minimumObservations,
                ],
            ];
        }

        usort($evaluations, static function (array $left, array $right): int {
            return [
                $left['metrics']['mae'],
                $left['metrics']['rmse'],
                $left['metrics']['mape'] ?? PHP_FLOAT_MAX,
                $left['key'],
            ] <=> [
                $right['metrics']['mae'],
                $right['metrics']['rmse'],
                $right['metrics']['mape'] ?? PHP_FLOAT_MAX,
                $right['key'],
            ];
        });

        $selected = $evaluations[0];
        $prediction = $this->prediction($selected['key'], $values, $horizon);
        $residuals = [];

        foreach ($modelPredictions[$selected['key']] as $index => $predicted) {
            if ($predicted !== null) {
                $residuals[] = $predicted - $actual[$index];
            }
        }

        $interval = 1.2816 * $this->standardDeviation($residuals);
        $forecast = [];

        foreach ($prediction['values'] as $index => $value) {
            $lower = max(0.0, $value - $interval);
            $upper = max($lower, $value + $interval);
            $forecast[] = [
                'step' => $index + 1,
                'predicted' => round($value, 2),
                'lower' => round($lower, 2),
                'upper' => round($upper, 2),
            ];
        }

        return [
            'status' => 'ok',
            'selected_model' => [
                'key' => $selected['key'],
                'label' => $selected['label'],
                'parameters' => $selected['parameters'],
                'metrics' => $selected['metrics'],
                'selection_rule' => 'Lowest backtest MAE, then RMSE and MAPE.',
            ],
            'evaluations' => $evaluations,
            'forecast' => $forecast,
            'warnings' => $warnings,
            'backtest' => [
                'method' => 'rolling_origin_one_step',
                'origins' => count($actual),
                'minimum_observations' => $minimumObservations,
                'interval' => '80 percent, based on selected model backtest residual standard deviation',
            ],
        ];
    }

    private function prediction(string $model, array $values, int $horizon): array
    {
        $count = count($values);

        if ($model === 'naive') {
            return [
                'available' => $count > 0,
                'values' => $count > 0 ? array_fill(0, $horizon, (float) $values[$count - 1]) : [],
                'parameters' => ['last_value' => $count > 0 ? round((float) $values[$count - 1], 2) : null],
            ];
        }

        if ($model === 'seasonal_naive_7') {
            if ($count < 7) {
                return ['available' => false, 'values' => [], 'parameters' => []];
            }

            $result = [];

            for ($step = 1; $step <= $horizon; $step++) {
                $result[] = max(0.0, (float) $values[$count - 7 + (($step - 1) % 7)]);
            }

            return ['available' => true, 'values' => $result, 'parameters' => ['season_length' => 7]];
        }

        if ($model === 'moving_average_7') {
            if ($count < 7) {
                return ['available' => false, 'values' => [], 'parameters' => []];
            }

            $average = array_sum(array_slice($values, -7)) / 7;

            return [
                'available' => true,
                'values' => array_fill(0, $horizon, max(0.0, (float) $average)),
                'parameters' => ['window' => 7, 'trailing_mean' => round((float) $average, 2)],
            ];
        }

        if ($model === 'linear_trend_weekly') {
            return $this->linearTrendWeekly($values, $horizon);
        }

        return $this->holtLinear($values, $horizon);
    }

    private function linearTrendWeekly(array $values, int $horizon): array
    {
        $count = count($values);

        if ($count < 6) {
            return ['available' => false, 'values' => [], 'parameters' => []];
        }

        $matrix = [];
        $targets = [];

        foreach ($values as $index => $value) {
            $matrix[] = $this->features($index, $count);
            $targets[] = (float) $value;
        }

        $coefficients = $this->solve($matrix, $targets);

        if ($coefficients === null) {
            return ['available' => false, 'values' => [], 'parameters' => []];
        }

        $result = [];

        for ($step = 1; $step <= $horizon; $step++) {
            $index = $count + $step - 1;
            $features = $this->features($index, $count);
            $value = 0.0;

            foreach ($features as $column => $feature) {
                $value += $coefficients[$column] * $feature;
            }

            $result[] = max(0.0, $value);
        }

        return [
            'available' => true,
            'values' => $result,
            'parameters' => [
                'intercept' => round($coefficients[0], 4),
                'trend' => round($coefficients[1], 4),
                'weekly_sine' => round($coefficients[2], 4),
                'weekly_cosine' => round($coefficients[3], 4),
            ],
        ];
    }

    private function features(int $index, int $count): array
    {
        $span = max(1.0, ($count - 1) / 2);

        return [
            1.0,
            ($index - (($count - 1) / 2)) / $span,
            sin((2 * M_PI * $index) / 7),
            cos((2 * M_PI * $index) / 7),
        ];
    }

    private function solve(array $matrix, array $targets): ?array
    {
        $dimension = 4;
        $normal = array_fill(0, $dimension, array_fill(0, $dimension, 0.0));
        $result = array_fill(0, $dimension, 0.0);

        foreach ($matrix as $rowIndex => $row) {
            foreach ($row as $left => $leftValue) {
                $result[$left] += $leftValue * $targets[$rowIndex];

                foreach ($row as $right => $rightValue) {
                    $normal[$left][$right] += $leftValue * $rightValue;
                }
            }
        }

        for ($index = 0; $index < $dimension; $index++) {
            $normal[$index][$index] += 0.0001;
        }

        for ($column = 0; $column < $dimension; $column++) {
            $pivot = $column;

            for ($row = $column + 1; $row < $dimension; $row++) {
                if (abs($normal[$row][$column]) > abs($normal[$pivot][$column])) {
                    $pivot = $row;
                }
            }

            if (abs($normal[$pivot][$column]) < 0.00000001) {
                return null;
            }

            if ($pivot !== $column) {
                [$normal[$column], $normal[$pivot]] = [$normal[$pivot], $normal[$column]];
                [$result[$column], $result[$pivot]] = [$result[$pivot], $result[$column]];
            }

            $divisor = $normal[$column][$column];

            for ($index = $column; $index < $dimension; $index++) {
                $normal[$column][$index] /= $divisor;
            }

            $result[$column] /= $divisor;

            for ($row = 0; $row < $dimension; $row++) {
                if ($row === $column) {
                    continue;
                }

                $factor = $normal[$row][$column];

                for ($index = $column; $index < $dimension; $index++) {
                    $normal[$row][$index] -= $factor * $normal[$column][$index];
                }

                $result[$row] -= $factor * $result[$column];
            }
        }

        return $result;
    }

    private function holtLinear(array $values, int $horizon): array
    {
        $count = count($values);

        if ($count < 3) {
            return ['available' => false, 'values' => [], 'parameters' => []];
        }

        $best = null;

        for ($alpha = 0.1; $alpha <= 0.90001; $alpha += 0.1) {
            for ($beta = 0.1; $beta <= 0.50001; $beta += 0.1) {
                $level = (float) $values[0];
                $trend = (float) $values[1] - (float) $values[0];
                $sse = 0.0;

                for ($index = 1; $index < $count; $index++) {
                    $forecast = $level + $trend;
                    $error = (float) $values[$index] - $forecast;
                    $sse += $error * $error;
                    $previousLevel = $level;
                    $level = $alpha * (float) $values[$index] + (1 - $alpha) * ($level + $trend);
                    $trend = $beta * ($level - $previousLevel) + (1 - $beta) * $trend;
                }

                if ($best === null || $sse < $best['sse']) {
                    $best = [
                        'sse' => $sse,
                        'alpha' => round($alpha, 2),
                        'beta' => round($beta, 2),
                        'level' => $level,
                        'trend' => $trend,
                    ];
                }
            }
        }

        $result = [];

        for ($step = 1; $step <= $horizon; $step++) {
            $result[] = max(0.0, $best['level'] + ($step * $best['trend']));
        }

        return [
            'available' => true,
            'values' => $result,
            'parameters' => [
                'alpha' => $best['alpha'],
                'beta' => $best['beta'],
                'final_level' => round($best['level'], 2),
                'final_trend' => round($best['trend'], 2),
            ],
        ];
    }

    private function metrics(array $pairs): array
    {
        $count = count($pairs);
        $absoluteError = 0.0;
        $squaredError = 0.0;
        $percentError = 0.0;
        $symmetricError = 0.0;
        $bias = 0.0;
        $directionalHits = 0;
        $directionalTotal = 0;
        $toleranceHits = 0;

        foreach ($pairs as $pair) {
            $actual = $pair['actual'];
            $predicted = $pair['predicted'];
            $error = $predicted - $actual;

            $absoluteError += abs($error);
            $squaredError += $error * $error;
            $percentError += abs($error) / max(1.0, abs($actual));
            $bias += $error;
            $denominator = abs($actual) + abs($predicted);

            if ($denominator > 0) {
                $symmetricError += (200.0 * abs($error)) / $denominator;
            }

            if (abs($error) <= max(1.0, 0.1 * abs($actual))) {
                $toleranceHits++;
            }

            $actualDirection = $actual - $pair['previous'];
            $predictedDirection = $predicted - $pair['previous'];

            if ($actualDirection != 0 && $predictedDirection != 0) {
                $directionalTotal++;

                if ($this->sign($actualDirection) === $this->sign($predictedDirection)) {
                    $directionalHits++;
                }
            }
        }

        $mean = array_sum(array_column($pairs, 'actual')) / $count;
        $totalVariation = 0.0;

        foreach ($pairs as $pair) {
            $totalVariation += ($pair['actual'] - $mean) ** 2;
        }

        return [
            'mae' => round($absoluteError / $count, 2),
            'rmse' => round(sqrt($squaredError / $count), 2),
            'mape' => round(($percentError / $count) * 100, 2),
            'smape' => round(($symmetricError / $count), 2),
            'r2' => $totalVariation > 0 ? round(1 - ($squaredError / $totalVariation), 4) : null,
            'bias' => round($bias / $count, 2),
            'directional_accuracy' => $directionalTotal > 0 ? round(($directionalHits / $directionalTotal) * 100, 2) : null,
            'tolerance_accuracy' => round(($toleranceHits / $count) * 100, 2),
        ];
    }

    private function sign(float $value): int
    {
        return $value > 0 ? 1 : -1;
    }

    private function standardDeviation(array $values): float
    {
        $count = count($values);

        if ($count < 2) {
            return 0.0;
        }

        $mean = array_sum($values) / $count;
        $variance = 0.0;

        foreach ($values as $value) {
            $variance += ((float) $value - $mean) ** 2;
        }

        return sqrt($variance / ($count - 1));
    }
}
