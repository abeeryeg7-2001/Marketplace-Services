import { test as base, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(__dirname, '..')
const AXE_SOURCE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

export const test = base.extend<{ dataDir: string; app: ElectronApplication; page: Page }>({
  dataDir: async ({}, use) => {
    const dir = mkdtempSync(join(tmpdir(), 'seller-desk-e2e-'))
    await use(dir)
    rmSync(dir, { recursive: true, force: true })
  },
  app: async ({ dataDir }, use) => {
    const app = await _electron.launch({
      args: ['--no-sandbox', join(ROOT, 'out/main/index.js')],
      cwd: ROOT,
      env: { ...process.env, SELLER_DESK_DATA_DIR: dataDir, SELLER_DESK_E2E_FAST: '1', SELLER_DESK_E2E_FETCH_DIR: join(ROOT, 'e2e/pages') }
    })
    await use(app)
    await app.close()
  },
  page: async ({ app }, use) => {
    const page = await app.firstWindow()
    await page.setViewportSize({ width: 1440, height: 900 })
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    await use(page)
    expect(errors, 'console errors').toEqual([])
  }
})
export { expect }

/** First run in English. */
export async function setup(page: Page, opts: { demo?: boolean } = {}) {
  await page.getByRole('radio', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: /Welcome to/ })).toBeVisible()
  if (opts.demo === false) await page.getByLabel('Start with demo data').uncheck()
  await page.getByRole('button', { name: 'Get started' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
}

export async function go(page: Page, hash: string) {
  await page.evaluate((h) => { location.hash = h }, hash)
}

/** WCAG 2.1 A/AA scan; serious and critical findings fail. */
export async function a11y(page: Page) {
  await page.waitForTimeout(300)
  // axe's Playwright helper opens a second page, which Electron does not allow: inject axe-core directly.
  if (!(await page.evaluate(() => 'axe' in window))) await page.evaluate(AXE_SOURCE)
  const res = (await page.evaluate(() =>
    (window as unknown as { axe: { run: (ctx: Document, o: object) => Promise<unknown> } }).axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
  )) as { violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }
  const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
}

export async function stubOpen(app: ElectronApplication, file: string) {
  await app.evaluate(({ dialog }, f) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [f] })) as never
  }, file)
}
export async function stubSave(app: ElectronApplication, file: string) {
  await app.evaluate(({ dialog }, f) => {
    dialog.showSaveDialog = (async () => ({ canceled: false, filePath: f })) as never
  }, file)
}
export const FILES = join(ROOT, 'e2e/files')
