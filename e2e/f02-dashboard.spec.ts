import { test, expect, setup, go, a11y } from './fixtures'

test('F02-H1 range and store filters change the numbers', async ({ page }) => {
  await setup(page)
  await page.getByLabel('Date range').selectOption('90d')
  await expect(page.getByRole('article')).toHaveCount(2)
  await page.getByRole('radio', { name: 'Amazon Egypt' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Amazon Egypt', level: 2 })).toBeVisible()
})

test('F02-E1 every chart has a table view', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Table' }).click()
  const table = page.getByRole('table', { name: 'Sales per store in each period' })
  await expect(table).toBeVisible()
  // 30 days in columns of 5 days: six periods plus the header row
  await expect(table.getByRole('row')).toHaveCount(7)
  await expect(page.getByText('One column per 5 days')).toBeVisible()
})

test('F02-E2 mixed currencies are not added together', async ({ page }) => {
  await setup(page)
  await go(page, '/settings?tab=stores')
  await page.getByRole('listitem').filter({ hasText: 'Amazon Saudi Arabia' }).getByRole('button', { name: 'Add store' }).click()
  await go(page, '/')
  await expect(page.getByText('Totals mix currencies')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Orders per store' })).toBeVisible()
})

test('F02-E3 store chips work with the keyboard', async ({ page }) => {
  await setup(page)
  await page.getByRole('radio', { name: 'All stores' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Amazon Egypt' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: 'Amazon Egypt' })).toBeFocused()
  await a11y(page)
})
