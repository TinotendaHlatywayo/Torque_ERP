<?php

return [
    'financial' => [
        'history_window_days' => 90,
    ],
    'forecast' => [
        'history_window_days' => 90,
        'horizon_days' => 14,
        'minimum_observations' => 14,
        'backtest_origins' => 28,
    ],
];
