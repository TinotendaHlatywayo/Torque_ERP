<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Customer;
use App\Models\CustomerRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CustomerRequestController extends Controller
{
    public function index(Request $request, Branch $branch): JsonResponse
    {
        $status = $request->query('status');
        $requests = $branch->customerRequests()
            ->with(['customer:id,name', 'product:id,name,sku', 'actor:id,name'])
            ->when(is_string($status) && in_array($status, [CustomerRequest::STATUS_OPEN, CustomerRequest::STATUS_FULFILLED, CustomerRequest::STATUS_DISMISSED], true),
                fn ($query) => $query->where('status', $status))
            ->orderByDesc('requested_at')
            ->orderByDesc('id')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return response()->json([
            'data' => $requests->getCollection()->map(fn (CustomerRequest $item): array => $this->payload($item)),
            'meta' => [
                'current_page' => $requests->currentPage(),
                'last_page' => $requests->lastPage(),
                'per_page' => $requests->perPage(),
                'total' => $requests->total(),
            ],
        ]);
    }

    public function store(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'string', Rule::exists('customers', 'id')->where(fn ($query) => $query->where('branch_id', $branch->id))],
            'product_id' => ['nullable', 'string', Rule::exists('products', 'id')->where(fn ($query) => $query->where('branch_id', $branch->id))],
            'requested_name' => ['required_without:product_id', 'nullable', 'string', 'max:180'],
            'vehicle_make' => ['nullable', 'string', 'max:120'],
            'vehicle_model' => ['nullable', 'string', 'max:120'],
            'was_in_stock' => ['nullable', 'boolean'],
            'quantity' => ['nullable', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'requested_at' => ['nullable', 'date'],
        ]);

        $product = isset($data['product_id']) ? Product::where('branch_id', $branch->id)->find($data['product_id']) : null;
        $customer = isset($data['customer_id']) ? Customer::where('branch_id', $branch->id)->find($data['customer_id']) : null;

        $requestedName = trim((string) ($data['requested_name'] ?? ''));
        if ($requestedName === '' && $product) {
            $requestedName = $product->name;
        }

        if ($requestedName === '') {
            return response()->json(['message' => 'The requested name field is required when no product is selected.'], 422);
        }

        $item = $branch->customerRequests()->create([
            'customer_id' => $customer?->id,
            'product_id' => $product?->id,
            'requested_name' => $requestedName,
            'vehicle_make' => $this->nullableString($data['vehicle_make'] ?? null),
            'vehicle_model' => $this->nullableString($data['vehicle_model'] ?? null),
            'was_in_stock' => (bool) ($data['was_in_stock'] ?? false),
            'quantity' => $data['quantity'] ?? 1,
            'notes' => $this->nullableString($data['notes'] ?? null),
            'status' => CustomerRequest::STATUS_OPEN,
            'requested_at' => $data['requested_at'] ?? now(),
            'actor_id' => $request->user()->id,
        ]);

        return response()->json(['data' => $this->payload($item->load(['customer:id,name', 'product:id,name,sku', 'actor:id,name']))], 201);
    }

    /** @return array<string, mixed> */
    private function payload(CustomerRequest $item): array
    {
        return [
            'id' => $item->id,
            'requested_name' => $item->requested_name,
            'vehicle_make' => $item->vehicle_make,
            'vehicle_model' => $item->vehicle_model,
            'was_in_stock' => (bool) $item->was_in_stock,
            'quantity' => (string) $item->quantity,
            'notes' => $item->notes,
            'status' => $item->status,
            'requested_at' => $item->requested_at?->toIso8601String(),
            'customer' => $item->relationLoaded('customer') ? $item->customer : null,
            'product' => $item->relationLoaded('product') ? $item->product : null,
            'actor' => $item->relationLoaded('actor') ? $item->actor : null,
            'created_at' => $item->created_at?->toIso8601String(),
        ];
    }

    private function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
