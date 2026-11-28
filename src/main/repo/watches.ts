import type { CheckStatus, Currency, PricePoint, Watch, WatchKind, WatchRow } from '@shared/types'
import { parseProductUrl, urlMatchesStore } from '@shared/urls'
import { all, b2i, bool, get, nowIso, run, tx, uuid, type Db } from '../db'
import { getStore, listStores } from './core'
import { UserError } from './errors'

export interface WatchDbRow {
  id: string; product_id: string; store_id: string; listing_id: string | null; kind: WatchKind; label: string; url: string; enabled: number
  last_price_minor: number | null; last_currency: Currency | null; last_status: CheckStatus | null; last_error: string; last_checked_at: string | null; fail_count: number
}

export const toWatch = (r: WatchDbRow): Watch => ({
  id: r.id, productId: r.product_id, storeId: r.store_id, listingId: r.listing_id, kind: r.kind, label: r.label, url: r.url, enabled: bool(r.enabled),
  lastPriceMinor: r.last_price_minor, lastCurrency: r.last_currency, lastStatus: r.last_status, lastError: r.last_error, lastCheckedAt: r.last_checked_at, failCount: r.fail_count
})

export function getWatch(db: Db, id: string): Watch | undefined {
  const r = get<WatchDbRow>(db, 'select * from watches where id = ?', [id])
  return r ? toWatch(r) : undefined
}

export function listWatchesForProduct(db: Db, productId: string): Watch[] {
  return all<WatchDbRow>(db, "select * from watches where product_id = ? order by kind = 'competitor', created_at", [productId]).map(toWatch)
}

export function listWatchRows(db: Db, productId?: string): WatchRow[] {
  const rows = all<WatchDbRow & { name_ar: string; name_en: string; sku: string; own_price: number | null; prev_price: number | null }>(
    db,
    `select w.*, p.name_ar, p.name_en, p.sku,
       (select l.price_minor from listings l where l.product_id = w.product_id and l.store_id = w.store_id) as own_price,
       (select pp.price_minor from price_points pp where pp.watch_id = w.id and pp.status = 'ok' and pp.price_minor is not null
          order by pp.checked_at desc limit 1 offset 1) as prev_price
     from watches w join products p on p.id = w.product_id
     ${productId ? 'where w.product_id = ?' : ''}
     order by p.name_en, p.name_ar, w.kind = 'competitor', w.created_at`,
    productId ? [productId] : []
  )
  return rows.map((r) => ({
    ...toWatch(r),
    productName: r.name_en || r.name_ar,
    productSku: r.sku,
    ownPriceMinor: r.own_price,
    previousPriceMinor: r.prev_price
  }))
}

/** Add a page to watch. The URL must be an Amazon or Noon product page for one of the user's stores. */
export function addWatch(db: Db, input: { productId: string; url: string; kind: WatchKind; label: string; storeId?: string; listingId?: string | null }): Watch {
  const parsed = parseProductUrl(input.url)
  if (!parsed) throw new UserError('prices.unsupported')
  if (!get(db, 'select 1 from products where id = ?', [input.productId])) throw new UserError('common.unknownError', 'unknown product')
  let storeId = input.storeId
  if (storeId) {
    const s = getStore(db, storeId)
    if (!s || !urlMatchesStore(parsed.url, s.marketplace, s.country)) throw new UserError('prices.unsupported')
  } else {
    const s = listStores(db).find((st) => st.marketplace === parsed.marketplace && (parsed.country === null || st.country === parsed.country))
    if (!s) throw new UserError('prices.unsupported')
    storeId = s.id
  }
  if (get(db, 'select 1 from watches where url = ?', [parsed.url])) throw new UserError('prices.duplicate')
  const id = uuid()
  const t = nowIso()
  run(db, 'insert into watches (id, product_id, store_id, listing_id, kind, label, url, enabled, last_error, fail_count, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, 1, \'\', 0, ?, ?)', [
    id, input.productId, storeId, input.listingId ?? null, input.kind, (input.label || '').trim().slice(0, 80), parsed.url, t, t
  ])
  return getWatch(db, id)!
}

export function updateWatch(db: Db, id: string, patch: { label?: string; enabled?: boolean }): Watch {
  const w = getWatch(db, id)
  if (!w) throw new UserError('common.unknownError', 'unknown watch')
  run(db, 'update watches set label = ?, enabled = ?, updated_at = ? where id = ?', [
    patch.label !== undefined ? patch.label.trim().slice(0, 80) : w.label, b2i(patch.enabled ?? w.enabled), nowIso(), id
  ])
  return getWatch(db, id)!
}

export function removeWatch(db: Db, id: string) {
  run(db, 'delete from watches where id = ?', [id])
}

export function recordCheck(db: Db, watchId: string, res: { status: CheckStatus; priceMinor: number | null; currency: Currency | null; inStock: boolean | null; error?: string }, at = nowIso()) {
  tx(db, () => {
    run(db, 'insert into price_points (id, watch_id, checked_at, status, price_minor, currency, in_stock) values (?, ?, ?, ?, ?, ?, ?)', [
      uuid(), watchId, at, res.status, res.priceMinor, res.currency, res.inStock === null ? null : b2i(res.inStock)
    ])
    const ok = res.status === 'ok'
    run(
      db,
      `update watches set last_status = ?, last_checked_at = ?, last_error = ?, updated_at = ?,
         fail_count = case when ? then 0 else fail_count + 1 end,
         last_price_minor = case when ? then ? else last_price_minor end,
         last_currency = case when ? then ? else last_currency end
       where id = ?`,
      [res.status, at, (res.error || '').slice(0, 300), at, b2i(ok), b2i(ok), res.priceMinor, b2i(ok), res.currency, watchId]
    )
  })
}

export function priceHistory(db: Db, watchId: string, days: number): PricePoint[] {
  const since = new Date(Date.now() - Math.max(1, days) * 86400000).toISOString()
  return all<{ checked_at: string; status: CheckStatus; price_minor: number | null; currency: Currency | null }>(
    db,
    'select checked_at, status, price_minor, currency from price_points where watch_id = ? and checked_at >= ? order by checked_at',
    [watchId, since]
  ).map((r) => ({ checkedAt: r.checked_at, status: r.status, priceMinor: r.price_minor, currency: r.currency }))
}

export function enabledWatches(db: Db): Watch[] {
  return all<WatchDbRow>(db, 'select w.* from watches w join stores s on s.id = w.store_id where w.enabled = 1 and s.enabled = 1 order by w.last_checked_at is not null, w.last_checked_at, w.created_at, w.rowid').map(toWatch)
}
