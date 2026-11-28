import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, setup, go, a11y, stubSave } from './fixtures'

test('F08-H1 filter orders and open one with the keyboard', async ({ page }) => {
  await setup(page)
  await go(page, '/orders')
  await page.getByLabel('Date range').selectOption('90d')
  await page.getByRole('combobox', { name: 'Status' }).selectOption('cancelled')
  const rows = page.locator('tbody tr')
  await expect(rows.first()).toBeVisible()
  const n = await rows.count()
  await expect(page.locator('tbody').getByText('Cancelled')).toHaveCount(n)
  await a11y(page)
  await rows.first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog').getByRole('heading', { name: /^Order DEMO-/ })).toBeVisible()
  await a11y(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('F08-E1 an empty range says so', async ({ page }) => {
  await setup(page)
  await go(page, '/orders')
  await page.getByLabel('Date range').selectOption('custom')
  await page.getByLabel('From', { exact: true }).fill('2020-01-01')
  await page.getByLabel('To', { exact: true }).fill('2020-01-02')
  await expect(page.getByText('No orders', { exact: true })).toBeVisible()
})

test('X-H1 back up, then reset everything', async ({ app, page, dataDir }) => {
  await setup(page)
  await go(page, '/settings?tab=data')
  const file = join(dataDir, 'backup-test.sqlite')
  await stubSave(app, file)
  await page.getByRole('button', { name: 'Back up' }).click()
  await expect(page.getByText(/Backup saved to/)).toBeVisible()
  expect(existsSync(file)).toBe(true)
  await a11y(page)
  await page.getByRole('button', { name: 'Reset everything' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await go(page, '/')
  await expect(page.getByText('No orders yet')).toBeVisible()
})

test('X-E1 dark mode and the remaining screens pass the accessibility scan', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await a11y(page)
  for (const h of ['/import', '/prices', '/calculator', '/writer', '/settings', '/settings?tab=fees', '/settings?tab=stores']) {
    await go(page, h)
    await page.waitForTimeout(300)
    await a11y(page)
  }
})
