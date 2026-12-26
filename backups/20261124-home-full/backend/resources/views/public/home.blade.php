@php
    $text = $siteData['content']['text'] ?? [];
    $siteImages = $siteImages ?? [];
    $slides = [
        $siteImages['home_hero_media_id']['url'] ?? asset('images/site/hero-slide-01.jpg'),
        $siteImages['home_hero_slide_2_media_id']['url'] ?? asset('images/site/hero-slide-02.jpg'),
        $siteImages['home_hero_slide_3_media_id']['url'] ?? asset('images/site/hero-slide-03.jpg'),
        $siteImages['home_hero_slide_4_media_id']['url'] ?? asset('images/site/hero-slide-04.jpg'),
        $siteImages['home_hero_slide_5_media_id']['url'] ?? asset('images/site/hero-slide-05.jpg'),
    ];
    $brands = [
        'Toyota' => 'M12 3.848C5.223 3.848 0 7.298 0 12c0 4.702 5.224 8.152 12 8.152S24 16.702 24 12c0-4.702-5.223-8.152-12-8.152zm7.334 3.839c0 1.08-1.725 1.913-4.488 2.246-.26-2.58-1.005-4.279-1.963-4.913 2.948.184 6.45 1.227 6.45 2.667zM12 16.401c-.96 0-1.746-1.5-1.808-4.389.577.047 1.18.072 1.808.072.628 0 1.23-.025 1.807-.072-.061 2.89-.847 4.389-1.807 4.389zm0-6.308c-.59 0-1.155-.019-1.69-.054.261-1.728.92-3.15 1.69-3.15.77 0 1.428 1.422 1.689 3.15-.535.034-1.099.054-1.689.054zm-.882-5.075c-.956.633-1.706 2.333-1.964 4.915C6.391 9.6 4.665 8.767 4.665 7.687c0-1.44 3.504-2.49 6.453-2.669zM2.037 11.68a5.265 5.265 0 011.048-3.164c.27 1.547 2.522 2.881 5.972 3.37V12c0 3.772.879 6.203 2.087 6.97-5.107-.321-9.107-3.48-9.107-7.29zm10.823 7.29c1.207-.767 2.087-3.198 2.087-6.97v-.115c3.447-.488 5.704-1.826 5.972-3.37a5.26 5.26 0 011.049 3.165c-.004 3.81-4.008 6.969-9.109 7.29z',
        'Nissan' => 'M20.576 14.955l-.01.028c-1.247 3.643-4.685 6.086-8.561 6.086-3.876 0-7.32-2.448-8.562-6.09l-.01-.029H.71v.329l1.133.133c.7.08.847.39 1.038.78l.048.096c1.638 3.495 5.204 5.752 9.08 5.752 3.877 0 7.443-2.257 9.081-5.747l.048-.095c.19-.39.338-.7 1.038-.781l1.134-.134v-.328zM3.443 9.012c1.247-3.643 4.686-6.09 8.562-6.09 3.876 0 7.319 2.447 8.562 6.09l.01.028h2.728v-.328l-1.134-.133c-.7-.081-.847-.39-1.038-.781l-.047-.096C19.448 4.217 15.88 1.96 12.005 1.96c-3.881 0-7.443 2.257-9.081 5.752l-.048.095c-.19.39-.338.7-1.038.781l-1.133.133v.329h2.724zM0 13.393h.619v-2.095l2.076 2.095h.781v-2.795h-.619v2.085L.795 10.598H0z',
        'Mazda' => 'M11.999 12.876c-.036 0-.105-.046-.222-.26a7.531 7.531 0 00-1.975-2.353A8.255 8.255 0 007.7 9.065a17.945 17.945 0 00-.345-.136c-1.012-.4-2.061-.813-3.035-1.377A8.982 8.982 0 014 7.362c.194-.34.42-.665.67-.962a6.055 6.055 0 011.253-1.131 7.126 7.126 0 011.618-.806c1.218-.434 2.677-.647 4.458-.649 1.783.002 3.241.215 4.459.65a7.097 7.097 0 011.619.805c.471.319.892.699 1.253 1.13.25.298.475.623.67.963-.103.064-.212.129-.32.192-.976.564-2.023.977-3.037 1.376l-.345.136a8.26 8.26 0 00-2.1 1.198 7.519 7.519 0 00-1.975 2.354c-.117.213-.187.259-.224.259m0 7.072c-1.544-.002-2.798-.129-3.83-.387-1.013-.252-1.855-.64-2.576-1.188a5.792 5.792 0 01-1.392-1.537 7.607 7.607 0 01-.81-1.768 10.298 10.298 0 01-.467-2.983c0-.674.047-1.313.135-1.901 1.106.596 2.153.895 3.08 1.16l.215.06c1.29.371 2.314.857 3.135 1.488.475.368.89.793 1.23 1.264.369.508.663 1.088.877 1.725.096.289.2.468.403.468.207 0 .308-.18.405-.468a6.124 6.124 0 012.107-2.988c.82-.632 1.845-1.118 3.135-1.489l.216-.06c.926-.265 1.973-.564 3.078-1.16.09.589.136 1.227.136 1.9 0 .458-.046 1.664-.465 2.984a7.626 7.626 0 01-.809 1.768 5.789 5.789 0 01-1.396 1.537c-.723.548-1.565.936-2.574 1.188-1.035.258-2.288.385-3.833.387m9.692-14.556c-1.909-2.05-4.99-2.99-9.692-2.995-4.7.005-7.781.944-9.69 2.994C.89 6.913 0 9.018 0 11.874c0 1.579.39 5.6 3.564 7.676 1.9 1.242 4.354 2.046 8.435 2.052 4.083-.006 6.536-.81 8.437-2.052C23.609 17.474 24 13.452 24 11.874c0-2.848-.897-4.968-2.31-6.483Z',
        'Honda' => 'M23.902 6.87c-.33-3.218-2.47-3.895-4.354-4.204-.946-.16-2.63-.3-3.716-.34-.946-.06-3.168-.09-3.835-.09-.657 0-2.89.03-3.835.09-1.076.04-2.77.18-3.716.34C2.563 2.985.42 3.66.092 6.87c-.08.877-.1 2.023-.09 3.248.03 2.031.2 3.406.3 4.363.07.657.338 2.62.687 3.636.478 1.395.916 1.803 1.424 2.222.937.757 2.471.996 2.79 1.056 1.733.31 5.24.368 6.784.368 1.544 0 5.05-.05 6.784-.368.329-.06 1.863-.29 2.79-1.056.508-.419.946-.827 1.424-2.222.35-1.016.628-2.979.698-3.636.1-.957.279-2.332.299-4.363.04-1.225.01-2.371-.08-3.248m-5.202-8.39c-.548 2.462-.767 3.588-1.216 5.37-.428 1.715-.767 3.298-1.335 4.065-.587.777-1.365.947-1.893 1.006-.279.03-.478.04-1.066.05-.596 0-.796-.02-1.075-.05-.528-.06-1.315-.229-1.892-1.006-.578-.767-.907-2.35-1.335-4.064-.47-1.773-.678-2.91-1.236-5.37 0 0-.548.02-.797.04-.329.02-.588.05-.867.09.343 5.372.692 11.079 1.126 16.13a21.983 21.983 0 002.39.169c.33-1.266.748-3.02 1.207-3.767.378-.608.966-.677 1.295-.717.518-.07.956-.08 1.165-.08.2-.01.637 0 1.165.08.33.05.917.11 1.295.717.47.747.877 2.5 1.206 3.766 0 0 .358-.01 1.165-.05.41-.018.82-.058 1.226-.12.458-5.39.785-10.728 1.126-16.128-.28-.04-.538-.07-.867-.09-.23-.02-.787-.04-.787-.04z',
        'Ford' => 'M12 8.236C5.872 8.236.905 9.93.905 12.002S5.872 15.767 12 15.767c6.127 0 11.094-1.693 11.094-3.765 0-2.073-4.967-3.766-11.094-3.766zm-5.698 6.24c-.656.005-1.233-.4-1.3-1.101a1.415 1.415 0 0 1 .294-1.02c.195-.254.525-.465.804-.517.09-.017.213-.006.264.054.079.093.056.194-.023.234-.213.109-.47.295-.597.55a.675.675 0 0 0 .034.696c.263.397.997.408 1.679-.225.169-.156.32-.304.473-.48.3-.344.4-.47.8-1.024.005-.006.006-.014.004-.018-.003-.007-.009-.01-.02-.01-.267.007-.5.087-.725.255-.065.048-.159.041-.2-.021-.046-.07-.013-.163.062-.215.363-.253.76-.298 1.166-.367 0 0 .028.002.051-.03.167-.213.292-.405.47-.621.178-.22.41-.42.586-.572.246-.212.404-.283.564-.37.043-.022-.005-.049-.018-.049-.896-.168-1.827-.386-2.717-.056-.616.23-.887.718-.757 1.045.093.231.397.27.683.13a1.55 1.55 0 0 0 .611-.544c.087-.134.27-.038.171.195-.26.611-.757 1.097-1.363 1.118-.516.016-.849-.363-.848-.831.002-.924 1.03-1.532 2.11-1.622 1.301-.108 2.533.239 3.825.395.989.12 1.938.123 2.932-.106.118-.025.2.05.193.168-.01.172-.143.337-.47.516-.373.204-.763.266-1.17.27-.984.008-1.901-.376-2.85-.582.002.041.012.091-.023.117-.525.388-1 .782-1.318 1.334-.011.013-.005.025.013.024.277-.015.525-.022.783-.042.045-.004.047-.015.043-.048a.64.64 0 0 1 .2-.558c.172-.153.387-.17.53-.06.16.126.147.353.058.523a.63.63 0 0 1-.382.31s-.03.006-.026.034c.006.043.2.151.217.18.017.027.008.07-.021.102a.123.123 0 0 1-.095.045c-.033 0-.053-.012-.096-.035a.92.92 0 0 1-.27-.217c-.024-.031-.037-.032-.099-.029-.279.017-.714.059-1.009.096-.071.008-.082.022-.096.047-.47.775-.972 1.61-1.523 2.17-.592.6-1.083.758-1.604.762zM12 7.5C5.34 7.5 0 9.497 0 12c0 2.488 5.383 4.5 12 4.5s12-2.02 12-4.5-5.383-4.5-12-4.5zm0 8.608C5.649 16.108.5 14.27.5 12.002.5 9.733 5.65 7.895 12 7.895s11.498 1.838 11.498 4.107c0 2.268-5.148 4.106-11.498 4.106z',
        'Volkswagen' => 'M12 0C5.36 0 0 5.36 0 12S5.36 24 12 24 24 18.64 24 12 18.64 0 12 0M12 1.41C13.2 1.41 14.36 1.63 15.43 2L12.13 9.13C12.09 9.17 12.09 9.26 12 9.26S11.91 9.17 11.87 9.13L8.57 2C9.64 1.63 10.8 1.42 12 1.42M6.9 2.74L10.72 10.97C10.8 11.14 10.89 11.19 11 11.19H13C13.12 11.19 13.2 11.14 13.29 10.97L17.06 2.74C18.64 3.64 20 4.93 20.96 6.47L15.6 16.84C15.56 16.93 15.5 16.97 15.47 16.97C15.39 16.97 15.39 16.89 15.34 16.84L13.29 12.3C13.2 12.13 13.12 12.09 13 12.09H11C10.89 12.09 10.8 12.13 10.71 12.3L8.66 16.84C8.61 16.89 8.62 16.97 8.53 16.97C8.44 16.97 8.44 16.89 8.4 16.84L3 6.47C3.94 4.93 5.32 3.64 6.9 2.74M2.06 8.53L8.23 20.53C8.31 20.7 8.4 20.83 8.62 20.83C8.83 20.83 8.91 20.7 9 20.53L11.87 14.14C11.91 14.06 11.96 14 12 14C12.09 14 12.09 14.1 12.13 14.14L15.04 20.53C15.13 20.7 15.21 20.83 15.43 20.83C15.64 20.83 15.73 20.7 15.81 20.53L22 8.53C22.37 9.6 22.59 10.76 22.59 12C22.54 17.79 17.79 22.59 12 22.59C6.21 22.59 1.46 17.79 1.46 12C1.46 10.8 1.67 9.65 2.06 8.53Z',
        'Hyundai' => 'M12 18.1622c-6.6275 0-12-2.7586-12-6.163 0-3.4028 5.3725-6.1614 12-6.1614 6.6278 0 12 2.7586 12 6.1614 0 3.4044-5.3722 6.163-12 6.163zM7.6023 7.17C3.701 7.9784.973 9.8302.973 11.9844c0 1.1929.8382 2.2932 2.248 3.1757.1174.0724.1941.0862.251.0826.1019-.006.1593-.0698.201-.146.028-.0485.0631-.1225.0972-.1968.4601-1.0834 2.0776-4.8333 4.2023-7.3758a1.1775 1.1775 0 0 0 .1048-.1461c.046-.084.0356-.1513.0006-.192-.0593-.0647-.2247-.065-.4756-.016zM9.742 8.8995c-1.1728 2.8492 1.0473 2.4961 1.6478 2.3637 1.0203-.2258 1.9944-.6128 2.7746-.925 2.2216-.8887 3.4012-1.7804 3.7925-2.123a1.9839 1.9839 0 0 0 .1076-.0988c.0557-.058.0976-.1192.0976-.2002 0-.0936-.081-.1687-.2374-.2231-.012-.0049-.0517-.021-.0641-.025-1.698-.5415-3.724-.8563-5.9016-.8563-.0168 0-.0586-.0022-.1169 0-.2608.0078-.5509.0664-.787.1888-.7777.4049-1.1163 1.4235-1.313 1.899zm10.5851.0037c-.0268.0487-.0612.1224-.0962.1974-.4599 1.0826-2.0774 4.831-4.2018 7.3733-.0515.063-.0796.1031-.1042.1467-.0492.0846-.0388.1535 0 .1935.0572.0641.2235.0654.474.0157 3.8998-.81 6.628-2.6606 6.628-4.8149 0-1.1925-.836-2.2928-2.2472-3.1745-.1161-.073-.1934-.0871-.25-.083-.1028.0067-.16.0699-.2026.1458z',
        'Mitsubishi' => 'M8 22.38H0l4-6.92h8zm8 0h8l-4-6.92h-8zm0-13.84l-4-6.92-4 6.92 4 6.92Z',
    ];
    $location = str_replace('{branch}', $siteData['branch']['name'] ?? 'Your branch', $text['contact_location_body'] ?? '{branch}, Rusape, Zimbabwe. Confirm the exact shop address with the team.');
    $homeData = [
        'products' => $products,
        'categories' => $siteData['categories'] ?? [],
        'branch' => $siteData['branch'] ?? [],
        'reservation_minutes' => $siteData['reservation_minutes'] ?? 15,
        'frontend_url' => rtrim(config('app.frontend_url'), '/'),
        'fallback_image' => asset('images/products/air-filter.jpg'),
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
    <link rel="icon" href="{{ $siteImages['favicon_media_id']['url'] ?? asset('tms_logo_transparent.png') }}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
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
    <a class="home-skip-link" href="#main">Skip to content</a>
    <header class="home-header">
        <div class="home-header-inner">
            <a class="home-logo" href="{{ route('public.home') }}" aria-label="Taziva Motor Spares home">
                <span class="home-logo-mark" aria-hidden="true">TMS</span>
                <span><strong>TAZIVA MOTOR SPARES</strong><small>GENUINE PARTS. LOCAL SUPPORT.</small></span>
            </a>
            <nav class="home-nav" aria-label="Primary">
                <a href="#results">SHOP PARTS</a>
                <a href="#about">ABOUT US</a>
                <a href="#services">SERVICES</a>
                <a href="#contact">CONTACT</a>
            </nav>
            <div class="home-header-actions">
                <button type="button" class="home-icon-button" data-theme-toggle aria-label="Switch to dark mode" aria-pressed="false">
                    <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>
                </button>
                <a class="home-icon-button" href="{{ rtrim(config('app.frontend_url'), '/') }}/account" aria-label="My account">
                    <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path></svg>
                </a>
                <button type="button" class="home-cart-button" data-cart-open aria-label="Open cart, 0 items">
                    <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L20 8H6"></path><circle cx="9" cy="20" r="1.5"></circle><circle cx="17" cy="20" r="1.5"></circle></svg>
                    <span>CART</span><span class="home-cart-count" aria-hidden="true">0</span>
                </button>
                <button type="button" class="home-icon-button home-menu-toggle" data-menu-toggle aria-expanded="false" aria-controls="home-mobile-nav" aria-label="Open menu">
                    <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>
                </button>
            </div>
        </div>
        <div id="home-mobile-nav" class="home-mobile-nav">
            <a href="#results">SHOP PARTS</a><a href="#about">ABOUT US</a><a href="#services">SERVICES</a><a href="#contact">CONTACT</a>
            <a href="{{ rtrim(config('app.frontend_url'), '/') }}/account">MY ACCOUNT</a>
        </div>
    </header>

    <main id="main">
        <section class="home-hero" aria-labelledby="home-hero-title">
            <div class="home-hero-slides" aria-hidden="true">
                @foreach($slides as $index => $slide)
                    <div class="home-hero-slide {{ $index === 0 ? 'is-active' : '' }}" style="background-image:linear-gradient(90deg,rgba(7,31,32,.94) 0%,rgba(7,31,32,.72) 52%,rgba(7,31,32,.22) 100%),url('{{ e($slide) }}')"></div>
                @endforeach
            </div>
            <div class="home-hero-inner">
                <div class="home-hero-copy">
                    <p class="home-eyebrow home-eyebrow-light">GENUINE PARTS · FAST LOCAL SUPPORT</p>
                    <h1 id="home-hero-title">THE RIGHT PART.<br><span>IN YOUR HANDS.</span></h1>
                    <p class="home-hero-lead">Search real stock, check fitment details and reserve for collection at your branch.</p>
                    <form class="home-hero-search" id="home-hero-search" role="search">
                        <label class="sr-only" for="hero-part-search">Search for a part</label>
                        <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                        <input id="hero-part-search" data-product-search type="search" placeholder="Search brakes, filters, spark plugs..." autocomplete="off">
                        <button type="submit" class="home-cta">FIND PART</button>
                    </form>
                    <div class="home-hero-meta">
                        <span><svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 2.9 8.2 7 10 4.1-1.8 7-5.5 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg> Stock checked before collection</span>
                        <span><svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17.5" cy="18" r="2"></circle></svg> Holds released automatically</span>
                    </div>
                </div>
                <div class="home-hero-card" aria-label="Current featured parts">
                    <div class="home-hero-card-top"><span>LIVE CATALOGUE</span><strong>{{ count($products) }} PARTS</strong></div>
                    <div class="home-hero-thumbs">
                        @foreach(array_slice($products, 0, 4) as $product)
                            <button type="button" data-view="{{ e($product['slug']) }}" aria-label="View {{ e($product['name']) }}">
                                <img src="{{ e($product['image_url'] ?? asset('images/products/air-filter.jpg')) }}" alt="{{ e($product['image_alt'] ?: $product['name']) }}">
                            </button>
                        @endforeach
                    </div>
                    <p>{{ $text['hero_card_body'] ?? 'Every part below comes from the live catalogue with a real price and collection option.' }}</p>
                    <div class="home-hero-dots" aria-label="Hero image slides">
                        @foreach($slides as $index => $slide)
                            <button type="button" data-slide-index="{{ $index }}" class="{{ $index === 0 ? 'is-active' : '' }}" aria-label="Show slide {{ $index + 1 }}"></button>
                        @endforeach
                    </div>
                </div>
            </div>
        </section>

        <section class="brand-strip" aria-label="Vehicle brands we support">
            <div class="brand-track">
                @foreach([false, true] as $hidden)
                    <div class="brand-group" @if($hidden) aria-hidden="true" @endif>
                        @foreach($brands as $name => $path)
                            <div class="brand-item"><svg viewBox="0 0 24 24" role="img" aria-label="{{ $name }}"><path d="{{ $path }}"></path></svg><span>{{ $name }}</span></div>
                        @endforeach
                    </div>
                @endforeach
            </div>
        </section>

        <section class="home-section home-results" id="results" aria-labelledby="home-results-title">
            <div class="home-section-head">
                <div>
                    <p class="home-eyebrow">PARTS CATALOGUE</p>
                    <h2 id="home-results-title">FIND YOUR NEXT PART</h2>
                    <p>Search by part name, category, reference or specification. Prices and stock status come from the live catalogue.</p>
                </div>
                <div class="home-results-controls">
                    <label for="results-search">Search the catalogue</label>
                    <div class="home-results-search">
                        <svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
                        <input id="results-search" data-product-search type="search" placeholder="Try 'brake' or 'oil filter'" autocomplete="off">
                    </div>
                    <label for="results-sort">Sort parts</label>
                    <select id="results-sort" data-product-sort>
                        <option value="name">Name (A-Z)</option>
                        <option value="price_asc">Price (low to high)</option>
                        <option value="price_desc">Price (high to low)</option>
                        <option value="low_stock">Low stock first</option>
                    </select>
                </div>
            </div>
            <div class="home-chips" aria-label="Filter by category">
                <button type="button" data-category="all" class="is-active">ALL PARTS</button>
                @foreach($siteData['categories'] ?? [] as $item)
                    <button type="button" data-category="{{ e($item['slug']) }}">{{ e(strtoupper($item['name'])) }}</button>
                @endforeach
            </div>
            <p class="home-result-count" id="home-result-count" aria-live="polite">{{ count($products) }} parts found</p>
            <div class="home-product-grid" id="home-product-grid">
                @foreach($products as $product)
                    <article class="home-product-card">
                        <div class="home-product-image">
                            <img src="{{ e($product['image_url'] ?? asset('images/products/air-filter.jpg')) }}" alt="{{ e($product['image_alt'] ?: $product['name']) }}" loading="lazy">
                            @if($product['low_stock'] && $product['low_stock_quantity'])
                                <span class="home-low">Only {{ e($product['low_stock_quantity']) }} left</span>
                            @endif
                        </div>
                        <div class="home-product-body">
                            <p class="home-product-category">{{ e($product['category_name'] ?? 'Motor spare') }}</p>
                            <h3>{{ e($product['name']) }}</h3>
                            <p class="home-product-description">{{ e($product['short_description']) }}</p>
                            <ul class="home-card-specs">
                                @foreach(array_slice($product['specs'] ?? [], 0, 3) as $spec)
                                    <li>{{ e($spec) }}</li>
                                @endforeach
                            </ul>
                            <div class="home-product-footer">
                                <strong>{{ e($product['price']) }}</strong>
                                @if($product['can_reserve'])
                                    <button type="button" class="home-card-add" data-add="{{ e($product['slug']) }}">ADD TO CART</button>
                                @else
                                    <a class="home-card-ask" href="#contact">ASK YOUR BRANCH</a>
                                @endif
                            </div>
                            <button type="button" class="home-card-view" data-view="{{ e($product['slug']) }}">VIEW DETAILS</button>
                        </div>
                    </article>
                @endforeach
            </div>
            <button type="button" class="home-show-more" id="home-show-more" @if(count($products) <= 8) hidden @endif>SHOW MORE PARTS</button>
        </section>

        <section class="home-section home-about" id="about" aria-labelledby="home-about-title">
            <div class="home-about-media">
                <img src="{{ e($siteImages['about_media_id']['url'] ?? asset('images/site/about.jpg')) }}" alt="{{ e($siteImages['about_media_id']['alt'] ?? 'Taziva Motor Spares team and workshop') }}" loading="lazy">
            </div>
            <div class="home-about-copy">
                <p class="home-eyebrow">WHY TAZIVA</p>
                <h2 id="home-about-title">LOCAL KNOW-HOW,<br>BACKED BY REAL STOCK.</h2>
                <p>{{ $text['about_intro'] ?? 'We help drivers and workshops source the right motor spares quickly, with fitment support and straightforward collection.' }}</p>
                <div class="home-benefits">
                    <div><svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 2.9 8.2 7 10 4.1-1.8 7-5.5 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg><span><strong>Stock checked</strong><small>Every order is confirmed against live stock.</small></span></div>
                    <div><svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M20 6.5a5 5 0 0 1-6.4 6.4l-7 7a2 2 0 0 1-2.8-2.8l7-7A5 5 0 0 1 17.2 3.7l-3 3 3 3 3-3.2Z"></path></svg><span><strong>Fitment support</strong><small>Send a part number or vehicle detail and we will help.</small></span></div>
                    <div><svg viewBox="0 0 24 24" class="home-icon" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17.5" cy="18" r="2"></circle></svg><span><strong>Collection at your branch</strong><small>Reserve online and collect when it suits you.</small></span></div>
                </div>
            </div>
        </section>

        <section class="home-section home-services" id="services" aria-labelledby="home-services-title">
            <div class="home-section-head"><div><p class="home-eyebrow">SERVICES</p><h2 id="home-services-title">MORE THAN A PARTS COUNTER</h2></div></div>
            <div class="home-service-grid">
                <article><span>01</span><h3>Parts sourcing</h3><p>Search the catalogue or ask your branch to source a hard-to-find part.</p></article>
                <article><span>02</span><h3>Fitment checks</h3><p>Confirm compatibility before you collect using references and vehicle details.</p></article>
                <article><span>03</span><h3>Short stock holds</h3><p>Hold a part for {{ $siteData['reservation_minutes'] ?? 15 }} minutes while you arrange collection.</p></article>
            </div>
        </section>

        <section class="home-section home-contact" id="contact" aria-labelledby="home-contact-title">
            <div class="home-contact-card">
                <div>
                    <p class="home-eyebrow">GET IN TOUCH</p>
                    <h2 id="home-contact-title">{{ $text['contact_heading'] ?? 'Tell us what you need.' }}</h2>
                    <p>{{ $text['contact_intro'] ?? 'Send a part number, vehicle detail or service question. We will help you find the right next step.' }}</p>
                </div>
                <div class="home-contact-details">
                    <div><strong>Location</strong><p>{{ $location }}</p></div>
                    <div><strong>Opening hours</strong><p>{{ $text['contact_hours_body'] ?? "Contact the team to confirm today's hours and collection times." }}</p></div>
                    <div><strong>Phone and WhatsApp</strong><p>{{ $text['contact_phone_body'] ?? 'Use the enquiry form below and include the best number to reach you.' }}</p></div>
                    <a class="home-secondary" href="#results">FIND A PART</a>
                </div>
            </div>
        </section>
    </main>

    <footer class="home-footer">
        <div class="home-footer-main">
            <div><strong>TAZIVA MOTOR SPARES</strong><p>Genuine parts, fitment support and reliable collection at your branch.</p></div>
            <div><strong>SHOP</strong><a href="#results">All parts</a><a href="#services">Services</a></div>
            <div><strong>ACCOUNT</strong><a href="{{ rtrim(config('app.frontend_url'), '/') }}/account">My orders</a><a href="{{ rtrim(config('app.frontend_url'), '/') }}/cart">My cart</a></div>
            <div><strong>VISIT</strong><p>{{ $siteData['branch']['name'] ?? 'Your branch' }}</p><p>{{ $siteData['branch']['code'] ?? '' }}</p></div>
        </div>
        <div class="home-footer-bottom"><span>© {{ date('Y') }} Taziva Motor Spares</span><span>{{ $siteData['branch']['currency_code'] ?? 'USD' }} prices · Stock confirmed before collection</span></div>
    </footer>

    <div class="home-overlay" id="home-product-dialog" hidden>
        <div class="home-dialog" role="dialog" aria-modal="true" aria-labelledby="home-dialog-title" id="home-dialog-body"></div>
    </div>
    <div class="home-overlay" id="home-cart-drawer" hidden>
        <aside class="home-drawer" role="dialog" aria-modal="true" aria-labelledby="home-cart-heading">
            <div class="home-drawer-head">
                <div><p class="home-eyebrow">Your collection list</p><h2 id="home-cart-heading">CART (0)</h2></div>
                <button type="button" class="home-dialog-close" data-close-cart aria-label="Close cart">&times;</button>
            </div>
            <div id="home-cart-body"></div>
        </aside>
    </div>

    <script id="home-data" type="application/json">
        {{ json_encode($homeData, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) }}
    </script>
    <script src="{{ asset('js/public-home.js') }}" defer></script>
</div>
</body>
</html>
