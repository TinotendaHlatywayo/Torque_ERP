import { expect, test } from '@playwright/test'

const headerDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Africa/Harare',
}).format(new Date())

test.describe('command centre', () => {
  test('renders live data with exact layout and no sample labels', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('/login?redirect=/app')
    await page.getByLabel('Email').fill('sadmin@tms.co.zw')
    await page.getByLabel('Password').fill('admin123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/app/, { timeout: 15_000 })

    await expect(page.locator('.dash-root nav strong')).toContainText('TMS Rusape Main Branch')
    await expect(page.locator('.dash-header').first()).toContainText('Taziva Motor Spares')
    await expect(page.locator('.dash-header').first()).toContainText(headerDate)
    await expect(page.getByLabel('Filter menu')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alerts' })).toBeVisible()
    await expect(page.locator('.tz-item')).toHaveCount(21)
    await expect(page.locator('.tz-item.on')).toHaveText(/Dashboard/)
    await expect(page.locator('.hero .n')).toHaveText('$7,071.90', { timeout: 15_000 })
    await expect(page.locator('.c.s3').filter({ hasText: 'Money in' })).toContainText('$3,360.40')
    await expect(page.locator('.c.s3').filter({ hasText: 'Money in' })).toContainText('Since opening')
    await expect(page.locator('.c.s3').filter({ hasText: 'Stock value' })).toContainText('$564,263.45')
    await expect(page.locator('.c.s3').filter({ hasText: 'Stock value' })).toContainText('857 products')
    await expect(page.locator('.c.s3').filter({ hasText: 'Stock value' })).toContainText('Sales vs stock value')
    await expect(page.locator('.c.big.s3')).toContainText(/Net Profit|Loss/)
    await expect(page.locator('.c.big.s3')).toContainText('month to date')
    await expect(page.locator('h2', { hasText: /Why there is a (profit|loss)/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show working' })).toBeVisible()
    await expect(page.locator('.lane h3')).toHaveText(['Do today', 'This week', 'On track'])
    await expect(page.locator('.lane').first()).toContainText('1 of 3 due tasks are late')
    await expect(page.getByText('Sample data')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Hide sample data' })).toHaveCount(0)
    await expect(page.getByText('simulated', { exact: false })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Sales and demand' }).click()
    await expect(page.locator('h2', { hasText: 'Most sold items' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Top 15' })).toBeVisible()
    await expect(page.locator('.cols button').first()).toBeVisible()
    await expect(page.locator('.rv button, button.rv').first()).toBeVisible()

    await page.getByRole('tab', { name: 'Inventory' }).click()
    await expect(page.locator('h2', { hasText: 'Stock that is selling' })).toBeVisible()
    await expect(page.locator('h2', { hasText: 'Products with recent sales' })).toBeVisible()
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await expect(page.locator('table')).toContainText('SA-490')

    await page.getByRole('button', { name: /Display mode/ }).click()
    await expect(page.locator('.dash-root')).toHaveAttribute('data-theme', 'dark')

    expect(errors).toEqual([])
  })

  test('the taziva shell chrome is shared with the other workspace pages', async ({ page }) => {
    await page.goto('/login?redirect=/app/products')
    await page.getByLabel('Email').fill('sadmin@tms.co.zw')
    await page.getByLabel('Password').fill('admin123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/app\/products/, { timeout: 15_000 })

    await expect(page.locator('.dash-root nav strong')).toContainText('TMS Rusape Main Branch')
    await expect(page.locator('.dash-topbar')).toContainText('Taziva Motor Spares')
    await expect(page.locator('.tz-item.on')).toHaveText(/Products/)
    await expect(page.locator('#main-content')).toContainText('Catalogue')
    await expect(page.getByLabel('Filter menu')).toBeVisible()
  })
})
