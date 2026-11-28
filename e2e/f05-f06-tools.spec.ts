import { test, expect, setup, go, a11y } from './fixtures'

test('F05-N1 the writer asks for a key first', async ({ page }) => {
  await setup(page)
  await go(page, '/writer')
  await expect(page.getByText('Add your Anthropic API key in Settings')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Write listing' })).toBeDisabled()
  await a11y(page)
})

test('F05-N2 a malformed key is refused, or the key field is locked when there is no keychain', async ({ page }) => {
  await setup(page)
  await go(page, '/settings?tab=ai')
  const noKeychain = page.getByText('This computer has no keychain')
  const field = page.getByLabel('Save key', { exact: true })
  await expect(page.getByText('No key saved.')).toBeVisible() // status has loaded
  await expect(field).toBeVisible()
  if (await noKeychain.isVisible()) {
    await expect(field).toBeDisabled()
  } else {
    await field.fill('abc')
    await page.getByRole('button', { name: 'Save key' }).click()
    await expect(page.getByText('Anthropic did not accept the API key')).toBeVisible()
  }
  await a11y(page)
})

test('F06-H1 + F06-E1 + F06-N1 profit, loss and bad input', async ({ page }) => {
  await setup(page)
  await go(page, '/calculator')
  await page.getByLabel('Selling price (EGP)').fill('300')
  await page.getByLabel('Product cost (EGP)').fill('120')
  await page.getByLabel('Shipping and packing per unit').fill('10')
  await page.getByLabel('Ads per unit').fill('15')
  // placeholder fee profile: 10% referral, 14% VAT on fees
  await expect(page.getByText('EGP 120.80')).toBeVisible()
  await expect(page.getByText('EGP 34.20')).toBeVisible()
  await expect(page.getByText('40.3%')).toBeVisible()
  await expect(page.getByText('EGP 163.66')).toBeVisible()
  await a11y(page)
  await page.getByLabel('Selling price (EGP)').fill('100')
  await expect(page.getByText('You lose money at this price.')).toBeVisible()
  await page.getByLabel('Selling price (EGP)').fill('abc')
  await expect(page.getByText('Enter a price like 299 or 299.50.')).toBeVisible()
  await expect(page.getByText('Enter a selling price to see the numbers.')).toBeVisible()
})
