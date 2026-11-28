import type { Currency, FieldErrorInfo, Listing, ProductDetail, ProductInput, ProductQuery, ProductRow, ProductStats, Product } from '@shared/types'
import { expectedHost, parseProductUrl, urlMatchesStore } from '@shared/urls'
import { all, get, nowIso, run, tx, uuid, type Db } from '../db'
import { getSettings, listStores } from './core'
import { ValidationError } from './errors'
import { listWatchesForProduct } from './watches'

interface ProductDbRow {
  id: string; sku: string; name_ar: string; name_en: string; brand: string; category: string; cost_minor: number; cost_currency: Currency
  low_stock_threshold: number | null; notes: string; created_at: string; updated_at: string
}
interface ListingDbRow {
  id: string; product_id: string; store_id: string; external_id: string | null; seller_sku: string; url: string | null; price_minor: number | null
  currency: Currency; quantity: number; fulfilment: Listing['fulfilment']; status: Listing['status']; issue_note: string
}

const toProduct = (r: ProductDbRow): Product => ({
  id: r.id, sku: r.sku, nameAr: r.name_ar, nameEn: r.name_en, brand: r.brand, category: r.category, costMinor: r.cost_minor, costCurrency: r.cost_currency,
  lowStockThreshold: r.low_stock_threshold, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at
})
export const toListing = (r: ListingDbRow): Listing => ({
  id: r.id, productId: r.product_id, storeId: r.store_id, externalId: r.external_id ?? '', sellerSku: r.seller_sku, url: r.url ?? '', priceMinor: r.price_minor,
  currency: r.currency, quantity: r.quantity, fulfilment: r.fulfilment, status: r.status, issueNote: r.issue_note
})

export function stockFlags(listings: Listing[], threshold: number, enabledStores: Set<string>) {
  const live = listings.filter((l) => l.status !== 'inactive' && enabledStores.has(l.storeId))
  return {
    outOfStock: live.some((l) => l.quantity === 0),
    lowStock: live.some((l) => l.quantity > 0 && l.quantity <= threshold),
    hasIssue: live.some((l) => l.status === 'issue')
  }
}

function loadAll(db: Db): ProductRow[] {
  const settings = getSettings(db)
  const stores = listStores(db)
  const enabled = new Set(stores.filter((s) => s.enabled).map((s) => s.id))
  const products = all<ProductDbRow>(db, 'select * from products')
  const listings = all<ListingDbRow>(db, 'select * from listings').map(toListing)
  const byProduct = new Map<string, Listing[]>()
  for (const l of listings) (byProduct.get(l.productId) ?? byProduct.set(l.productId, []).get(l.productId)!).push(l)
  const watchCounts = new Map(all<{ product_id: string; n: number }>(db, 'select product_id, count(*) n from watches group by product_id').map((r) => [r.product_id, r.n]))
  const best = new Map(
    all<{ product_id: string; p: number; c: Currency }>(db, "select product_id, min(last_price_minor) p, last_currency c from watches where kind = 'competitor' and last_price_minor is not null group by product_id").map((r) => [r.product_id, { priceMinor: r.p, currency: r.c }])
  )
  return products.map((pr) => {
    const p = toProduct(pr)
    const ls = (byProduct.get(p.id) ?? []).sort((a, b) => stores.findIndex((s) => s.id === a.storeId) - stores.findIndex((s) => s.id === b.storeId))
    const threshold = p.lowStockThreshold ?? settings.defaultLowStock
    return {
      ...p,
      listings: ls,
      totalQty: ls.filter((l) => enabled.has(l.storeId)).reduce((s, l) => s + l.quantity, 0),
      ...stockFlags(ls, threshold, enabled),
      watchCount: watchCounts.get(p.id) ?? 0,
      bestCompetitor: best.get(p.id) ?? null
    }
  })
}

const norm = (s: string) => s.toLowerCase().normalize('NFKC').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')

/** All products matching the query, sorted, without paging. */
export function filterProducts(db: Db, q: ProductQuery): ProductRow[] {
  let rows = loadAll(db)
  const settings = getSettings(db)
  if (q.storeId) {
    rows = rows
      .filter((r) => r.listings.some((l) => l.storeId === q.storeId))
      .map((r) => {
        const ls = r.listings.filter((l) => l.storeId === q.storeId)
        return { ...r, ...stockFlags(ls, r.lowStockThreshold ?? settings.defaultLowStock, new Set([q.storeId!])), totalQty: ls.reduce((s, l) => s + l.quantity, 0) }
      })
  }
  if (q.q && q.q.trim()) {
    const needle = norm(q.q.trim())
    rows = rows.filter((r) => [r.nameAr, r.nameEn, r.sku, r.brand, ...r.listings.flatMap((l) => [l.externalId, l.sellerSku])].some((v) => v && norm(v).includes(needle)))
  }
  if (q.status && q.status !== 'all') {
    rows = rows.filter((r) => {
      const ls = q.storeId ? r.listings.filter((l) => l.storeId === q.storeId) : r.listings
      if (q.status === 'issue') return ls.some((l) => l.status === 'issue')
      if (q.status === 'active') return ls.some((l) => l.status === 'active')
      return ls.length > 0 && ls.every((l) => l.status === 'inactive')
    })
  }
  if (q.stock === 'low') rows = rows.filter((r) => r.lowStock)
  if (q.stock === 'out') rows = rows.filter((r) => r.outOfStock)
  const sort = q.sort ?? 'name'
  rows.sort((a, b) => {
    if (sort === 'sku') return a.sku.localeCompare(b.sku)
    if (sort === 'qty') return a.totalQty - b.totalQty
    if (sort === 'updated') return b.updatedAt.localeCompare(a.updatedAt)
    return (a.nameEn || a.nameAr).localeCompare(b.nameEn || b.nameAr)
  })
  return rows
}

export function listProducts(db: Db, q: ProductQuery): { rows: ProductRow[]; total: number } {
  const rows = filterProducts(db, q)
  const total = rows.length
  const pageSize = Math.min(200, Math.max(1, q.pageSize ?? 25))
  const page = Math.max(1, q.page ?? 1)
  return { rows: rows.slice((page - 1) * pageSize, page * pageSize), total }
}

export function productStats(db: Db, storeId?: string): ProductStats {
  const full = filterProducts(db, { storeId })
  return {
    total: full.length,
    active: full.filter((r) => r.listings.some((l) => l.status === 'active' && (!storeId || l.storeId === storeId))).length,
    withIssues: full.filter((r) => r.hasIssue).length,
    outOfStock: full.filter((r) => r.outOfStock).length,
    lowStock: full.filter((r) => r.lowStock).length
  }
}

export function getProduct(db: Db, id: string): ProductDetail | null {
  const r = get<ProductDbRow>(db, 'select * from products where id = ?', [id])
  if (!r) return null
  const listings = all<ListingDbRow>(db, 'select * from listings where product_id = ?', [id]).map(toListing)
  return { ...toProduct(r), listings, watches: listWatchesForProduct(db, id) }
}

const cleanText = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max)
const nonNegInt = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : null)

export function saveProduct(db: Db, input: ProductInput): ProductDetail {
  const errors: FieldErrorInfo[] = []
  const nameAr = cleanText(input.nameAr, 300)
  const nameEn = cleanText(input.nameEn, 300)
  const sku = cleanText(input.sku, 80)
  if (!nameAr && !nameEn) errors.push({ field: 'name', code: 'editor.errors.name' })
  if (!sku) errors.push({ field: 'sku', code: 'editor.errors.sku' })
  else if (get(db, 'select 1 from products where sku = ? and id <> ?', [sku, input.id ?? ''])) errors.push({ field: 'sku', code: 'editor.errors.skuTaken' })
  const cost = nonNegInt(input.costMinor)
  if (cost === null) errors.push({ field: 'cost', code: 'editor.errors.price' })
  if (input.lowStockThreshold !== null && nonNegInt(input.lowStockThreshold) === null) errors.push({ field: 'lowStock', code: 'editor.errors.number' })

  const stores = listStores(db)
  const listings = (input.listings || []).map((l, i) => {
    const store = stores.find((s) => s.id === l.storeId)
    if (!store) {
      errors.push({ field: `listings.${i}.store`, code: 'common.unknownError' })
      return null
    }
    const url = cleanText(l.url, 2000)
    let normalizedUrl = ''
    if (url) {
      const parsed = parseProductUrl(url)
      if (!/^https?:\/\//i.test(url) || !parsed) errors.push({ field: `listings.${store.id}.url`, code: 'editor.errors.url' })
      else if (!urlMatchesStore(url, store.marketplace, store.country)) errors.push({ field: `listings.${store.id}.url`, code: 'editor.errors.urlHost', params: { host: expectedHost(store.marketplace, store.country) } })
      else normalizedUrl = parsed.url
    }
    const externalId = cleanText(l.externalId, 40).toUpperCase()
    if (externalId && get(db, 'select 1 from listings where store_id = ? and external_id = ? and product_id <> ?', [store.id, externalId, input.id ?? ''])) {
      errors.push({ field: `listings.${store.id}.externalId`, code: 'editor.errors.externalTaken' })
    }
    const price = l.priceMinor === null ? null : nonNegInt(l.priceMinor)
    if (l.priceMinor !== null && price === null) errors.push({ field: `listings.${store.id}.price`, code: 'editor.errors.price' })
    const qty = nonNegInt(l.quantity)
    if (qty === null) errors.push({ field: `listings.${store.id}.quantity`, code: 'editor.errors.number' })
    return {
      id: l.id, storeId: store.id, externalId, sellerSku: cleanText(l.sellerSku, 80), url: normalizedUrl, priceMinor: price, currency: store.currency,
      quantity: qty ?? 0, fulfilment: l.fulfilment === 'marketplace' ? 'marketplace' : 'merchant', status: (['active', 'inactive', 'issue'] as const).includes(l.status) ? l.status : 'active',
      issueNote: cleanText(l.issueNote, 500), watchOwn: !!l.watchOwn
    }
  })
  if (errors.length) throw new ValidationError(errors)

  const t = nowIso()
  const id = input.id && get(db, 'select 1 from products where id = ?', [input.id]) ? input.id : uuid()
  tx(db, () => {
    const vals = [sku, nameAr, nameEn, cleanText(input.brand, 120), cleanText(input.category, 120), cost!, input.costCurrency || 'EGP', input.lowStockThreshold, cleanText(input.notes, 2000), t]
    if (id === input.id) run(db, 'update products set sku = ?, name_ar = ?, name_en = ?, brand = ?, category = ?, cost_minor = ?, cost_currency = ?, low_stock_threshold = ?, notes = ?, updated_at = ? where id = ?', [...vals, id])
    else run(db, 'insert into products (sku, name_ar, name_en, brand, category, cost_minor, cost_currency, low_stock_threshold, notes, updated_at, id, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...vals, id, t])

    const keepStores = new Set<string>()
    for (const l of listings) {
      if (!l) continue
      keepStores.add(l.storeId)
      const existing = get<{ id: string }>(db, 'select id from listings where product_id = ? and store_id = ?', [id, l.storeId])
      const lid = existing?.id ?? uuid()
      const lv = [l.externalId || null, l.sellerSku, l.url || null, l.priceMinor, l.currency, l.quantity, l.fulfilment, l.status, l.issueNote, t]
      if (existing) run(db, 'update listings set external_id = ?, seller_sku = ?, url = ?, price_minor = ?, currency = ?, quantity = ?, fulfilment = ?, status = ?, issue_note = ?, updated_at = ? where id = ?', [...lv, lid])
      else run(db, 'insert into listings (external_id, seller_sku, url, price_minor, currency, quantity, fulfilment, status, issue_note, updated_at, id, product_id, store_id, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...lv, lid, id, l.storeId, t])
      syncOwnWatch(db, id, l.storeId, lid, l.watchOwn ? l.url : '')
    }
    for (const old of all<{ id: string; store_id: string }>(db, 'select id, store_id from listings where product_id = ?', [id])) {
      if (!keepStores.has(old.store_id)) run(db, 'delete from listings where id = ?', [old.id])
    }
  })
  return getProduct(db, id)!
}

/** Keep exactly one 'own' watch per listing, pointing at the listing's page, or none. */
function syncOwnWatch(db: Db, productId: string, storeId: string, listingId: string, url: string) {
  const own = get<{ id: string; url: string }>(db, "select id, url from watches where listing_id = ? and kind = 'own'", [listingId])
  if (!url) {
    if (own) run(db, 'delete from watches where id = ?', [own.id])
    return
  }
  if (own && own.url === url) return
  const clash = get<{ id: string; kind: string }>(db, 'select id, kind from watches where url = ? and (listing_id is null or listing_id <> ?)', [url, listingId])
  if (clash) run(db, 'delete from watches where id = ?', [clash.id]) // the page is the user's own listing now
  const t = nowIso()
  if (own) run(db, "update watches set url = ?, last_price_minor = null, last_status = null, last_checked_at = null, fail_count = 0, updated_at = ? where id = ?", [url, t, own.id])
  else run(db, "insert into watches (id, product_id, store_id, listing_id, kind, label, url, enabled, last_error, fail_count, created_at, updated_at) values (?, ?, ?, ?, 'own', '', ?, 1, '', 0, ?, ?)", [uuid(), productId, storeId, listingId, url, t, t])
}

export function removeProduct(db: Db, id: string) {
  run(db, 'delete from products where id = ?', [id])
}

/** Find a product by SKU or by a listing's external id / seller SKU on a store. Used by imports. */
export function findProductForRow(db: Db, storeId: string, sku: string, externalId: string): string | null {
  const ext = externalId.trim().toUpperCase()
  if (ext) {
    const r = get<{ product_id: string }>(db, 'select product_id from listings where store_id = ? and external_id = ?', [storeId, ext])
    if (r) return r.product_id
  }
  const s = sku.trim()
  if (s) {
    const byListing = get<{ product_id: string }>(db, 'select product_id from listings where store_id = ? and seller_sku = ?', [storeId, s])
    if (byListing) return byListing.product_id
    const byProduct = get<{ id: string }>(db, 'select id from products where sku = ?', [s])
    if (byProduct) return byProduct.id
  }
  return null
}
