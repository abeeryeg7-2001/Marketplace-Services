import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, setup, go, a11y, stubOpen, FILES } from './fixtures'

/** The orders file with dates a few days ago, so the default 30-day range always includes them. */
function ordersFile(dir: string) {
  const day = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
  const text = require('node:fs').readFileSync(join(FILES, 'amazon-orders.txt'), 'utf8')
    .replace(/2026-11-20/g, day(4)).replace(/2026-11-21/g, day(3)).replace(/2026-11-22/g, day(2))
  const p = join(dir, 'orders.txt')
  writeFileSync(p, text)
  return p
}

test('F03-H1 + F03-E1 Amazon orders import, and the same file again only updates', async ({ app, page, dataDir }) => {
  await setup(page, { demo: false })
  await go(page, '/import')
  await stubOpen(app, ordersFile(dataDir))
  await page.getByRole('button', { name: 'Choose file' }).click()
  await expect(page.getByText('Looks like: Amazon orders report')).toBeVisible()
  await a11y(page)
  await page.getByRole('button', { name: 'Import 5 rows' }).click()
  await expect(page.getByText('4 new, 0 updated, 1 skipped')).toBeVisible()
  await page.getByRole('button', { name: 'Import another file' }).click()
  await page.getByRole('button', { name: 'Choose file' }).click()
  await page.getByRole('button', { name: 'Import 5 rows' }).click()
  await expect(page.getByText('0 new, 4 updated, 1 skipped')).toBeVisible()
  await go(page, '/orders')
  await expect(page.getByText('3 results')).toBeVisible()
})

test('F03-E2 an inventory report creates the products it does not know', async ({ app, page }) => {
  await setup(page, { demo: false })
  await go(page, '/import')
  await page.getByRole('radio', { name: 'Inventory / listings report' }).click()
  await stubOpen(app, join(FILES, 'amazon-listings.txt'))
  await page.getByRole('button', { name: 'Choose file' }).click()
  await page.getByRole('button', { name: 'Import 2 rows' }).click()
  await expect(page.getByText('2 new products were created')).toBeVisible()
  await go(page, '/products')
  await page.getByRole('searchbox', { name: 'Search products' }).fill('E2E-777')
  await expect(page.getByRole('link', { name: 'E2E New Lamp' })).toBeVisible()
  await expect(page.getByText('3 in stock')).toBeVisible()
})

test('F03-N1 import is blocked while a required column is not chosen', async ({ app, page, dataDir }) => {
  await setup(page, { demo: false })
  await go(page, '/import')
  await stubOpen(app, ordersFile(dataDir))
  await page.getByRole('button', { name: 'Choose file' }).click()
  await page.getByRole('combobox', { name: 'Order number' }).selectOption('')
  await expect(page.getByText('Choose a column for every required field.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Import 5 rows' })).toBeDisabled()
})
