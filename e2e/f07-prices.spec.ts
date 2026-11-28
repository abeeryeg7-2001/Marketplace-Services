import { test, expect, setup, go, a11y } from './fixtures'
import type { Page } from '@playwright/test'

async function addWatch(page: Page, url: string, label = '') {
  // the header button (an empty list shows a second one while it reloads)
  await page.getByRole('button', { name: 'Watch a page' }).first().click()
  const d = page.getByRole('dialog')
  await d.getByLabel('Product').selectOption({ label: 'Wireless earbuds with charging case · DEMO-001' })
  await d.getByLabel('Page link').fill(url)
  if (label) await d.getByLabel('Name (optional)').fill(label)
  await d.getByRole('button', { name: 'Add' }).click()
}

test('F07-H1 a cheaper competitor is found and raises an alert', async ({ page }) => {
  await setup(page)
  await go(page, '/prices')
  await addWatch(page, 'https://www.amazon.eg/Some-Bottle/dp/B0E2E00001/ref=sr_1_1', 'Rival')
  const row = page.getByRole('row').filter({ hasText: 'Rival' })
  await expect(row).toBeVisible()
  await page.getByRole('button', { name: 'Check all now' }).click()
  await expect(row.getByText('Price found')).toBeVisible()
  await expect(row.getByText('EGP 449', { exact: true })).toBeVisible()
  await expect(row.getByText(/cheaper than you/)).toBeVisible()
  await a11y(page)
  // BUG-001: closing the price history used to blank the whole app
  await row.getByRole('button', { name: 'Price history' }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: /Price history/ }).first()).toBeVisible()
  await a11y(page)
  await page.keyboard.press('Escape')
  await go(page, '/calculator')
  await expect(page.getByRole('heading', { name: 'Profit calculator', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: /^Alerts/ }).click()
  await expect(page.getByRole('dialog').getByText(/A competitor sells Wireless earbuds/)).toBeVisible()
})

test('F07-N1 + F07-N2 only Amazon and Noon pages, and each page once', async ({ page }) => {
  await setup(page)
  await go(page, '/prices')
  await addWatch(page, 'https://www.amazon.com/dp/B0E2E00001')
  await expect(page.getByRole('dialog').getByText('Only Amazon and Noon product pages are supported.')).toBeVisible()
  await page.getByRole('dialog').getByLabel('Page link').fill('https://www.amazon.eg/dp/B0E2E00001')
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
  await addWatch(page, 'https://amazon.eg/dp/B0E2E00001?th=1')
  await expect(page.getByRole('dialog').getByText('This page is already watched.')).toBeVisible()
})

test('F07-E1 a robot check pauses the site instead of retrying', async ({ page }) => {
  await setup(page)
  await go(page, '/prices')
  await addWatch(page, 'https://www.amazon.eg/dp/B0E2E00009', 'Walled')
  await addWatch(page, 'https://www.amazon.eg/dp/B0E2E00001', 'Open')
  await page.getByRole('button', { name: 'Check all now' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Walled' }).getByText('Blocked by site')).toBeVisible()
  await expect(page.getByText(/www\.amazon\.eg is paused until/)).toBeVisible()
  // the other page on the same site was not requested while paused
  await expect(page.getByRole('row').filter({ hasText: 'Open' }).getByText('Not checked yet')).toBeVisible()
})
