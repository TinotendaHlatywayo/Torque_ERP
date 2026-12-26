# Public Website Redesign - Working Plan

This file lets a new session continue the work. Say: **"continue from Phase 4"** and read this file first.

## Project

Taziva Motor Spares (TMS) - Laravel API (`backend/`) + React/Vite SPA (`frontend/`).
The company sells motor spares and is also an insurance agent for CredSure (https://credsure.co.zw/).
Public site lives in `frontend/src/pages/public`, shell in `frontend/src/components/layout/PublicShell.tsx`,
brand CSS tokens in `frontend/src/index.css` (classes like `public-container`, `editorial-kicker`,
`section-title`, `display-title`, `hairline-card`, `data-label`).

## Constraints

- Do not break existing public pages or the ERP integration.
- Keep existing brand tokens and colour language. No new dependencies without approval.
- Do not touch unrelated pre-existing uncommitted changes in the working tree.
- One item at a time; verify after each (see Verification).
- Prefer plain language in user-facing copy; do not invent claims, prices or CredSure services.

## Status overview

| Phase | State |
| --- | --- |
| 1 - Brand, navigation & accounts | DONE |
| 2 - Insurance agency (CredSure) | DONE |
| 3 - E-commerce upgrade | DONE |
| 4 - Homepage & design system overhaul | DONE |
| 5 - Performance, QA & polish | IN PROGRESS - code-level pass done, browser/Playwright checks pending |

## What has been done (context)

**Phase 1 - Brand, navigation & accounts**
- Logo blends (no white boxes) in `PublicShell` and `AuthShell`; aspect ratio preserved.
- Header shows a clear Sign in / My account button (`/login`, `/signup` already existed).
- Single Seed/Wipe demo-data toggle on Platform > Branches (green seed, red wipe), backed by
  `branches.demo_seeded_at` set in `DemoController::seed`/`wipe`.

**Phase 2 - Insurance agency (CredSure)**
- `/insurance` hub and `/insurance/:slug` detail pages (`InsurancePage.tsx`,
  `InsuranceProductPage.tsx`, data in `lib/insurance.ts`).
- Lines: Credit Insurance, Bonds & Guarantees, Motor, Home Combined, Marine, Farming, Health.
- Shared `components/public/InsuranceQuoteForm.tsx` (mailto when `VITE_PUBLIC_CONTACT_EMAIL` is set,
  otherwise a copyable prepared message). Claims guidance on each product page.
- Insurance linked in desktop nav, mobile menu and footer.

**Phase 3 - E-commerce upgrade**
- Shop sorting (`sort=name|price_asc|price_desc|newest`) and in-stock filter, server-side
  (`PublicSiteController::products`), controls in `ShopPage.tsx` synced to the URL.
- Cart checkout: collection at branch or delivery (address required), stored on the sale
  (`sales.fulfilment_type`, `sales.delivery_address`), shown in order confirmation/account data.
- Storefront checkouts record the device (user agent).

**Phase 4 item 1 - Shared public components refresh: DONE**
- Completed in a later session by the user. Before building on it, run `git diff` on
  `PublicPageHero.tsx`, `SectionHeading.tsx`, `ProductCard.tsx`, `ProductVisual.tsx`
  and read the current versions - do not assume their old shape.

**Phase 4 items 2-4 - DONE**
- Homepage (`HomePage.tsx`, `public-home.css`): product grid capped at 8 featured parts with a
  "Showing N of M" count; new shop teaser band (`/shop`, in-stock filter, category links); new
  CredSure insurance teaser band (`/insurance` + product links); search suggestions that point at
  products beyond the homepage cap now navigate to the product page; fixed the `product.stock`
  type error in the compare table; theme toggle exposes `aria-pressed`; search input exposes
  `aria-expanded`/`aria-autocomplete`. Hero slideshow pause/reduced-motion behaviour kept.
- Product experience: `hooks/useWishlist.ts` (localStorage + cross-tab/custom-event sync), heart
  toggles with `aria-pressed` on `ProductCard` and `ProductPage`, and a gallery that shows
  thumbnails only when more than one image exists (the API exposes one image today).
- Motion & review: existing GSAP reveal pass on the homepage covers the new sections (they use
  `.rvl`); reduced motion is honoured globally in `public-home.css`. Accessibility pass on the
  touched public paths (labels, pressed/expanded states, focus-visible, touch targets). A real
  browser check at 375/768/1024/1440 px still needs Playwright or a manual pass - not run here.
- Verified: `tsc -p tsconfig.app.json --noEmit`, `eslint` on changed files and `vite build` pass.

## Phase 5 - Performance, QA & polish (IN PROGRESS)

Done in this pass:
- Public routes are lazy-loaded in `router.tsx` (main bundle roughly 930 kB -> 643 kB; `HomePage`
  is now its own 166 kB chunk, the 3D hero background stays a separate lazy chunk).
- Image hints: width/height/decoding added to public logos and product/hero images; decorative
  images keep empty alt text.
- Query caching: `staleTime` added to the shop list and product detail queries (site query was
  already cached for five minutes).
- Homepage is now wrapped in `PublicShell`: one shared header and one shared footer for the whole
  site. The bespoke homepage header (Categories / Parts / How it works / FAQs / Search parts /
  theme toggle) and its footer were removed; the green homepage palette is unchanged.
- Shared footer rebuilt (brand logo without a white box, branch name/code, currency, Shop /
  Company / Support groups, bottom bar). The dark top utility bar and its Help Centre link were
  removed.
- Hero background slideshow fixed: it wrapped incorrectly after one cycle (`nearSlide` compared an
  unbounded index), so the current slide lost its `src`. It now has its own timer independent of
  the product slideshow, normalises the index, and adds a slow Ken Burns drift. Overlay gradient
  alphas reduced by 25% (`.71/.6/.47`).
- Delivery address: the Google Maps API integration was removed at the owner's request. The
  customer types the full address (with an optional "look it up on Google Maps" link that needs no
  API key). `LocationPicker.tsx` and `lib/googleMaps.ts` are deleted and the API key is no longer
  used.
- Collection branch selector backed by the new `GET /api/public/branches` endpoint (active
  branches of the storefront platform). The chosen branch is stored on the sale
  (`sales.collection_branch_id`) and shown in the order confirmation. The order itself is still
  priced and stocked by the public storefront branch.
- All public pages share the homepage green background (`bg-brand-pale` = `#E1F1F0`).
- Desktop "All spares" is a dropdown with the live categories (shown without being clipped by the
  nav container); the main nav also has Home.
  Footer and mobile nav link to both the branch workspace and the platform console
  (`/login?redirect=/app` and `/login?redirect=/platform`; the login page already routes each role).
- Homepage category tiles: the first tile shows the product photo without the green overlay
  (only a neutral bottom scrim), with corrected copy ("Most asked for", "Quick match",
  "Service range", "Also stocked") and honest notes instead of "Ready for collection today".
- Accessibility/copy pass on touched public paths (labelled hero search, no nested interactive
  controls in product cards, `role="group"` on slideshow controls, `aria-pressed` hearts).
- Prices now render with a currency symbol (`$` for USD) through `formatStorefrontMoney`; the add
  button on product cards uses a cart icon.
- Density: shop page padding/gaps reduced and the grid adds a fifth column at 2xl; homepage
  section, hero, process and band spacing reduced.
- Demo data expanded from 5 to 12 catalogue products (each with a product photo), with a demo sale
  covering the new SKUs so dashboard data quality stays clean. Demo tests updated for 12 products.
- Insurance lines expanded to match CredSure's general insurance menu: Engineering, Liability,
  Fire And Accident and Assets All Risk added alongside the existing products. The insurance hub
  now shows them as interactive cards with per-line icons and a dynamic line count.
- Local demo database reseeded with the 36-product catalogue (36 public products, 72 vehicle
  fitments) so the storefront shows the full shop instead of the old 5 products.
- Product families: `products.family_name` / `family_slug` (migration + index), assigned in the
  demo seed for Air Filter, Oil Filter, Brake Disc and Brake Pad Set. `GET /api/public/products`
  groups by family and paginates families, returning variant counts, from-price, highlight slug
  and nested variants (with ref and stock status). The shop renders a family card with a
  "Choose type" modal (bottom sheet on mobile), auto-opens on a variant search match, and keeps
  single-variant products on the normal Add card. Cart lines remain variant-specific.
- Density follow-up: `public-container` padding reduced (px-3/4/5), shop grid widened to a maximum
  of four columns with a larger gap, product badges compacted and kept on one line, homepage wrap
  and hero side padding reduced to 16 px (left edge now grows up to 64 px) and section spacing
  reduced. Product cards show only the availability badge, with a full-bleed cover image and no
  overlay text; `ProductVisual` gained an optional `meta` flag for this.
- Team access: the desktop nav now links directly to the branch workspace and platform console
  (the login page routes each role); the same links remain in the footer and mobile menu.
- Homepage editorial cleanup: removed the product wall, compare table and fitment card; added a
  hero Shop Now CTA and an image-only "From the shelf" strip (no prices or add-to-cart). Search
  suggestions now navigate to product pages.
- Shared `ProductCard` redesigned to match the homepage card language (spec chips on hover,
  stock flag, wishlist, teal price) with a centred quick-view dialog and a fly-to-cart animation
  (`lib/flyToCart.ts`).
- Cart is no longer a page: `CartDrawer.tsx` is a right-side modal (half screen on desktop, full
  width on mobile) with a blurred backdrop you click to close. It holds the full checkout, and
  `/cart` now just opens the drawer and returns home (`lib/cartDrawer.ts`).
- Demo catalogue expanded to 20 products, all covered by demo sales so dashboard data quality
  stays clean.
- Cart sign-in/sign-up links carry `redirect=/cart`, and `SignUpPage` now honours a `redirect`
  param, so the drawer reopens after authentication.
- Delivery location defaults: a "save as my default delivery location" checkbox stores the
  address per customer email in localStorage (`lib/savedLocation.ts`); it is prefilled next time
  and can be removed, while the field stays editable.
- `/products` now redirects to `/shop` (and `/products/category/:slug` to `/shop/category/:slug`).
- Vehicle fitment: public `GET /api/public/vehicle-options` plus `make`/`model`/`year`/`engine`
  filters on `GET /api/public/products` (backed by the existing `product_fitments` table). The shop
  has a make/model/year finder, the product page lists fits and OEM references, and the demo seed
  creates fitments and OEM refs for every catalogue product.
- Demo catalogue now has 36 products (each with a photo) and matching demo sales. Product cards
  fall back to a real part photo when an image is missing. The shop grid reaches six columns at
  1600 px and wider, with the page container widened to 110rem.
- Product images no longer fade in behind an `onLoad` gate, so cached images always show after
  navigation (the intermittent blank cards are fixed).
- Layout consistency: `public-container` and the homepage wrap now share the same 110rem max
  width and 12/16/20 px edge padding; the hero no longer has extra left padding. A three-card
  "Why shop with TMS" strip sits above the shared footer on every public page.
- Staff access: seeded demo credentials are branch workspace `radmin@tms.co.zw` / `admin123` and
  platform console `sadmin@tms.co.zw` / `sadmin123` (local database updated). These are demo
  passwords and must be changed for production. Security already in place: hashed passwords,
  login rate limiting (5 attempts per email/IP), session regeneration, inactive-user rejection,
  Sanctum CSRF protection; forgot-password now also has a 5/minute throttle.

Browser checks:
- Playwright is installed (`@playwright/test`, `playwright.config.ts`, `e2e/public-smoke.spec.ts`,
  `npm run test:e2e`). 21 tests pass: one header/footer, hero background slide changes, All spares
  dropdown stays inside the viewport, real nav routes, workspace footer links, and no horizontal
  overflow at 375 / 768 / 1024 / 1440 px on the homepage and shop, and the delivery address being
  entered in the cart, the cart drawer opening on desktop as a half-screen popup and closing from
  the blurred side, `/cart` opening the drawer, product-card badges sharing one line, and the
  vehicle finder narrowing by make/model/year.
- Still to cover in the browser: login flows, POS sale and a full storefront checkout (needs a
  running backend and a signed-in customer).

Still open:
- Database indexing review: the POS/audit performance indexes already exist; no new index was
  added without query evidence.
- Full-app accessibility audit (the ERP console) is still to do.

## Excel catalogue import (Taziva_Motor_Spares_Final_Catalogue.xlsx)

- Workbook: `backend/database/seeders/data/Taziva_Motor_Spares_Final_Catalogue.xlsx`.
- Extractor: `backend/database/scripts/extract_taziva_catalogue.py` -> `backend/database/seeders/data/taziva_catalogue.json`.
- Importer: `php artisan catalogue:import` (dry run by default; `--apply --hide-others` writes). It upserts by `Code`, so re-running updates instead of duplicating.
- Imported: **336 families / 821 options** (227 priced, 594 request-quote). Blank prices stay `null`.
- All 336 suggested image files are missing, so catalogue cards show the placeholder until photos are added. Google search links are never used as images.
- `products.is_listed` hides superseded products from the shop without deleting them, so cart and order references keep working. Database backup taken before the import (`backups/catalogue-before-import-*.sql`).
- The demo seed runs the import outside the testing environment, and the demo wipe deletes the catalogue with the rest of the branch data.
- Demo imagery: every catalogue option gets a category-matched demo photo (the extractor's `DEMO_CATEGORY_IMAGES`), and `ProductVisual` falls back to the TMS logo when an image is missing or fails.
- Originkit `spin-carousel` and `grainy-carousel` were installed with the CLI (`src/components/originkit/ui/`). The category section shows the spin wheel and "A look at what we stock" uses the grainy carousel. Image lists are deduped by family/image so the same product never repeats back to back.
- Shop requests 30 families per page (API maximum raised to 48), and card action rows wrap so price, Request quote and the info button always fit.

## Performance and catalogue polish

- Existing product photos converted to WebP and all references updated.
- Shop pages request 12 families, keep previous data while paging, and load the first six card images eagerly.
- Homepage loads one product page (24 items) instead of paging the whole catalogue.
- Homepage hero copy is indented on desktop, "EXPLORE INSURANCE" is now dark text, and the shelf is a 4-up rotating reel with prev/next controls. SHOP NOW has a pulse/shine attention animation (disabled under reduced motion).

## Design port from taziva-motor-spares.html

The prototype in `frontend/public/website/` is a reference only (not linked in the site). Its visual
language was ported into the React app while keeping the live API, cart and auth:
- Brand palette switched to the prototype greens (deep `#0b4a32`, green `#12744b`, leaf
  `#1f9d62`, lime `#d6f36b`, mist `#eef5ee`, ink `#10271d`) in the Tailwind brand tokens, the
  `--tms-*` variables and the homepage palette.
- Barlow / Barlow Condensed loaded and used on the homepage.
- Hero overlay switched to the prototype's radial-green treatment, with hero stats.
- Symptom console ("What is your car doing?") added, matching symptoms against the live family
  list with from-prices.
- Insurance teaser tiles restyled as lime-topped cards; the bento and shared shell pick up the
  green palette automatically.

## Verification

```sh
# backend (if backend files changed)
cd backend && php artisan test --compact
cd backend && vendor/bin/pint --dirty --format agent

# frontend
cd frontend && npx tsc -p tsconfig.app.json --noEmit   # NOTE: use the app config, not plain tsc
cd frontend && npx eslint <changed files>
cd frontend && npx vite build
```

## Known pre-existing issue (not caused by this work)

None outstanding. The `HomePage.tsx` `stock` type error was fixed during Phase 4.

## Useful assets

- CredSure service information is captured in `frontend/src/lib/insurance.ts`.
- Design skills available: `design-taste-frontend`, `taste-*`, `ui-ux-pro-max`, `gsap-*`, `threeui`.
