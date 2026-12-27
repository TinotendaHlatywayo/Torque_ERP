<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Category;
use App\Models\CmsMedia;
use App\Models\CmsPageVersion;
use App\Models\Product;
use App\Models\ProductFitment;
use App\Models\Reservation;
use App\Models\User;
use App\Support\Decimal;
use App\Support\Money;
use App\Support\PaynowGateway;
use App\Support\ReservationService;
use App\Support\SiteContent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class PublicSiteController extends Controller
{
    public function __construct(
        private readonly ReservationService $reservations,
        private readonly PaynowGateway $paynow,
        private readonly SiteContent $siteContent,
    ) {}

    public static function flushCache(): void
    {
        Cache::forget('public:site:v2:none');

        foreach (Branch::query()->pluck('id') as $branchId) {
            Cache::forget('public:site:v2:'.$branchId);
        }
    }

    public function site(): JsonResponse
    {
        $branch = $this->branch();
        $cacheKey = 'public:site:v2:'.($branch?->id ?? 'none');

        $payload = Cache::remember($cacheKey, 300, function () use ($branch): array {
            $featured = $branch
                ? $this->visibleProducts($branch)->orderBy('products.name')->limit(4)->get()
                : collect();

            return [
                'branch' => [
                    'name' => $branch?->name ?? config('app.name', 'Taziva Motor Spares'),
                    'code' => $branch?->code ?? 'TMS',
                    'timezone' => $branch?->timezone ?? 'Africa/Harare',
                    'currency_code' => $branch?->currency_code ?? 'USD',
                ],
                'categories' => $this->categories($branch),
                'featured' => $featured->map(fn (Product $product): array => $this->productSummary($product))->values()->all(),
                'reservation_minutes' => max(1, min((int) config('catalog.reservation_expiration_minutes', 15), 1440)),
                'catalogue_ready' => $branch !== null,
                'content' => $this->siteContent(),
            ];
        });

        return response()->json($payload);
    }

    public function products(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
            'category' => ['nullable', 'string', 'max:160'],
            'categories' => ['nullable', 'string', 'max:500'],
            'page' => ['nullable', 'integer', 'min:1', 'max:10000'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
            'sort' => ['nullable', 'string', 'in:name,price_asc,price_desc,newest'],
            'in_stock' => ['nullable', 'boolean'],
            'make' => ['nullable', 'string', 'max:120'],
            'model' => ['nullable', 'string', 'max:160'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'engine' => ['nullable', 'string', 'max:160'],
        ]);
        $branch = $this->branch();
        $query = trim((string) ($data['q'] ?? ''));

        if (! $branch) {
            return response()->json([
                'data' => [],
                'meta' => [
                    'current_page' => (int) ($data['page'] ?? 1),
                    'last_page' => 1,
                    'per_page' => (int) ($data['per_page'] ?? 12),
                    'total' => 0,
                ],
                'categories' => [],
            ]);
        }

        $cacheKey = 'public:products:v2:'.$branch->id.':'.md5(json_encode($data));
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return response()->json($cached)->header('Cache-Control', 'public, max-age=60');
        }

        $products = $this->visibleProducts($branch);

        if (isset($data['category']) && $data['category'] !== '') {
            $category = Category::query()->where('branch_id', $branch->id)->where('slug', $data['category'])
                ->where('is_active', true)
                ->whereHas('products', fn (Builder $builder): Builder => $builder->where('is_active', true)->where('is_public', true))
                ->firstOrFail();
            $products->where('products.category_id', $category->id);
        }

        if (isset($data['categories']) && $data['categories'] !== '') {
            $categorySlugs = collect(explode(',', (string) $data['categories']))
                ->map(fn (string $slug): string => trim($slug))
                ->filter()
                ->take(12)
                ->values();
            $categoryIds = Category::query()->where('branch_id', $branch->id)->whereIn('slug', $categorySlugs)->pluck('id');
            $products->whereIn('products.category_id', $categoryIds);
        }

        if ($query !== '') {
            $products->where(function (Builder $search) use ($query): void {
                $search->where('products.name', 'like', '%'.$query.'%')
                    ->orWhere('products.public_description', 'like', '%'.$query.'%')
                    ->orWhere('products.sku', 'like', '%'.$query.'%')
                    ->orWhere('products.public_slug', 'like', '%'.$query.'%')
                    ->orWhere('products.family_name', 'like', '%'.$query.'%')
                    ->orWhereHas('category', fn (Builder $category): Builder => $category->where('name', 'like', '%'.$query.'%'));
            });
        }

        if ($request->boolean('in_stock')) {
            $products->whereHas('stockLevel', fn (Builder $stock): Builder => $stock->where('quantity_on_hand', '>', 0));
        }

        $make = trim((string) ($data['make'] ?? ''));
        $model = trim((string) ($data['model'] ?? ''));
        $year = isset($data['year']) ? (int) $data['year'] : null;
        $engine = trim((string) ($data['engine'] ?? ''));

        if ($make !== '' || $model !== '' || $year !== null || $engine !== '') {
            $products->whereHas('fitments', function (Builder $fitment) use ($branch, $make, $model, $year, $engine): void {
                $fitment->where('branch_id', $branch->id);

                if ($make !== '') {
                    $fitment->where('make', $make);
                }
                if ($model !== '') {
                    $fitment->where('model', $model);
                }
                if ($engine !== '') {
                    $fitment->where('engine', 'like', '%'.$engine.'%');
                }
                if ($year !== null) {
                    $fitment->where(fn (Builder $from): Builder => $from->whereNull('year_from')->orWhere('year_from', '<=', (string) $year))
                        ->where(fn (Builder $to): Builder => $to->whereNull('year_to')->orWhere('year_to', '>=', (string) $year));
                }
            });
        }

        $familyKey = 'COALESCE(products.family_slug, products.id)';

        $groups = (clone $products)
            ->reorder()
            ->setEagerLoads([])
            ->selectRaw("{$familyKey} as family_key")
            ->selectRaw('COALESCE(MIN(products.family_name), MIN(products.name)) as family_name')
            ->selectRaw('MIN(products.selling_price_minor) as from_price_minor')
            ->selectRaw('COUNT(*) as variant_count')
            ->selectRaw('MAX(products.created_at) as latest_at')
            ->groupByRaw($familyKey);

        match ($data['sort'] ?? 'name') {
            'price_asc' => $groups->orderByRaw('CASE WHEN from_price_minor IS NULL THEN 1 ELSE 0 END')->orderBy('from_price_minor'),
            'price_desc' => $groups->orderByRaw('CASE WHEN from_price_minor IS NULL THEN 1 ELSE 0 END')->orderByDesc('from_price_minor'),
            'newest' => $groups->orderByDesc('latest_at'),
            default => $groups->orderBy('family_name'),
        };

        $optionTotal = (clone $products)->count();

        $paginator = $groups
            ->paginate((int) ($data['per_page'] ?? 12), ['*'], 'page', (int) ($data['page'] ?? 1))
            ->withQueryString();

        $familyKeys = collect($paginator->items())->pluck('family_key')->all();

        $variants = (clone $products)
            ->reorder()
            ->where(function (Builder $family) use ($familyKeys): void {
                $family->whereIn('products.family_slug', $familyKeys)
                    ->orWhereIn('products.id', $familyKeys);
            })
            ->orderByRaw('CASE WHEN products.selling_price_minor IS NULL THEN 1 ELSE 0 END')
            ->orderBy('products.selling_price_minor')
            ->orderBy('products.name')
            ->get()
            ->groupBy(fn (Product $product): string => $product->family_slug ?? $product->id);

        $needle = mb_strtolower(trim((string) ($data['q'] ?? '')));

        $items = [];
        foreach ($paginator->items() as $group) {
            $familyVariants = $variants->get($group->family_key);

            if ($familyVariants === null || $familyVariants->isEmpty()) {
                continue;
            }

            $representative = $familyVariants->first();
            $highlight = $needle === '' ? null : $familyVariants->first(
                fn (Product $product): bool => str_contains(mb_strtolower($product->name), $needle)
                    || str_contains(mb_strtolower((string) $product->sku), $needle)
                    || str_contains(mb_strtolower((string) $product->public_slug), $needle),
            );

            $items[] = [
                ...$this->productSummary($representative),
                'family_key' => $group->family_key,
                'family_name' => $group->family_name,
                'variant_count' => (int) $group->variant_count,
                'from_price' => $group->from_price_minor !== null ? Money::format((int) $group->from_price_minor, $representative->currency_code) : '',
                'from_price_value' => $group->from_price_minor !== null ? (int) $group->from_price_minor : null,
                'highlight_slug' => $highlight?->public_slug,
                'variants' => $familyVariants->map(fn (Product $product): array => [
                    ...$this->productSummary($product),
                    'ref' => $product->sku,
                    'stock_status' => $this->stockStatus($product),
                ])->values()->all(),
            ];
        }

        $payload = [
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'option_total' => $optionTotal,
            ],
            'categories' => $this->categories($branch),
        ];
        Cache::put($cacheKey, $payload, 120);

        return response()->json($payload)->header('Cache-Control', 'public, max-age=60');
    }

    public function product(string $publicSlug): JsonResponse
    {
        $branch = $this->branch();
        if (! $branch) {
            abort(404);
        }

        $product = Product::query()->whereIn('branch_id', $this->storefrontBranches()->pluck('id')->all() ?: [$branch->id])->where('public_slug', $publicSlug)
            ->with([
                'category:id,name,slug,is_active',
                'publicImage',
                'stockLevel',
                'baseUnit:id,name',
                'units' => fn ($query) => $query->where('is_active', true)->with('unit:id,name'),
            ])->orderByRaw('CASE WHEN branch_id = ? THEN 0 ELSE 1 END', [$branch->id])->firstOrFail();
        abort_unless($product->is_public && $product->public_description, 404);
        abort_unless($product->is_active, 410);
        abort_if($product->category && ! $product->category->is_active, 410);

        $related = $this->visibleProducts($branch)
            ->where('products.category_id', $product->category_id)
            ->where('products.id', '<>', $product->id)
            ->orderBy('products.name')->limit(4)->get();

        $fitments = $product->fitments()->where('branch_id', $branch->id)
            ->orderBy('make')->orderBy('model')->orderBy('year_from')
            ->get(['make', 'model', 'year_from', 'year_to', 'engine']);
        $oemRefs = $product->oemRefs()->where('branch_id', $branch->id)
            ->orderBy('oem_number')
            ->get(['oem_number', 'brand']);

        return response()->json([
            'product' => [
                ...$this->productSummary($product),
                'public_description' => $product->public_description,
                'fitments' => $fitments->map(fn (ProductFitment $fitment): array => [
                    'make' => $fitment->make,
                    'model' => $fitment->model,
                    'year_from' => $fitment->year_from,
                    'year_to' => $fitment->year_to,
                    'engine' => $fitment->engine,
                ])->values()->all(),
                'oem_refs' => $oemRefs->map(fn ($ref): array => [
                    'oem_number' => $ref->oem_number,
                    'brand' => $ref->brand,
                ])->values()->all(),
            ],
            'related' => $related->map(fn (Product $item): array => $this->productSummary($item))->values()->all(),
            'can_reserve' => $this->canReserve($product),
        ]);
    }

    public function page(string $slug): JsonResponse
    {
        $version = CmsPageVersion::query()->where('slug', $slug)
            ->whereHas('page', function (Builder $query): void {
                $query->whereNotNull('published_version')
                    ->whereColumn('cms_pages.published_version', 'cms_page_versions.version');
            })->firstOrFail();
        $media = CmsMedia::query()->whereIn('id', $version->media_ids ?? [])->get()->keyBy('id');
        $sections = collect($version->sections ?? [])
            ->map(function (array $section) use ($media): array {
                $image = isset($section['media_id']) ? $media->get($section['media_id']) : null;

                return [
                    'type' => $section['type'],
                    'heading' => $section['heading'] ?? '',
                    'body' => $section['body'] ?? '',
                    'image_url' => $this->imageUrl($image),
                    'alt' => $section['alt'] ?? null,
                ];
            })->values()->all();

        return response()->json([
            'page' => [
                'title' => $version->title,
                'slug' => $version->slug,
                'sections' => $sections,
            ],
        ]);
    }

    public function startReservation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_slug' => ['required', 'string', 'max:180'],
        ]);
        $branch = $this->branch();
        if (! $branch) {
            abort(503, 'No active storefront branch is configured.');
        }

        $product = $this->reservationProduct($branch, $data['product_slug']);
        abort_unless($this->canReserve($product), 404);

        return response()->json([
            'idempotency_key' => (string) Str::uuid(),
            'product' => [
                'slug' => $product->public_slug,
                'name' => $product->name,
                'price' => Money::format($product->selling_price_minor, $product->currency_code),
                'price_value' => $product->selling_price_minor,
                'currency_code' => $product->currency_code,
                'can_reserve' => true,
            ],
        ]);
    }

    public function createReservation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_slug' => ['required', 'string', 'max:180'],
            'idempotency_key' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:190', 'required_without:phone'],
            'phone' => ['nullable', 'string', 'max:40', 'regex:/^[+0-9() .-]+$/', 'required_without:email'],
            'quantity' => ['required', 'numeric', 'gt:0', 'max:1000000', 'regex:/^\d+(\.\d{1,4})?$/'],
        ]);
        $branch = $this->branch();
        if (! $branch) {
            abort(503, 'No active storefront branch is configured.');
        }

        $product = $this->reservationProduct($branch, $data['product_slug']);
        abort_if(
            (app()->isProduction() || $this->paynow->enabled()) && ! $this->paynow->readyFor($product->currency_code),
            503,
            'Paynow checkout requires a configured merchant account, matching currency, and public HTTPS APP_URL.',
        );

        $actor = Auth::guard('sanctum')->user();
        if (! $actor instanceof User) {
            $actor = $request->user();
        }

        try {
            $result = $this->reservations->create($branch, $product, [
                'name' => $data['name'],
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'quantity' => $data['quantity'],
            ], $data['idempotency_key'], $actor);
        } catch (ConflictHttpException $exception) {
            throw ValidationException::withMessages(['quantity' => $exception->getMessage()]);
        }

        $paymentUrl = $this->paynow->start($result['reservation'], $result['token']);
        $notice = $paymentUrl
            ? 'Continue to Paynow to complete payment for your reservation.'
            : ($this->paynow->enabled()
                ? 'Paynow could not start checkout. Your short stock hold remains active until it expires.'
                : 'Paynow checkout is not configured in this local preview. Your short stock hold remains active.');

        return response()->json([
            'token' => $result['token'],
            'status_url' => route('public.site.reservation.status', $result['token']),
            'payment_url' => $paymentUrl,
            'notice' => $notice,
            'reservation' => $this->createdReservationData($result['reservation']),
        ], 201);
    }

    public function status(string $token): JsonResponse
    {
        $reservation = $this->reservations->findByToken($token);
        $reservation->load('payment');
        if ($reservation->status === Reservation::STATUS_AWAITING_PAYMENT && $reservation->expires_at->isPast()) {
            $this->reservations->expireDue();
            $reservation->refresh();
        }

        return response()->json(['reservation' => $this->statusReservationData($reservation)]);
    }

    public function cancel(string $token): JsonResponse
    {
        $reservation = $this->reservations->cancel($token);
        $reservation->load('payment');

        return response()->json([
            'reservation' => $this->statusReservationData($reservation),
            'notice' => $reservation->status === Reservation::STATUS_CANCELLED
                ? 'Your reservation was cancelled and its stock hold was released.'
                : 'This reservation has already expired.',
        ]);
    }

    public function branches(): JsonResponse
    {
        $branch = $this->branch();

        if (! $branch) {
            return response()->json(['branches' => [], 'default_branch_id' => null]);
        }

        $branches = Branch::query()
            ->where('platform_id', $branch->platform_id)
            ->where('status', Branch::STATUS_ACTIVE)
            ->orderBy('name')
            ->get()
            ->map(fn (Branch $item): array => [
                'id' => $item->id,
                'name' => $item->name,
                'code' => $item->code,
                'slug' => $item->slug,
                'currency_code' => $item->currency_code,
                'timezone' => $item->timezone,
                'is_storefront' => $item->is($branch),
            ])
            ->values()
            ->all();

        return response()->json(['branches' => $branches, 'default_branch_id' => $branch->id]);
    }

    public function vehicleOptions(): JsonResponse
    {
        $branch = $this->branch();

        if (! $branch) {
            return response()->json(['vehicles' => []]);
        }

        $cacheKey = 'public:vehicle-options:v2:'.$branch->id;
        $vehicles = Cache::remember($cacheKey, 300, function () use ($branch): array {
            $productIds = $this->visibleProducts($branch)->pluck('products.id');

            return ProductFitment::query()
                ->whereIn('branch_id', $this->storefrontBranches()->pluck('id')->all() ?: [$branch->id])
                ->whereIn('product_id', $productIds)
                ->get(['make', 'model', 'year_from', 'year_to', 'engine'])
                ->map(fn (ProductFitment $fitment): array => [
                    'make' => $fitment->make,
                    'model' => $fitment->model,
                    'year_from' => $fitment->year_from !== null ? (int) $fitment->year_from : null,
                    'year_to' => $fitment->year_to !== null ? (int) $fitment->year_to : null,
                    'engine' => $fitment->engine,
                ])
                ->unique(fn (array $item): string => implode('|', [$item['make'], $item['model'], $item['year_from'], $item['year_to'], $item['engine']]))
                ->sortBy(fn (array $item): string => mb_strtolower($item['make'].'|'.$item['model'].'|'.($item['year_from'] ?? 0)))
                ->values()
                ->all();
        });

        return response()->json(['vehicles' => $vehicles])->header('Cache-Control', 'public, max-age=120');
    }

    private function branch(): ?Branch
    {
        return Branch::query()->where('slug', config('catalog.public_branch_slug'))
            ->where('status', Branch::STATUS_ACTIVE)->first()
            ?? Branch::query()->where('status', Branch::STATUS_ACTIVE)->orderBy('id')->first();
    }

    private function storefrontBranches(): Collection
    {
        $branch = $this->branch();
        if (! $branch) {
            return collect();
        }

        return Branch::query()
            ->where('platform_id', $branch->platform_id)
            ->where('status', Branch::STATUS_ACTIVE)
            ->orderBy('id')
            ->get();
    }

    /** @return array<int, array{name: string, slug: string}> */
    private function siteContent(): array
    {
        $content = $this->siteContent->content();

        return ['text' => $content, 'images' => $this->siteContent->images($content)];
    }

    private function categories(?Branch $branch): array
    {
        $branchIds = $this->storefrontBranches()->pluck('id')->all();
        if ($branchIds === []) {
            return [];
        }

        return Category::query()->whereIn('branch_id', $branchIds)->where('is_active', true)
            ->whereHas('products', fn (Builder $builder): Builder => $builder
                ->whereIn('branch_id', $branchIds)->where('is_active', true)->where('is_public', true))
            ->orderBy('name')->get(['name', 'slug'])
            ->unique('slug')
            ->map(fn (Category $category): array => ['name' => $category->name, 'slug' => $category->slug])
            ->values()
            ->all();
    }

    private function visibleProducts(Branch $branch): Builder
    {
        $branchIds = $this->storefrontBranches()->pluck('id')->all();
        if ($branchIds === []) {
            $branchIds = [$branch->id];
        }

        return Product::query()->whereIn('products.branch_id', $branchIds)
            ->where('products.is_active', true)->where('products.is_public', true)->where('products.is_listed', true)
            ->whereNotNull('products.public_slug')->whereNotNull('products.public_description')
            ->where(function (Builder $builder): void {
                $builder->whereNull('products.category_id')
                    ->orWhereHas('category', fn (Builder $category): Builder => $category->where('is_active', true));
            })
            ->with([
                'category:id,name,slug,is_active',
                'publicImage',
                'stockLevel',
                'baseUnit:id,name',
                'units' => fn ($query) => $query->where('is_active', true)->with('unit:id,name'),
            ]);
    }

    /**
     * @return array{id: string, name: string, slug: string, category_name: ?string, category_slug: ?string, short_description: string, price: string, price_value: int, currency_code: string, image_url: ?string, image_alt: ?string, can_reserve: bool}
     */
    private function productSummary(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->public_slug,
            'category_name' => $product->category?->name,
            'category_slug' => $product->category?->slug,
            'short_description' => Str::limit((string) $product->public_description, 155),
            'price' => $product->selling_price_minor !== null ? Money::format((int) $product->selling_price_minor, $product->currency_code) : '',
            'price_value' => $product->selling_price_minor !== null ? (int) $product->selling_price_minor : null,
            'currency_code' => $product->currency_code,
            'image_url' => $this->productImageUrl($product),
            'image_alt' => $product->public_image_alt,
            'can_reserve' => $this->canReserve($product),
            'specs' => $this->productSpecs($product),
            ...$this->lowStock($product),
        ];
    }

    private function productSpecs(Product $product): array
    {
        $specs = [];
        $category = $product->category?->name;

        if ($category) {
            $specs[] = $category;
        }

        if ($product->sku) {
            $specs[] = 'Ref '.$product->sku;
        }

        $baseUnit = $product->relationLoaded('baseUnit') ? $product->baseUnit : $product->baseUnit()->first();

        if ($baseUnit?->name) {
            $specs[] = $baseUnit->name;
        }

        $units = $product->relationLoaded('units') ? $product->units : collect();

        foreach ($units as $unit) {
            $unitName = $unit->unit?->name;

            if (! $unitName) {
                continue;
            }

            $specs[] = Decimal::trim((string) $unit->conversion_factor).' '.$unitName;
        }

        return array_values(array_unique(array_filter($specs)));
    }

    private function lowStock(Product $product): array
    {
        if (! $this->canReserve($product)) {
            return ['low_stock' => false, 'low_stock_quantity' => null];
        }

        $level = $product->relationLoaded('stockLevel') ? $product->stockLevel : $product->stockLevel()->first();

        if (! $level) {
            return ['low_stock' => false, 'low_stock_quantity' => null];
        }

        $available = bcsub((string) $level->quantity_on_hand, (string) $level->quantity_reserved, 4);
        $reorderLevel = (string) ($level->reorder_level ?? '0');
        $threshold = bccomp($reorderLevel, '0', 4) > 0
            ? $reorderLevel
            : (string) config('catalog.low_stock_threshold', 3);

        if (bccomp($available, $threshold, 4) > 0) {
            return ['low_stock' => false, 'low_stock_quantity' => null];
        }

        return [
            'low_stock' => true,
            'low_stock_quantity' => max(1, (int) floor((float) $available)),
        ];
    }

    private function stockStatus(Product $product): string
    {
        $level = $product->relationLoaded('stockLevel') ? $product->stockLevel : $product->stockLevel()->first();

        if (! $level) {
            return 'out_of_stock';
        }

        $available = bcsub((string) $level->quantity_on_hand, (string) $level->quantity_reserved, 4);

        if (bccomp($available, '0', 4) <= 0) {
            return 'out_of_stock';
        }

        return $this->lowStock($product)['low_stock'] ? 'low_stock' : 'in_stock';
    }

    private function imageUrl(?CmsMedia $media): ?string
    {
        if (! $media) {
            return null;
        }

        $variants = $media->variants ?? [];
        $preferred = $media->preferred_variant;
        $variant = $preferred && isset($variants[$preferred])
            ? $preferred
            : (isset($variants['960_webp']) ? '960_webp' : (isset($variants['960_avif']) ? '960_avif' : 'original'));

        return route('public.media', [$media->id, str_replace('_', '-', $variant)]);
    }

    private function productImageUrl(Product $product): ?string
    {
        $imageUrl = $product->public_image_url;

        if (! $imageUrl) {
            return $this->imageUrl($product->publicImage);
        }

        if (str_starts_with($imageUrl, '/') && ! str_starts_with($imageUrl, '//')) {
            return $imageUrl;
        }

        return $imageUrl;
    }

    private function canReserve(Product $product): bool
    {
        if (! $product->track_stock) {
            return false;
        }

        $level = $product->relationLoaded('stockLevel') ? $product->stockLevel : $product->stockLevel()->first();
        if (! $level) {
            return false;
        }

        return bccomp(bcsub((string) $level->quantity_on_hand, (string) $level->quantity_reserved, 4), '0', 4) > 0;
    }

    private function reservationProduct(Branch $branch, string $slug): Product
    {
        $product = Product::query()->where('branch_id', $branch->id)->where('public_slug', $slug)
            ->where('is_public', true)->where('is_active', true)->where('track_stock', true)
            ->with(['category:id,name,slug,is_active', 'stockLevel'])->firstOrFail();
        abort_if($product->category && ! $product->category->is_active, 404);

        return $product;
    }

    /** @return array{number: string, status: string, amount: string, currency_code: string, expires_at: ?string} */
    private function createdReservationData(Reservation $reservation): array
    {
        return [
            'number' => $reservation->reservation_number,
            'status' => $reservation->status,
            'amount' => Money::format($reservation->amount_minor, $reservation->currency_code),
            'currency_code' => $reservation->currency_code,
            'expires_at' => $reservation->expires_at?->toIso8601String(),
        ];
    }

    /** @return array{number: string, product_name: string, quantity: string, amount: string, currency_code: string, status: string, payment_status: ?string, expires_at: ?string, can_cancel: bool} */
    private function statusReservationData(Reservation $reservation): array
    {
        return [
            'number' => $reservation->reservation_number,
            'product_name' => $reservation->product_name,
            'quantity' => Decimal::trim((string) $reservation->quantity),
            'amount' => Money::format($reservation->amount_minor, $reservation->currency_code),
            'currency_code' => $reservation->currency_code,
            'status' => $reservation->status,
            'payment_status' => $reservation->payment?->status,
            'expires_at' => $reservation->expires_at?->toIso8601String(),
            'can_cancel' => $reservation->status === Reservation::STATUS_AWAITING_PAYMENT && $reservation->expires_at?->isFuture() === true,
        ];
    }
}
