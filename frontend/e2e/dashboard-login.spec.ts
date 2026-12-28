import { expect, test } from '@playwright/test'

test.describe('dashboard login', () => {
  test('admin can log in and view dashboard', async ({ page }) => {
    await page.goto('/login?redirect=/app')

    await expect(page.getByLabel('Email')).toBeVisible()
    await page.getByLabel('Email').fill('sadmin@tms.co.zw')
    await page.getByLabel('Password').fill('admin123')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(/\/app/, { timeout: 15_000 })
  })
})
