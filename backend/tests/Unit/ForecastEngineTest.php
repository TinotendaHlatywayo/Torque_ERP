<?php

namespace Tests\Unit;

use App\Support\ForecastEngine;
use PHPUnit\Framework\TestCase;

class ForecastEngineTest extends TestCase
{
    public function test_insufficient_history_returns_warning_without_forecast(): void
    {
        $result = (new ForecastEngine)->analyze([100, 120, 110], 7, 14, 28);

        $this->assertSame('insufficient', $result['status']);
        $this->assertNull($result['selected_model']);
        $this->assertSame([], $result['forecast']);
        $this->assertSame('insufficient_history', $result['warnings'][0]['code']);
    }

    public function test_strong_seasonal_series_selects_a_validated_model(): void
    {
        $values = [];

        for ($day = 0; $day < 56; $day++) {
            $values[] = 10000 + ($day % 7) * 1500 + (int) ($day * 40);
        }

        $result = (new ForecastEngine)->analyze($values, 14, 14, 28);

        $this->assertSame('ok', $result['status']);
        $this->assertNotNull($result['selected_model']);
        $this->assertCount(14, $result['forecast']);
        $this->assertGreaterThanOrEqual(3, count($result['evaluations']));
        $this->assertSame(28, $result['backtest']['origins']);

        $keys = array_column($result['evaluations'], 'key');
        $this->assertContains($result['selected_model']['key'], $keys);

        foreach ($result['evaluations'] as $evaluation) {
            $this->assertArrayHasKey('mae', $evaluation['metrics']);
            $this->assertArrayHasKey('rmse', $evaluation['metrics']);
            $this->assertArrayHasKey('mape', $evaluation['metrics']);
            $this->assertArrayHasKey('r2', $evaluation['metrics']);
            $this->assertArrayHasKey('directional_accuracy', $evaluation['metrics']);
        }

        foreach ($result['forecast'] as $point) {
            $this->assertLessThanOrEqual($point['predicted'], $point['upper']);
            $this->assertGreaterThanOrEqual($point['lower'], $point['predicted']);
        }
    }

    public function test_flat_series_warns_and_forecasts_a_constant_value(): void
    {
        $result = (new ForecastEngine)->analyze(array_fill(0, 30, 5000), 7, 14, 14);

        $this->assertSame('ok', $result['status']);
        $this->assertContains('low_variance_series', array_column($result['warnings'], 'code'));
        $this->assertCount(7, $result['forecast']);
        $this->assertEqualsCanonicalizing(
            array_column($result['forecast'], 'predicted'),
            array_fill(0, 7, 5000.0),
        );
    }
}
