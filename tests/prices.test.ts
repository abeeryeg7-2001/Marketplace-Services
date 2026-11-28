import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { extractPrice, isBlocked } from '../src/main/prices/extract'
import { PriceQueue } from '../src/main/prices/queue'
import { openDb } from '../src/main/db'
import { addStore } from '../src/main/repo/core'
import { saveProduct } from '../src/main/repo/products'
import { addWatch, getWatch, priceHistory } from '../src/main/repo/watches'
import { listAlerts } from '../src/main/repo/alerts'
import { parseProductUrl } from '../src/shared/urls'
import { parseLocaleNumber } from '../src/shared/money'

const fx = (n: string) => readFileSync(join(__dirname, 'fixtures', n), 'utf8')
const AMZ = 'https://www.amazon.eg/dp/B0DEMO0001'
const NOON = 'https://www.noon.com/egypt-en/demo-bottle-1l/N70012345V/p/'
const ok = (body: string, url = AMZ) => ({ status: 200, finalUrl: url, body })

describe('links', () => {
  it('accepts Amazon and Noon product pages and normalises them', () => {
    expect(parseProductUrl('https://amazon.eg/Demo-Bottle/dp/b0demo0001/ref=sr_1_3?crid=x&keywords=y')).toMatchObject({ marketplace: 'amazon', country: 'EG', url: AMZ, id: 'B0DEMO0001' })
    expect(parseProductUrl('https://www.amazon.sa/gp/product/B0DEMO0002')).toMatchObject({ country: 'SA', url: 'https://www.amazon.sa/dp/B0DEMO0002' })
    expect(parseProductUrl(NOON + '?o=abc')).toMatchObject({ marketplace: 'noon', country: 'EG', id: 'N70012345V', url: NOON })
    expect(parseProductUrl('https://www.amazon.com/dp/B0DEMO0001')).toBeNull()
    expect(parseProductUrl('https://evil.example/www.amazon.eg/dp/B0DEMO0001')).toBeNull()
    expect(parseProductUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('numbers', () => {
  it('reads prices as marketplaces write them', () => {
    expect(parseLocaleNumber('EGP 1,299.00')).toBe(1299)
    expect(parseLocaleNumber('١٬٢٩٩٫٥٠ جنيه')).toBe(1299.5)
    expect(parseLocaleNumber('1.299,50 €')).toBe(1299.5)
    expect(parseLocaleNumber('SAR 89')).toBe(89)
    expect(parseLocaleNumber('1,299')).toBe(1299)
    expect(parseLocaleNumber('12,5')).toBe(12.5)
    expect(parseLocaleNumber('no price')).toBeNull()
  })
})

describe('extractPrice', () => {
  it('reads the Amazon buy-box price, not the struck-through list price', () => {
    const r = extractPrice(AMZ, ok(fx('amazon-embedded.html')))
    expect(r).toMatchObject({ status: 'ok', priceMinor: 44900, currency: 'EGP', inStock: true, source: 'amazon-embedded' })
    expect(r.title).toBe('Demo Steel Bottle 750 ml, Leak Proof')
  })
  it('reads Arabic digits from the visible Amazon price', () => {
    expect(extractPrice(AMZ, ok(fx('amazon-arabic-offscreen.html')))).toMatchObject({ status: 'ok', priceMinor: 129950, currency: 'EGP', inStock: true })
  })
  it('reports an unavailable product', () => {
    expect(extractPrice(AMZ, ok(fx('amazon-unavailable.html')))).toMatchObject({ status: 'unavailable', inStock: false })
  })
  it('recognises robot checks and the 503 sorry page as blocked', () => {
    expect(extractPrice(AMZ, ok(fx('amazon-robot.html'))).status).toBe('blocked')
    expect(extractPrice(AMZ, { status: 503, finalUrl: AMZ, body: '<title>عذرًا!</title>' }).status).toBe('blocked')
    expect(isBlocked({ status: 200, finalUrl: AMZ, body: '<script>var captchaConfig = {}</script><title>Product</title>' })).toBe(false)
  })
  it('picks the product in the Noon link, not a recommendation', () => {
    expect(extractPrice(NOON, ok(fx('noon-next-data.html'), NOON))).toMatchObject({ status: 'ok', priceMinor: 31900, currency: 'EGP', inStock: true, source: 'noon-next-data' })
  })
  it('falls back to JSON-LD on Noon', () => {
    const url = 'https://www.noon.com/egypt-ar/x/N99999999A/p/'
    expect(extractPrice(url, ok(fx('noon-jsonld-only.html'), url))).toMatchObject({ status: 'ok', priceMinor: 129900, inStock: false, source: 'json-ld' })
  })
  it('says no price instead of guessing', () => {
    expect(extractPrice(AMZ, ok('<html><head><title>x</title></head><body><p>Hello</p></body></html>')).status).toBe('no_price')
    expect(extractPrice(AMZ, { status: 200, finalUrl: 'https://www.google.com/', body: '' }).status).toBe('error')
    expect(extractPrice(AMZ, { status: 404, finalUrl: AMZ, body: '' }).status).toBe('unavailable')
  })
})

describe('PriceQueue', () => {
  function setup() {
    const db = openDb(':memory:')
    const s = addStore(db, 'amazon', 'EG')
    const p = saveProduct(db, { sku: 'S1', nameAr: '', nameEn: 'Bottle', brand: '', category: '', costMinor: 0, costCurrency: 'EGP', lowStockThreshold: null, notes: '',
      listings: [{ storeId: s.id, externalId: 'B0DEMO0001', sellerSku: '', url: AMZ, priceMinor: 50000, currency: 'EGP', quantity: 10, fulfilment: 'merchant', status: 'active', issueNote: '', watchOwn: true }] })
    const comp = addWatch(db, { productId: p.id, url: 'https://www.amazon.eg/dp/B0DEMO0009', kind: 'competitor', label: 'Other seller' })
    let clock = 1_000_000
    const sleeps: number[] = []
    return { db, p, comp, opts: { now: () => clock, sleep: async (ms: number) => { sleeps.push(ms); clock += ms }, minGapMs: 15000, jitterMs: 0 }, sleeps, advance: (ms: number) => { clock += ms } }
  }
  const waitDone = (q: PriceQueue) => new Promise<void>((resolve) => { const t = setInterval(() => { if (!(q as unknown as { busy: boolean }).busy) { clearInterval(t); resolve() } }, 5) })

  it('checks pages one at a time with a polite gap and raises an undercut alert', async () => {
    const { db, comp, opts, sleeps } = setup()
    const calls: string[] = []
    const q = new PriceQueue(db, async (url) => { calls.push(url); return ok(fx('amazon-embedded.html'), url) }, { progress: () => {}, done: () => {} }, opts)
    expect(q.enqueue()).toBe(2)
    await waitDone(q)
    expect(calls).toHaveLength(2)
    expect(sleeps.some((s) => s >= 15000)).toBe(true) // second request waited for the gap
    expect(getWatch(db, comp.id)).toMatchObject({ lastStatus: 'ok', lastPriceMinor: 44900 })
    expect(priceHistory(db, comp.id, 30)).toHaveLength(1)
    expect(listAlerts(db).map((a) => a.kind)).toContain('undercut')
  })

  it('stops for a site after a block and does not try again until the pause ends', async () => {
    const { db, opts, advance } = setup()
    const calls: string[] = []
    const q = new PriceQueue(db, async (url) => { calls.push(url); return { status: 503, finalUrl: url, body: '<title>Sorry</title>' } }, { progress: () => {}, done: () => {} }, opts)
    q.enqueue()
    await waitDone(q)
    expect(calls).toHaveLength(1) // the second page on the same site was skipped
    expect(q.progress().pausedHosts.map((h) => h.host)).toEqual(['www.amazon.eg'])
    expect(listAlerts(db).map((a) => a.kind)).toContain('blocked')
    q.enqueue()
    await waitDone(q)
    expect(calls).toHaveLength(1)
    advance(2 * 3600 * 1000 + 1)
    q.enqueue()
    await waitDone(q)
    expect(calls.length).toBeGreaterThan(1)
    // blocked again: the pause doubles
    const until = new Date(q.progress().pausedHosts[0].until).getTime()
    expect(until - opts.now()).toBeGreaterThan(3.9 * 3600 * 1000)
  })
})
