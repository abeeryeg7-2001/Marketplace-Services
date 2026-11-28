import * as cheerio from 'cheerio'
import type { CheckStatus, Currency, PriceCheckResult } from '@shared/types'
import { detectCurrency, parseLocaleNumber } from '@shared/money'
import { parseProductUrl } from '@shared/urls'
import { COUNTRY_CURRENCY } from '@shared/types'

export interface PageResponse {
  status: number
  finalUrl: string
  body: string
}

type CheerioRoot = ReturnType<typeof cheerio.load>

const result = (status: CheckStatus, extra: Partial<PriceCheckResult> = {}): PriceCheckResult => ({
  status, priceMinor: null, currency: null, inStock: null, title: '', source: '', ...extra
})

/** Pages a site shows to automated visitors instead of the product. Never worked around: the caller backs off. */
export function isBlocked(res: PageResponse): boolean {
  // 429 = rate limited. 503/403 = Amazon's "Sorry! Something went wrong" page and most bot walls.
  if (res.status === 429 || res.status === 503 || res.status === 403) return true
  const title = (res.body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim()
  if (/robot check|captcha|access denied|attention required|are you a (robot|human)|request blocked/i.test(title)) return true
  return /\/errors\/validateCaptcha|Type the characters you see in this image|px-captcha|_Incapsula_|cf-chl-|unusual traffic from your (computer|network)/i.test(res.body.slice(0, 60000))
}

function toMinor(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value * 100) : null
  if (typeof value === 'string') {
    const n = parseLocaleNumber(value)
    return n !== null && n > 0 ? Math.round(n * 100) : null
  }
  return null
}

function asCurrency(v: unknown): Currency | null {
  if (typeof v !== 'string') return null
  const up = v.trim().toUpperCase()
  return up === 'EGP' || up === 'SAR' || up === 'AED' ? up : detectCurrency(v)
}

function availabilityFrom(v: unknown): boolean | null {
  if (typeof v !== 'string') return null
  if (/InStock|LimitedAvailability|OnlineOnly|PreOrder/i.test(v)) return true
  if (/OutOfStock|SoldOut|Discontinued/i.test(v)) return false
  return null
}

// ---------- strategy 1: JSON-LD ----------

function* walk(node: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(node)) for (const n of node) yield* walk(n)
  else if (node && typeof node === 'object') {
    yield node as Record<string, unknown>
    for (const v of Object.values(node as object)) if (v && typeof v === 'object') yield* walk(v)
  }
}

function fromJsonLd($: CheerioRoot): Partial<PriceCheckResult> | null {
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    let data: unknown
    try {
      data = JSON.parse($(el).text())
    } catch {
      continue
    }
    for (const o of walk(data)) {
      const type = o['@type']
      if (!(type === 'Product' || (Array.isArray(type) && type.includes('Product')))) continue
      const offersRaw = o.offers
      const offers = Array.isArray(offersRaw) ? offersRaw : offersRaw ? [offersRaw] : []
      for (const off of offers as Array<Record<string, unknown>>) {
        const price = toMinor(off.price ?? off.lowPrice ?? (off.priceSpecification as Record<string, unknown> | undefined)?.price)
        if (price) {
          return { priceMinor: price, currency: asCurrency(off.priceCurrency), inStock: availabilityFrom(off.availability), title: typeof o.name === 'string' ? o.name : '', source: 'json-ld' }
        }
      }
    }
  }
  return null
}

// ---------- strategy 2: page data embedded in scripts ----------

/** Amazon embeds the buy-box price as JSON (twister price data). */
function fromAmazonEmbedded($: CheerioRoot): Partial<PriceCheckResult> | null {
  const blobs = $('.twister-plus-buying-options-price-data, [data-a-state*="price"], script[type="a-state"]').toArray()
  for (const el of blobs) {
    let data: unknown
    try {
      data = JSON.parse($(el).text())
    } catch {
      continue
    }
    for (const o of walk(data)) {
      const amount = o.priceAmount ?? o.amount
      const price = toMinor(amount)
      if (price && (typeof o.displayPrice === 'string' || typeof o.currencySymbol === 'string' || typeof o.currency === 'string')) {
        return { priceMinor: price, currency: asCurrency(o.currency) ?? detectCurrency(String(o.displayPrice ?? o.currencySymbol ?? '')), source: 'amazon-embedded' }
      }
    }
  }
  return null
}

/** Noon is a Next.js site: the product, with its offers, is in __NEXT_DATA__. Match by the SKU in the link. */
function fromNoonNextData($: CheerioRoot, sku: string | null): Partial<PriceCheckResult> | null {
  const raw = $('script#__NEXT_DATA__').text()
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  const priceOf = (o: Record<string, unknown>) => toMinor(o.sale_price ?? o.salePrice ?? o.price ?? o.offer_price)
  for (const o of walk(data)) {
    const id = String(o.sku ?? o.sku_config ?? '').toUpperCase()
    if (sku && id !== sku && !(id && sku.startsWith(id))) continue
    // prefer the first offer of the product (the one the page shows)
    const variants = Array.isArray(o.variants) ? (o.variants as Array<Record<string, unknown>>) : [o]
    for (const v of variants) {
      const offers = Array.isArray(v.offers) ? (v.offers as Array<Record<string, unknown>>) : []
      for (const off of offers) {
        const p = priceOf(off)
        if (p) return { priceMinor: p, currency: asCurrency(off.currency ?? off.currency_code ?? o.currency), inStock: typeof off.stock === 'number' ? off.stock > 0 : true, title: String(o.product_title ?? o.name ?? ''), source: 'noon-next-data' }
      }
    }
    if (sku && id === sku) {
      const p = priceOf(o)
      if (p) return { priceMinor: p, currency: asCurrency(o.currency), title: String(o.product_title ?? o.name ?? ''), source: 'noon-next-data' }
    }
  }
  return null
}

// ---------- strategy 3: visible price elements ----------

const AMAZON_SELECTORS = [
  '#corePrice_feature_div .a-price .a-offscreen',
  '#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen',
  '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
  '#apex_desktop .a-price .a-offscreen',
  '#price_inside_buybox',
  '#newBuyBoxPrice',
  '#priceblock_dealprice',
  '#priceblock_saleprice',
  '#priceblock_ourprice',
  '#tp_price_block_total_price_ww .a-offscreen'
]
const NOON_SELECTORS = ['[data-qa="div-price-now"]', '[data-qa="price-now"]', '.priceNow', '[class*="PriceNow"]', '[class*="priceNow"]']

function fromSelectors($: CheerioRoot, selectors: string[]): Partial<PriceCheckResult> | null {
  for (const sel of selectors) {
    for (const el of $(sel).toArray()) {
      const text = $(el).text().trim()
      const price = toMinor(text)
      if (price) return { priceMinor: price, currency: detectCurrency(text), source: `css:${sel}` }
    }
  }
  // Amazon whole + fraction split (no offscreen copy)
  const whole = $('#corePriceDisplay_desktop_feature_div .a-price-whole, #corePrice_feature_div .a-price-whole').first().text().replace(/[^\d٠-٩,٬.]/g, '')
  if (whole) {
    const frac = $('#corePriceDisplay_desktop_feature_div .a-price-fraction, #corePrice_feature_div .a-price-fraction').first().text().replace(/\D/g, '') || '00'
    const price = toMinor(`${whole.replace(/[.,٬]$/, '')}.${frac}`)
    const sym = $('#corePriceDisplay_desktop_feature_div .a-price-symbol, #corePrice_feature_div .a-price-symbol').first().text()
    if (price) return { priceMinor: price, currency: detectCurrency(sym), source: 'css:a-price-whole' }
  }
  return null
}

// ---------- strategy 4: meta tags ----------

function fromMeta($: CheerioRoot): Partial<PriceCheckResult> | null {
  const amount = $('meta[property="product:price:amount"], meta[property="og:price:amount"], meta[itemprop="price"]').first().attr('content')
  const price = toMinor(amount)
  if (!price) return null
  const cur = $('meta[property="product:price:currency"], meta[property="og:price:currency"], meta[itemprop="priceCurrency"]').first().attr('content')
  return { priceMinor: price, currency: asCurrency(cur), source: 'meta' }
}

function availabilityText($: CheerioRoot): boolean | null {
  const t = `${$('#availability').text()} ${$('#outOfStock').text()} ${$('[data-qa="out-of-stock"]').text()}`.toLowerCase()
  if (!t.trim()) return null
  if (/currently unavailable|out of stock|غير متوفر|نفد|نفذ/.test(t)) return false
  if (/in stock|متوفر|left in stock|only \d+/.test(t)) return true
  return null
}

/** Reads a product page. `url` is the watched link (used to pick the right product on Noon and the default currency). */
export function extractPrice(url: string, res: PageResponse): PriceCheckResult {
  if (isBlocked(res)) return result('blocked', { error: `HTTP ${res.status}` })
  if (res.status === 404 || res.status === 410) return result('unavailable', { error: `HTTP ${res.status}` })
  if (res.status < 200 || res.status >= 400) return result('error', { error: `HTTP ${res.status}` })
  const parsed = parseProductUrl(url)
  const final = parseProductUrl(res.finalUrl)
  if (!parsed) return result('error', { error: 'unsupported link' })
  if (!final || final.marketplace !== parsed.marketplace) return result('error', { error: 'redirected away from the product page' })

  const $ = cheerio.load(res.body)
  const title = ($('#productTitle').text() || $('h1').first().text() || $('meta[property="og:title"]').attr('content') || '').trim().replace(/\s+/g, ' ').slice(0, 300)
  const strategies =
    parsed.marketplace === 'amazon'
      ? [() => fromAmazonEmbedded($), () => fromSelectors($, AMAZON_SELECTORS), () => fromJsonLd($), () => fromMeta($)]
      : [() => fromNoonNextData($, parsed.id), () => fromJsonLd($), () => fromSelectors($, NOON_SELECTORS), () => fromMeta($)]
  const stock = availabilityText($)
  for (const s of strategies) {
    const found = s()
    if (found?.priceMinor) {
      const fallbackCurrency = parsed.country ? COUNTRY_CURRENCY[parsed.country] : null
      const inStock = found.inStock ?? stock
      return {
        status: 'ok',
        priceMinor: found.priceMinor,
        currency: found.currency ?? fallbackCurrency,
        inStock,
        title: found.title || title,
        source: found.source ?? ''
      }
    }
  }
  if (stock === false) return result('unavailable', { title, inStock: false, source: 'availability' })
  return result('no_price', { title, inStock: stock })
}
