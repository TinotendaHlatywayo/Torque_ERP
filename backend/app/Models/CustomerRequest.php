<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerRequest extends Model
{
    use HasUlids;

    public const STATUS_OPEN = 'open';

    public const STATUS_FULFILLED = 'fulfilled';

    public const STATUS_DISMISSED = 'dismissed';

    protected $fillable = [
        'branch_id',
        'customer_id',
        'product_id',
        'requested_name',
        'vehicle_make',
        'vehicle_model',
        'was_in_stock',
        'quantity',
        'notes',
        'status',
        'is_demo',
        'requested_at',
        'actor_id',
    ];

    protected $casts = [
        'quantity' => 'decimal:4',
        'was_in_stock' => 'boolean',
        'is_demo' => 'boolean',
        'requested_at' => 'datetime',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
