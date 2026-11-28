import { test, expect, setup, a11y } from './fixtures'

test('F01-H1 first run with demo data shows both stores', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl') // Arabic first
  await setup(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('heading', { name: 'Amazon Egypt', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noon Egypt', level: 2 })).toBeVisible()
  await a11y(page)
})

test('F01-N1 cannot start without a store', async ({ page }) => {
  await page.getByRole('radio', { name: 'English' }).click()
  await page.getByRole('checkbox', { name: 'Amazon Egypt' }).uncheck()
  await page.getByRole('checkbox', { name: 'Noon Egypt' }).uncheck()
  await page.getByRole('button', { name: 'Get started' }).click()
  await expect(page.getByRole('alert')).toContainText('Choose at least one store.')
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible()
  await a11y(page)
})

test('F01-E2 without demo data the dashboard explains what to do, and demo data can be added later', async ({ page }) => {
  await setup(page, { demo: false })
  await expect(page.getByText('No orders yet')).toBeVisible()
  await page.getByRole('button', { name: 'Load demo data' }).click()
  await expect(page.getByRole('heading', { name: 'Amazon Egypt', level: 2 })).toBeVisible()
})
