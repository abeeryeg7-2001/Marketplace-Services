import type { Alert, AlertKind, ListingDraft, Marketplace } from '@shared/types'
import { all, get, nowIso, run, tx, uuid, type Db } from '../db'
import { getSettings } from './core'

// ---------- alerts ----------

interface AlertDbRow { id: string; kind: AlertKind; product_id: string | null; listing_id: string | null; watch_id: string | null; params: string; created_at: string; read_at: string | null }
const toAlert = (r: AlertDbRow): Alert => ({ id: r.id, kind: r.kind, productId: r.product_id, listingId: r.listing_id, watchId: r.watch_id, params: JSON.parse(r.params || '{}'), createdAt: r.created_at, readAt: r.read_at })

export function listAlerts(db: Db, unreadOnly = false): Alert[] {
  return all<AlertDbRow>(db, `select * from alerts ${unreadOnly ? 'where read_at is null' : ''} order by created_at desc limit 200`).map(toAlert)
}
export function markRead(db: Db, id: string) {
  run(db, 'update alerts set read_at = ? where id = ? and read_at is null', [nowIso(), id])
}
export function markAllRead(db: Db) {
  run(db, 'update alerts set read_at = ? where read_at is null', [nowIso()])
}

/** Insert unless the same condition is already alerted. Returns the alert when it is new. */
export function raise(db: Db, kind: AlertKind, key: string, refs: { productId?: string | null; listingId?: string | null; watchId?: string | null }, params: Record<string, string | number>): Alert | null {
  if (get(db, 'select 1 from alerts where dedupe_key = ?', [key])) return null
  const id = uuid()
  run(db, 'insert into alerts (id, kind, product_id, listing_id, watch_id, params, dedupe_key, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)', [
    id, kind, refs.productId ?? null, refs.listingId ?? null, refs.watchId ?? null, JSON.stringify(params), key, nowIso()
  ])
  return toAlert(get<AlertDbRow>(db, 'select * from alerts where id = ?', [id])!)
}

/**
 * Re-evaluates stock and price conditions. New alerts are returned (for desktop notifications);
 * alerts whose condition has cleared are removed so they can fire again later.
 */
export function evaluateAlerts(db: Db): Alert[] {
  const settings = getSettings(db)
  const created: Alert[] = []
  tx(db, () => {
    // stock
    const listings = all<{ id: string; product_id: string; quantity: number; threshold: number; name: string; marketplace: Marketplace; country: string }>(
      db,
      `select l.id, l.product_id, l.quantity, coalesce(p.low_stock_threshold, ?) threshold, coalesce(nullif(p.name_en, ''), p.name_ar) name, s.marketplace, s.country
       from listings l join products p on p.id = l.product_id join stores s on s.id = l.store_id
       where l.status <> 'inactive' and s.enabled = 1`,
      [settings.defaultLowStock]
    )
    const liveKeys = new Set<string>()
    for (const l of listings) {
      const base = { name: l.name, marketplace: l.marketplace, country: l.country, qty: l.quantity }
      if (l.quantity === 0) {
        const key = `out:${l.id}`
        liveKeys.add(key)
        const a = raise(db, 'out_of_stock', key, { productId: l.product_id, listingId: l.id }, base)
        if (a) created.push(a)
      } else if (l.quantity <= l.threshold) {
        const key = `low:${l.id}`
        liveKeys.add(key)
        const a = raise(db, 'low_stock', key, { productId: l.product_id, listingId: l.id }, base)
        if (a) created.push(a)
      }
    }
    for (const r of all<{ id: string; dedupe_key: string }>(db, "select id, dedupe_key from alerts where kind in ('low_stock','out_of_stock')")) {
      if (!liveKeys.has(r.dedupe_key)) run(db, 'delete from alerts where id = ?', [r.id])
    }

    // competitor undercuts
    const undercutKeys = new Set<string>()
    if (settings.undercutAlerts) {
      const rows = all<{ watch_id: string; product_id: string; listing_id: string; price: number; own: number; currency: string; name: string; label: string; marketplace: Marketplace; country: string }>(
        db,
        `select w.id watch_id, w.product_id, l.id listing_id, w.last_price_minor price, l.price_minor own, l.currency, coalesce(nullif(p.name_en, ''), p.name_ar) name, w.label, s.marketplace, s.country
         from watches w join listings l on l.product_id = w.product_id and l.store_id = w.store_id
         join products p on p.id = w.product_id join stores s on s.id = w.store_id
         where w.kind = 'competitor' and w.enabled = 1 and w.last_status = 'ok' and w.last_price_minor is not null
           and l.price_minor is not null and w.last_currency = l.currency and w.last_price_minor < l.price_minor and s.enabled = 1`
      )
      for (const r of rows) {
        const key = `undercut:${r.watch_id}:${r.price}`
        undercutKeys.add(key)
        const a = raise(db, 'undercut', key, { productId: r.product_id, listingId: r.listing_id, watchId: r.watch_id }, { name: r.name, priceMinor: r.price, ownMinor: r.own, currency: r.currency, label: r.label, marketplace: r.marketplace, country: r.country })
        if (a) created.push(a)
      }
    }
    for (const r of all<{ id: string; dedupe_key: string }>(db, "select id, dedupe_key from alerts where kind = 'undercut'")) {
      if (!undercutKeys.has(r.dedupe_key)) run(db, 'delete from alerts where id = ?', [r.id])
    }
  })
  return created
}

// ---------- AI drafts ----------

interface DraftDbRow { id: string; product_id: string | null; marketplace: Marketplace; lang: 'ar' | 'en'; title: string; bullets: string; description: string; keywords: string; model: string; created_at: string }
const toDraft = (r: DraftDbRow): ListingDraft => ({ id: r.id, productId: r.product_id, marketplace: r.marketplace, lang: r.lang, title: r.title, bullets: safeArray(r.bullets), description: r.description, keywords: r.keywords, model: r.model, createdAt: r.created_at })
function safeArray(s: string): string[] {
  try {
    const v = JSON.parse(s)
    return Array.isArray(v) ? v.map(String) : []
  } catch {
    return []
  }
}

export function listDrafts(db: Db, productId?: string): ListingDraft[] {
  return all<DraftDbRow>(db, `select * from listing_drafts ${productId ? 'where product_id = ?' : ''} order by created_at desc limit 100`, productId ? [productId] : []).map(toDraft)
}

export function saveDraft(db: Db, d: ListingDraft): ListingDraft {
  const id = uuid()
  const productId = d.productId && get(db, 'select 1 from products where id = ?', [d.productId]) ? d.productId : null
  run(db, 'insert into listing_drafts (id, product_id, marketplace, lang, title, bullets, description, keywords, model, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id, productId, d.marketplace === 'noon' ? 'noon' : 'amazon', d.lang === 'en' ? 'en' : 'ar', String(d.title).slice(0, 1000),
    JSON.stringify((d.bullets || []).map((b) => String(b).slice(0, 1000)).slice(0, 10)), String(d.description).slice(0, 10000), String(d.keywords).slice(0, 1000), String(d.model || ''), nowIso()
  ])
  return toDraft(get<DraftDbRow>(db, 'select * from listing_drafts where id = ?', [id])!)
}

export function removeDraft(db: Db, id: string) {
  run(db, 'delete from listing_drafts where id = ?', [id])
}
