import { expect, test } from '@playwright/test'
import { nearSlide } from '../src/lib/slideshow'

test.describe('public site shell', () => {
  test('homepage renders one shared header and footer', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('The right part')

    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
  })

  test('hero background always has a current slide with an image source', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')

    const current = page.locator('.bgshow img.on')
    await expect(current).toHaveCount(1)
    const firstSrc = await current.getAttribute('src')
    expect(firstSrc).toBeTruthy()

    await expect.poll(async () => page.locator('.bgshow img.on').getAttribute('src'), { timeout: 20_000 }).not.toBe(firstSrc)
  })

  test('slideshow index wraps without losing the current slide', () => {
    for (const length of [1, 5, 10]) {
      for (let active = 0; active < length * 3; active++) {
        const current = active % length
        expect(nearSlide(current, active, length)).toBe(true)
        expect(nearSlide((current + 1) % length, active, length)).toBe(true)
        expect(nearSlide((current - 1 + length) % length, active, length)).toBe(true)
      }
    }
  })

  test('all spares dropdown is not clipped by the nav container', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    await page.getByRole('button', { name: 'All spares' }).click()
    const menu = page.locator('#spares-menu')
    await expect(menu).toBeVisible()

    const box = await menu.boundingBox()
    const viewport = page.viewportSize()
    expect(box).not.toBeNull()
    expect(viewport).not.toBeNull()
    if (box && viewport) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    }
  })

  test('main navigation uses real routes', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('link', { name: 'Products', exact: true }).first().click()
    await expect(page).toHaveURL(/\/shop/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('footer exposes branch workspace and platform console entries', async ({ page }) => {
    await page.goto('/')

    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'Branch workspace' })).toHaveAttribute('href', '/login?redirect=/app')
    await expect(footer.getByRole('link', { name: 'Platform console' })).toHaveAttribute('href', '/login?redirect=/platform')
  })
})

for (const width of [375, 768, 1024, 1440]) {
  test(`no horizontal overflow at ${width}px on the homepage`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test(`no horizontal overflow at ${width}px on the shop`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/products')
    await expect(page.getByRole('banner')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })
}

test.describe('delivery checkout', () => {
  test('delivery address can be entered in the cart', async ({ page }) => {
    await page.route('**/api/public/account', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: 'u1', name: 'Test Customer', email: 'test@example.com', is_active: true },
          orders: [],
          reservations: [],
        }),
      })
    })
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'tms-storefront-cart-v1',
        JSON.stringify([
          { productSlug: 'air-filter', name: 'Air Filter', sku: 'air-filter', priceValue: 12.5, currencyCode: 'USD', quantity: 1, imageUrl: null, maxStock: null },
        ]),
      )
    })

    await page.goto('/cart')
    await page.getByRole('radio', { name: /Deliver to me/ }).check()

    const address = page.getByLabel('Delivery address')
    await expect(address).toBeVisible()
    await address.fill('1 Samora Machel Avenue, Harare')
    await expect(address).toHaveValue('1 Samora Machel Avenue, Harare')
  })
})

test('product card shows only the availability badge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.route('**/api/public/products*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            id: 'p1',
            name: 'Air Filter',
            slug: 'air-filter',
            category_name: 'Filters',
            category_slug: 'filters',
            short_description: 'Clean airflow filter.',
            price: '14.50',
            price_value: 1450,
            currency_code: 'USD',
            image_url: null,
            image_alt: null,
            can_reserve: true,
            specs: [],
            low_stock: false,
            low_stock_quantity: null,
            family_key: 'air-filter',
            family_name: 'Air Filter',
            variant_count: 1,
            from_price: '14.50',
            from_price_value: 1450,
            highlight_slug: null,
            variants: [
              {
                id: 'p1',
                name: 'Air Filter',
                slug: 'air-filter',
                category_name: 'Filters',
                category_slug: 'filters',
                short_description: 'Clean airflow filter.',
                price: '14.50',
                price_value: 1450,
                currency_code: 'USD',
                image_url: null,
                image_alt: null,
                can_reserve: true,
                specs: [],
                low_stock: false,
                low_stock_quantity: null,
                ref: 'AF-115',
                stock_status: 'in_stock',
              },
            ],
          },
        ],
        meta: { current_page: 1, last_page: 1, per_page: 24, total: 1 },
        categories: [{ name: 'Filters', slug: 'filters' }],
      }),
    })
  })

  await page.goto('/products')
  const card = page.locator('article').filter({ hasText: 'Air Filter' })
  await expect(card.getByText('Available to order')).toBeVisible()
  await expect(card.getByText('Reserve eligible')).toHaveCount(0)

})

test.describe('cart drawer', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/public/account', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: 'u1', name: 'Test Customer', email: 'test@example.com', is_active: true },
          orders: [],
          reservations: [],
        }),
      })
    })
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'tms-storefront-cart-v1',
        JSON.stringify([
          { productSlug: 'air-filter', name: 'Air Filter', sku: 'air-filter', priceValue: 12.5, currencyCode: 'USD', quantity: 1, imageUrl: null, maxStock: null },
        ]),
      )
    })
  })

  test('opens as a half-screen popup and closes from the blurred side', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')

    await page.getByRole('button', { name: /Cart with 1 item/ }).click()
    const dialog = page.getByRole('dialog', { name: /Your cart/ })
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/\/$/)

    const box = await dialog.boundingBox()
    expect(box).not.toBeNull()
    if (box) {
      expect(box.width).toBeLessThanOrEqual(640)
      expect(box.x).toBeGreaterThanOrEqual(1280 / 2 - 1)
    }

    await page.mouse.click(20, 450)
    await expect(dialog).toBeHidden()
  })

  test('/cart opens the drawer instead of a page', async ({ page }) => {
    await page.goto('/cart')
    await expect(page.getByRole('dialog', { name: /Your cart/ })).toBeVisible()
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('cart sign-in and saved location', () => {
  test('sign-in links return to the cart', async ({ page }) => {
    await page.route('**/api/public/account', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Unauthenticated.' }) })
    })
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'tms-storefront-cart-v1',
        JSON.stringify([
          { productSlug: 'air-filter', name: 'Air Filter', sku: 'air-filter', priceValue: 12.5, currencyCode: 'USD', quantity: 1, imageUrl: null, maxStock: null },
        ]),
      )
    })

    await page.goto('/')
    await page.getByRole('button', { name: /Cart with 1 item/ }).click()
    const drawer = page.getByRole('dialog', { name: /Your cart/ })
    await expect(drawer.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?redirect=/cart')
    await expect(drawer.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/signup?redirect=/cart')
  })

  test('saved delivery location is filled in and can be removed', async ({ page }) => {
    await page.route('**/api/public/account', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: 'u1', name: 'Test Customer', email: 'test@example.com', is_active: true },
          orders: [],
          reservations: [],
        }),
      })
    })
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'tms-storefront-cart-v1',
        JSON.stringify([
          { productSlug: 'air-filter', name: 'Air Filter', sku: 'air-filter', priceValue: 12.5, currencyCode: 'USD', quantity: 1, imageUrl: null, maxStock: null },
        ]),
      )
      window.localStorage.setItem('tms-saved-delivery-location:test@example.com', '12 Main Street, Rusape')
    })

    await page.goto('/')
    await page.getByRole('button', { name: /Cart with 1 item/ }).click()
    const drawer = page.getByRole('dialog', { name: /Your cart/ })
    await drawer.getByRole('radio', { name: /Deliver to me/ }).check()

    await expect(drawer.getByLabel('Delivery address')).toHaveValue('12 Main Street, Rusape')
    const saveDefault = drawer.getByRole('checkbox', { name: /default delivery location/ })
    await expect(saveDefault).toBeChecked()

    await drawer.getByRole('button', { name: 'Remove' }).last().click()
    const stored = await page.evaluate(() => window.localStorage.getItem('tms-saved-delivery-location:test@example.com'))
    expect(stored).toBeNull()
  })
})

test('vehicle finder narrows the shop by make and model', async ({ page }) => {
  await page.route('**/api/public/vehicle-options', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        vehicles: [
          { make: 'Toyota', model: 'Corolla', year_from: 2005, year_to: 2018, engine: '1.8 Petrol' },
          { make: 'Toyota', model: 'Hilux', year_from: 2008, year_to: 2020, engine: '2.4 Diesel' },
          { make: 'Nissan', model: 'NP300', year_from: 2010, year_to: 2022, engine: '2.5 Diesel' },
        ],
      }),
    })
  })
  await page.route('**/api/public/products*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 },
        categories: [{ name: 'Filters', slug: 'filters' }],
      }),
    })
  })

  await page.goto('/shop')
  await page.getByLabel('Make').selectOption('Toyota')
  await expect(page).toHaveURL(/make=Toyota/)
  await page.getByLabel('Model').selectOption('Corolla')
  await expect(page.getByLabel('Model')).toHaveValue('Corolla')
  await expect(page).toHaveURL(/model=Corolla/)
  const yearSelect = page.getByLabel('Year')
  await expect(yearSelect).toBeEnabled()
  await yearSelect.selectOption('2015')
  await expect(yearSelect).toHaveValue('2015')
  await expect(page).toHaveURL(/make=Toyota.*model=Corolla.*year=2015/)
  await expect(page.getByText(/Showing parts that fit Toyota Corolla 2015/)).toBeVisible()
  await page.getByRole('button', { name: /Clear/ }).click()
  await expect(page).not.toHaveURL(/make=/)
})

test.describe('product families', () => {
  const base = {
    category_name: 'Filters',
    category_slug: 'filters',
    short_description: 'Filter for your engine.',
    price: '12.00',
    price_value: 1200,
    currency_code: 'USD',
    image_url: null,
    image_alt: null,
    can_reserve: true,
    specs: [],
    low_stock: false,
    low_stock_quantity: null,
  }
  const variants = [
    { ...base, id: 'v1', name: 'Air Filter - Standard', slug: 'air-filter-standard', ref: 'AF-115', stock_status: 'in_stock' },
    { ...base, id: 'v2', name: 'Air Filter - Diesel', slug: 'air-filter-diesel', ref: 'AF-202', price: '17.50', price_value: 1750, low_stock: true, low_stock_quantity: 2, stock_status: 'low_stock' },
  ]
  const family = {
    ...variants[0],
    family_key: 'air-filter',
    family_name: 'Air Filter',
    variant_count: 2,
    from_price: '12.00',
    from_price_value: 1200,
    highlight_slug: null,
    variants,
  }

  test('family card opens the type modal and adds a variant', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.route('**/api/public/products*', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [family], meta: { current_page: 1, last_page: 1, per_page: 24, total: 1 }, categories: [] }),
    }))

    await page.goto('/shop')
    const card = page.locator('article').filter({ hasText: 'Air Filter' })
    await expect(card.getByText('2 types')).toBeVisible()
    await expect(card.getByText('$12.00')).toBeVisible()

    await card.getByRole('button', { name: 'Add Air Filter to cart' }).click()
    const dialog = page.getByRole('dialog', { name: 'Air Filter' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Air Filter - Diesel')).toBeVisible()

    await dialog.getByRole('button', { name: 'Add Air Filter - Diesel to cart' }).click()
    await expect(page.getByRole('button', { name: /Cart with 1 item/ })).toBeVisible()
    const confirmation = page.getByRole('status').filter({ hasText: 'Added to cart' })
    await expect(confirmation).toBeVisible()
    await expect(confirmation).toContainText('Air Filter - Diesel')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('searching a variant ref opens the family modal with the match highlighted', async ({ page }) => {
    await page.route('**/api/public/products*', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [{ ...family, highlight_slug: 'air-filter-diesel' }],
        meta: { current_page: 1, last_page: 1, per_page: 24, total: 1 },
        categories: [],
      }),
    }))

    await page.goto('/shop?q=AF-202')
    const dialog = page.getByRole('dialog', { name: 'Air Filter' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Match')).toBeVisible()
    await expect(dialog.locator('#variant-air-filter-diesel')).toHaveClass(/border-brand-signal/)
  })
})

test('grainy carousel renders on the homepage shelf', async ({ page }) => {
  const images = [
    '/images/products/air-filter.webp',
    '/images/products/brake-pad-set.webp',
    '/images/products/oil-filter.webp',
    '/images/products/spark-plugs-4-pack.webp',
  ]
  await page.route('**/api/public/products*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      data: images.map((image, index) => {
        const variant = {
          id: `v${index}`, name: `Part ${index}`, slug: `part-${index}`, category_name: 'Filters', category_slug: 'filters',
          short_description: 'Part', price: '10.00', price_value: 1000, currency_code: 'USD', image_url: image, image_alt: `Part ${index}`,
          can_reserve: true, specs: [], low_stock: false, low_stock_quantity: null, ref: `TMS-${index}`, stock_status: 'in_stock',
        }
        return {
          ...variant, family_key: `f${index}`, family_name: `Family ${index}`, variant_count: 1,
          from_price: '10.00', from_price_value: 1000, highlight_slug: null, variants: [variant],
        }
      }),
      meta: { current_page: 1, last_page: 1, per_page: 24, total: 4, option_total: 4 },
      categories: [{ name: 'Filters', slug: 'filters' }],
    }),
  }))

  await page.goto('/')
  await expect(page.locator('.shelf-grainy canvas').first()).toBeAttached({ timeout: 15_000 })
})

test('homepage FAQ chat answers a tapped question', async ({ page }) => {
  await page.goto('/')
  const chat = page.locator('#faq .wc')
  await chat.getByRole('button', { name: 'Do you deliver?' }).click()
  await expect(chat.locator('.wc-out').last()).toContainText('Do you deliver?')
  await expect(chat.locator('.wc-in').last()).toContainText('collection at the Rusape branch', { timeout: 20_000 })
})

test('symptom console lists four parts with prices', async ({ page }) => {
  await page.route('**/api/public/products*', (route) => {
    const url = new URL(route.request().url())
    const q = url.searchParams.get('q') ?? 'Brake Pad Set'
    const slug = q.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const variant = {
      id: `v-${slug}`, name: q, slug, category_name: 'Brakes', category_slug: 'brakes',
      short_description: 'Part', price: '15.00', price_value: 1500, currency_code: 'USD',
      image_url: '/images/products/brake-pad-set.webp', image_alt: q, can_reserve: true, specs: [],
      low_stock: false, low_stock_quantity: null, ref: 'TMS-1', stock_status: 'in_stock',
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [{ ...variant, family_key: `f-${slug}`, family_name: q, variant_count: 1, from_price: '15.00', from_price_value: 1500, highlight_slug: null, variants: [variant] }],
        meta: { current_page: 1, last_page: 1, per_page: 30, total: 1, option_total: 1 },
        categories: [{ name: 'Brakes', slug: 'brakes' }],
      }),
    })
  })

  await page.goto('/')
  const rows = page.locator('#symptoms .fix li')
  await expect(rows).toHaveCount(4)
  await expect(rows.first()).toContainText('Brake Pad Set')
  await expect(rows.first().locator('.pr')).toContainText('$')
})

test('about hero product cards show an image and a price without overlapping', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/about')
  const cards = page.locator('section a[href^="/shop/"]')
  await expect(cards).toHaveCount(4)
  for (const card of await cards.all()) {
    const image = card.locator('img')
    await expect(image).toBeVisible()
    await expect(card).toContainText('$')
    const imageBox = await image.boundingBox()
    const captionBox = await card.locator('strong').boundingBox()
    expect(imageBox).not.toBeNull()
    expect(captionBox).not.toBeNull()
    if (imageBox && captionBox) {
      expect(captionBox.y).toBeGreaterThanOrEqual(imageBox.y + imageBox.height - 1)
    }
  }
})

test('homepage hero uses Album Cupola with a transparent globe state', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await expect(page.locator('.cupola-stage canvas')).toBeVisible()
  await expect(page.locator('.show-card')).toHaveCount(0)
  const root = page.locator('.cupola-stage [role="button"]')
  expect(await root.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(6, 38, 26, 0)')
  await root.click({ position: { x: 300, y: 200 } })
  await expect(page.locator('.cupola-backdrop')).toHaveCSS('opacity', '1', { timeout: 10000 })
})
