@php
    $siteData = $siteData ?? [];
    $text = $siteData['content']['text'] ?? [];
    $siteImages = $siteImages ?? [];
    $frontendUrl = rtrim(config('app.frontend_url'), '/');

    $siteImageUrl = function (string $key, string $fallback): string {
        return (string) ($siteImages[$key]['url'] ?? $fallback);
    };
    $siteImageAlt = function (string $key, string $fallback): string {
        return (string) ($siteImages[$key]['alt'] ?? $fallback);
    };

    $logoUrl = $siteImageUrl('logo_media_id', asset('tms_logo_transparent.png'));
    $logoAlt = $siteImageAlt('logo_media_id', 'Taziva Motor Spares');
    $faviconUrl = $siteImageUrl('favicon_media_id', asset('tms_logo_transparent.png'));

    $heroKeys = [
        'home_hero_media_id',
        'home_hero_slide_2_media_id',
        'home_hero_slide_3_media_id',
        'home_hero_slide_4_media_id',
        'home_hero_slide_5_media_id',
        'home_hero_slide_6_media_id',
        'home_hero_slide_7_media_id',
        'home_hero_slide_8_media_id',
        'home_hero_slide_9_media_id',
        'home_hero_slide_10_media_id',
    ];
    $heroImages = [];
    foreach ($heroKeys as $index => $key) {
        $heroImages[] = $siteImageUrl($key, asset(sprintf('images/site/hero-slide-%02d.jpg', $index + 1)));
    }

    $categoryNames = collect($siteData['categories'] ?? [])
        ->pluck('name')
        ->filter()
        ->values();
    if ($categoryNames->isEmpty()) {
        $categoryNames = collect(['Brakes', 'Electrical', 'Filters', 'Suspension']);
    }

    $productImages = collect($products);
    $tileImage = (string) ($productImages->firstWhere('category_name', 'Brakes')['image_url']
        ?? $productImages->first()['image_url']
        ?? asset('images/products/brake-pad-set.jpg'));
    $productsWithUrls = $productImages->map(function (array $product): array {
        $product['reservation_url'] = route('reservation.form', ['publicSlug' => $product['slug']]);

        return $product;
    })->values()->all();

    $homeData = [
        'products' => $productsWithUrls,
        'categories' => $siteData['categories'] ?? [],
        'branch' => $siteData['branch'] ?? [],
        'reservation_minutes' => $siteData['reservation_minutes'] ?? 15,
        'frontend_url' => $frontendUrl,
        'currency' => $siteData['branch']['currency_code'] ?? 'USD',
        'fallback_image' => asset('images/products/air-filter.jpg'),
        'tile_image' => $tileImage,
        'hero_images' => $heroImages,
    ];
@endphp
<!doctype html>
<html lang="en-ZW">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="index, follow">
    <meta name="description" content="Find genuine motor spares, check fitment and reserve stock at your branch with Taziva Motor Spares.">
    <meta name="theme-color" content="#071f20">
    <link rel="canonical" href="{{ rtrim(config('app.url'), '/') }}/">
    <link rel="icon" href="{{ $faviconUrl }}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/public-home.css') }}">
    <title>Taziva Motor Spares | Genuine Motor Parts</title>
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Taziva Motor Spares">
    <meta property="og:title" content="Taziva Motor Spares | Genuine Motor Parts">
    <meta property="og:description" content="Find genuine motor spares, check fitment and reserve stock at your branch.">
    <meta property="og:url" content="{{ rtrim(config('app.url'), '/') }}/">
    <meta property="og:image" content="{{ asset('images/torqueerp-social.svg') }}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:locale" content="en_ZW">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">{!! json_encode([
        '@'.'context' => 'https://schema.org',
        '@type' => 'AutoPartsStore',
        'name' => 'Taziva Motor Spares',
        'url' => rtrim(config('app.url'), '/').'/',
        'description' => 'Motor spares retailer in Rusape, Zimbabwe.',
        'address' => [
            '@type' => 'PostalAddress',
            'addressLocality' => 'Rusape',
            'addressCountry' => 'ZW',
        ],
    ], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
</head>
<body>
<div class="homepage">
    <div id="bar" aria-hidden="true"></div>
    <a class="skip" href="#parts">Skip to parts</a>

    <header class="top">
        <div class="wrap">
            <a href="#top" aria-label="Taziva Motor Spares home">
                <img src="{{ $logoUrl }}" alt="{{ $logoAlt }}">
            </a>
            <nav aria-label="Main">
                <a href="#parts">Parts</a>
                <a href="#categories">Categories</a>
                <a href="#how">How it works</a>
                <a href="#contact">Contact</a>
            </nav>
            <button type="button" class="kbd" id="openSearch" aria-label="Search parts">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
                <span>Search parts</span><kbd>/</kbd>
            </button>
            <button type="button" class="tg" id="theme" aria-label="Toggle dark mode">&#9790;</button>
            <button type="button" class="cart" data-cart aria-label="Open cart">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 3h3.2l3 11.5h10.8L22 6.5H5.2"/><circle cx="9.5" cy="19.5" r="1.8"/><circle cx="17" cy="19.5" r="1.8"/></svg>
                <b id="count" hidden>0</b><span id="total">$0.00</span>
            </button>
        </div>
    </header>

    <main id="top">
        <div class="top-area">
            <div class="bgshow" id="bgshow" aria-hidden="true"></div>
            <section class="wrap hero" aria-labelledby="home-title">
                <div>
                    <h1 id="home-title">The right part.<br><span>The right price.</span></h1>
                    <p class="lede">See what is on the shelf before you travel. Order online and pay when you collect, or hold a short-stock part for {{ $homeData['reservation_minutes'] }} minutes.</p>
                    <div class="finder">
                        <label>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#566666" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
                            <input id="q" autocomplete="off" placeholder="Part, brand or vehicle, e.g. brake pads" aria-label="Find a part">
                            <button type="button" class="btn cta" id="go">Find part</button>
                        </label>
                        <div class="results" id="results" hidden></div>
                        <div class="chips">
                            @foreach($categoryNames->take(4) as $name)
                                <a class="chip" href="#parts" data-cat="{{ e($name) }}">{{ e($name) }}</a>
                            @endforeach
                        </div>
                    </div>
                </div>
                <div class="stage show" id="hs" aria-roledescription="carousel" aria-label="Popular parts and prices"></div>
            </section>
            <div class="mq" aria-label="Makes we stock for"><div class="trk" id="mq"></div></div>
            <div class="chev" aria-hidden="true"></div>
        </div>

        <section class="s wrap" id="categories" aria-labelledby="categories-title">
            <div class="sh">
                <h2 id="categories-title">Start with the job, not the part number.</h2>
                <p>Every category reads from the branch catalogue, so prices match the counter.</p>
            </div>
            <div class="bento" id="bento"></div>
        </section>

        <section class="s wrap" id="parts" style="padding-top:0" aria-labelledby="parts-title">
            <div class="rule"><i aria-hidden="true"></i><span>Ready to collect at your branch</span></div>
            <div class="sh">
                <h2 id="parts-title">Fast movers, ready to collect.</h2>
                <p>Hover a photo for the specs. Stock bars show what is on the shelf today.</p>
                <div class="tools">
                    <div class="chips" id="filters" aria-label="Filter by category"></div>
                    <label class="sort">Sort
                        <select id="sort">
                            <option value="">Featured</option>
                            <option value="a">Price: low to high</option>
                            <option value="d">Price: high to low</option>
                        </select>
                    </label>
                    <span id="n" aria-live="polite"></span>
                </div>
            </div>
            <div class="grid" id="grid"></div>
        </section>

        <section class="proc" id="how" aria-labelledby="how-title">
            <div class="wrap">
                <h2 id="how-title">From search to the counter in three steps.</h2>
                <div class="steps" id="steps">
                    <div class="rail" aria-hidden="true"><div class="fill" id="fill" style="transform:scaleY(0)"></div></div>
                    <div class="step"><h3>Find the part</h3><p>Search the live catalogue, compare photos and prices, and check the stock bar.</p></div>
                    <div class="step"><h3>Order or hold it</h3><p>Add to cart, or hold a short-stock part for {{ $homeData['reservation_minutes'] }} minutes while you arrange the trip.</p></div>
                    <div class="step"><h3>Collect at your branch</h3><p>Show your order reference at the branch counter and pay on collection.</p></div>
                </div>
            </div>
        </section>

        <section class="s wrap faq" id="faq" aria-labelledby="faq-title">
            <h2 class="display" id="faq-title">Before you travel</h2>
            <div class="acc">
                <div class="ai">
                    <button type="button" aria-expanded="false"><span>How long does a hold last?</span><i aria-hidden="true"></i></button>
                    <div class="ap"><div><p>A hold keeps a short-stock part for {{ $homeData['reservation_minutes'] }} minutes while you arrange the trip to your branch.</p></div></div>
                </div>
                <div class="ai">
                    <button type="button" aria-expanded="false"><span>When do I pay?</span><i aria-hidden="true"></i></button>
                    <div class="ap"><div><p>On collection, at the branch counter. Nothing is charged online.</p></div></div>
                </div>
                <div class="ai">
                    <button type="button" aria-expanded="false"><span>Will it fit my vehicle?</span><i aria-hidden="true"></i></button>
                    <div class="ap"><div><p>Ask at the counter. The team can confirm the fit before you pay.</p></div></div>
                </div>
                <div class="ai">
                    <button type="button" aria-expanded="false"><span>Are prices the same as in the branch?</span><i aria-hidden="true"></i></button>
                    <div class="ap"><div><p>Stock and prices come from the branch catalogue, so what you see is what the counter shows.</p></div></div>
                </div>
            </div>
        </section>

        <div class="wrap" id="contact">
            <div class="band">
                <h2>Staff? Manage stock and reservations.</h2>
                <div class="band-actions">
                    <a class="btn cta" href="#parts">Continue shopping</a>
                    <a class="btn dk" href="{{ $frontendUrl }}/login">Team sign in</a>
                </div>
            </div>
        </div>
    </main>

    <footer>
        <div class="wrap">
            <div>
                <span class="lg"><img src="{{ $logoUrl }}" alt="{{ $logoAlt }}"></span>
                <p>Genuine parts at one place. Order online, collect from your nearest branch.</p>
            </div>
            <ul>
                <li><b>Shop</b></li>
                <li><a href="#parts">All spares</a></li>
                <li><a href="#contact">Your cart</a></li>
                <li><a href="{{ $frontendUrl }}/login">Orders and reservations</a></li>
            </ul>
            <ul>
                <li><b>Company</b></li>
                <li><a href="#parts">Products</a></li>
                <li><a href="#how">Services</a></li>
                <li><a href="#faq">About us</a></li>
                <li><a href="#contact">Contact us</a></li>
            </ul>
        </div>
    </footer>

    <dialog id="dlg" aria-labelledby="dt">
        <button type="button" class="x" data-close aria-label="Close">&times;</button>
        <div id="dlgBody"></div>
    </dialog>
    <dialog id="cartDlg" class="drawer" aria-label="Your cart">
        <div id="cartBody"></div>
    </dialog>
    <button type="button" id="mbar" data-cart hidden></button>
    <button type="button" id="up" aria-label="Back to top"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>
    <div class="toast" id="toast" role="status" hidden></div>

    <script id="home-data" type="application/json">
        {!! json_encode($homeData, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}
    </script>
    <script src="{{ asset('js/public-home.js') }}" defer></script>
</div>
</body>
</html>
