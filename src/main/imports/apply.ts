import type { Currency, ImportKind, ImportRecord, ImportResult, Store } from '@shared/types'
import { detectCurrency, parseLocaleNumber } from '@shared/money'
import { all, get, nowIso, run, tx, uuid, type Db } from '../db'
import { findProductForRow } from '../repo/products'
import { FIELDS, cellText, parseFulfilment, parseListingStatus, parseOrderStatus, parseReportDate, type Cell, type Table } from './parse'

const MAX_ERRORS = 50

function getter(table: Table, mapping: Record<string, string>) {
  const idx: Record<string, number> = {}
  for (const [field, header] of Object.entries(mapping)) {
    const i = table.headers.indexOf(header)
    if (i >= 0) idx[field] = i
  }
  return {
    has: (f: string) => f in idx,
    cell: (row: Cell[], f: string): Cell => (f in idx ? row[idx[f]] : null),
    text: (row: Cell[], f: string) => (f in idx ? cellText(row[idx[f]]) : '')
  }
}

const toMinor = (c: Cell): number | null => {
  if (typeof c === 'number') return Math.round(c * 100)
  const n = parseLocaleNumber(cellText(c))
  return n === null ? null : Math.round(n * 100)
}
const toQty = (c: Cell): number | null => {
  if (typeof c === 'number') return Number.isFinite(c) && c >= 0 ? Math.floor(c) : null
  const n = parseLocaleNumber(cellText(c))
  return n === null || n < 0 ? null : Math.floor(n)
}

export function missingRequired(kind: ImportKind, mapping: Record<string, string>, headers: string[]): string[] {
  return FIELDS[kind].filter((f) => f.required && !(mapping[f.key] && headers.includes(mapping[f.key]))).map((f) => f.key)
}

export function applyImport(db: Db, store: Store, kind: ImportKind, table: Table, mapping: Record<string, string>, fileName: string): ImportResult {
  const missing = missingRequired(kind, mapping, table.headers)
  if (missing.length) throw new Error(`missing:${missing.join(',')}`)
  return kind === 'orders' ? importOrders(db, store, table, mapping, fileName) : importInventory(db, store, table, mapping, fileName)
}

function currencyOk(store: Store, c: Cell): Currency | null | 'mismatch' {
  const t = cellText(c)
  if (!t) return null
  const cur = detectCurrency(t)
  if (!cur) return null
  return cur === store.currency ? cur : 'mismatch'
}

function importOrders(db: Db, store: Store, table: Table, mapping: Record<string, string>, fileName: string): ImportResult {
  const g = getter(table, mapping)
  const res: ImportResult = { rowsTotal: table.rows.length, imported: 0, updated: 0, skipped: 0, errors: [], productsCreated: 0 }
  const skip = (row: number, message: string) => {
    res.skipped++
    if (res.errors.length < MAX_ERRORS) res.errors.push({ row, message })
  }
  // Amazon reports one row per item: group by order number.
  const groups = new Map<string, Array<{ row: Cell[]; line: number }>>()
  table.rows.forEach((row, i) => {
    const id = g.text(row, 'orderId')
    const line = i + 2 // 1-based, after the header row
    if (!id) return skip(line, 'no order number')
    const arr = groups.get(id) ?? []
    arr.push({ row, line })
    groups.set(id, arr)
  })
  const importId = uuid()
  const t = nowIso()
  // Amazon's item price is the amount for the whole line; Noon's offer price is per unit.
  const linePrice = store.marketplace === 'amazon'
  tx(db, () => {
    run(db, 'insert into imports (id, store_id, kind, file_name, mapping, created_at) values (?, ?, ?, ?, ?, ?)', [importId, store.id, 'orders', fileName.slice(0, 260), JSON.stringify(mapping), t])
    for (const [extId, rows] of groups) {
      const first = rows[0]
      const date = parseReportDate(g.cell(first.row, 'date'))
      if (!date) {
        rows.forEach((r) => skip(r.line, 'date not recognised'))
        continue
      }
      const cur = currencyOk(store, g.cell(first.row, 'currency'))
      if (cur === 'mismatch') {
        rows.forEach((r) => skip(r.line, `currency is not ${store.currency}`))
        continue
      }
      const items = rows.map(({ row }) => {
        const qty = g.has('quantity') ? toQty(g.cell(row, 'quantity')) ?? 1 : 1
        const price = g.has('itemPrice') ? toMinor(g.cell(row, 'itemPrice')) ?? 0 : 0
        const unit = linePrice && qty > 0 ? Math.round(price / qty) : price
        const sku = g.text(row, 'sku')
        const ext = g.text(row, 'externalId').toUpperCase()
        return { sku, ext, qty, unit, line: unit * qty, title: g.text(row, 'title').slice(0, 300), productId: findProductForRow(db, store.id, sku, ext), status: parseOrderStatus(g.cell(row, 'status')) }
      })
      const statedTotal = g.has('total') ? Math.max(...rows.map(({ row }) => toMinor(g.cell(row, 'total')) ?? 0)) : 0
      const total = statedTotal > 0 ? statedTotal : items.reduce((a, i) => a + i.line, 0)
      // an order is cancelled/returned only if every item is; otherwise use the most advanced live status
      const statuses = items.map((i) => i.status)
      const live = statuses.filter((s) => s !== 'cancelled' && s !== 'returned')
      const status = live.length === 0 ? (statuses.includes('returned') ? 'returned' : 'cancelled') : live.includes('delivered') ? 'delivered' : live.includes('shipped') ? 'shipped' : 'pending'
      const fulfilment = parseFulfilment(g.cell(first.row, 'fulfilment'), store.marketplace) ?? 'merchant'
      const existing = get<{ id: string }>(db, 'select id from orders where store_id = ? and external_order_id = ?', [store.id, extId])
      const oid = existing?.id ?? uuid()
      if (existing) {
        run(db, 'update orders set ordered_at = ?, status = ?, fulfilment = ?, total_minor = ?, item_count = ?, import_id = ?, updated_at = ? where id = ?', [date.toISOString(), status, fulfilment, total, items.reduce((a, i) => a + i.qty, 0), importId, t, oid])
        run(db, 'delete from order_items where order_id = ?', [oid])
        res.updated += rows.length
      } else {
        run(db, 'insert into orders (id, store_id, external_order_id, ordered_at, status, fulfilment, total_minor, currency, item_count, import_id, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
          oid, store.id, extId.slice(0, 120), date.toISOString(), status, fulfilment, total, store.currency, items.reduce((a, i) => a + i.qty, 0), importId, t, t
        ])
        res.imported += rows.length
      }
      for (const i of items) {
        run(db, 'insert into order_items (id, order_id, product_id, seller_sku, external_id, title, quantity, unit_price_minor, currency) values (?, ?, ?, ?, ?, ?, ?, ?, ?)', [uuid(), oid, i.productId, i.sku.slice(0, 80), i.ext.slice(0, 40), i.title, i.qty, Math.max(0, i.unit), store.currency])
      }
    }
    run(db, 'update imports set rows_total = ?, rows_imported = ?, rows_skipped = ? where id = ?', [res.rowsTotal, res.imported + res.updated, res.skipped, importId])
  })
  return res
}

function importInventory(db: Db, store: Store, table: Table, mapping: Record<string, string>, fileName: string): ImportResult {
  const g = getter(table, mapping)
  const res: ImportResult = { rowsTotal: table.rows.length, imported: 0, updated: 0, skipped: 0, errors: [], productsCreated: 0 }
  const skip = (row: number, message: string) => {
    res.skipped++
    if (res.errors.length < MAX_ERRORS) res.errors.push({ row, message })
  }
  const importId = uuid()
  const t = nowIso()
  tx(db, () => {
    run(db, 'insert into imports (id, store_id, kind, file_name, mapping, created_at) values (?, ?, ?, ?, ?, ?)', [importId, store.id, 'inventory', fileName.slice(0, 260), JSON.stringify(mapping), t])
    const seen = new Set<string>()
    table.rows.forEach((row, i) => {
      const line = i + 2
      const sku = g.text(row, 'sku').slice(0, 80)
      if (!sku) return skip(line, 'no SKU')
      const qty = toQty(g.cell(row, 'quantity'))
      if (qty === null) return skip(line, 'quantity is not a number')
      const ext = g.text(row, 'externalId').toUpperCase().slice(0, 40)
      const key = `${sku}|${ext}`
      if (seen.has(key)) return skip(line, 'same SKU twice in the file')
      seen.add(key)
      const price = g.has('price') ? toMinor(g.cell(row, 'price')) : null
      const status = g.has('listingStatus') ? parseListingStatus(g.cell(row, 'listingStatus')) : null
      const fulfilment = parseFulfilment(g.cell(row, 'fulfilment'), store.marketplace)
      const title = g.text(row, 'title').slice(0, 300)

      let productId = findProductForRow(db, store.id, sku, ext)
      if (!productId) {
        productId = uuid()
        let newSku = sku
        if (get(db, 'select 1 from products where sku = ?', [newSku])) newSku = `${sku}-${store.marketplace}-${store.country}`.slice(0, 80)
        const arabic = /[؀-ۿ]/.test(title)
        run(db, 'insert into products (id, sku, name_ar, name_en, brand, category, cost_minor, cost_currency, low_stock_threshold, notes, created_at, updated_at) values (?, ?, ?, ?, \'\', \'\', 0, ?, null, \'\', ?, ?)', [
          productId, newSku, arabic ? title || sku : '', arabic ? '' : title || sku, store.currency, t, t
        ])
        res.productsCreated++
      }
      if (ext && get(db, 'select 1 from listings where store_id = ? and external_id = ? and product_id <> ?', [store.id, ext, productId])) return skip(line, 'this ID belongs to another product')
      const existing = get<{ id: string; price_minor: number | null; status: string; fulfilment: string; external_id: string | null }>(db, 'select id, price_minor, status, fulfilment, external_id from listings where product_id = ? and store_id = ?', [productId, store.id])
      if (existing) {
        run(db, 'update listings set quantity = ?, price_minor = ?, status = ?, fulfilment = ?, external_id = ?, seller_sku = ?, updated_at = ? where id = ?', [
          qty, price ?? existing.price_minor, status ?? existing.status, fulfilment ?? existing.fulfilment, ext || existing.external_id, sku, t, existing.id
        ])
        res.updated++
      } else {
        run(db, 'insert into listings (id, product_id, store_id, external_id, seller_sku, url, price_minor, currency, quantity, fulfilment, status, issue_note, created_at, updated_at) values (?, ?, ?, ?, ?, null, ?, ?, ?, ?, ?, \'\', ?, ?)', [
          uuid(), productId, store.id, ext || null, sku, price, store.currency, qty, fulfilment ?? 'merchant', status ?? 'active', t, t
        ])
        res.imported++
      }
    })
    run(db, 'update imports set rows_total = ?, rows_imported = ?, rows_skipped = ? where id = ?', [res.rowsTotal, res.imported + res.updated, res.skipped, importId])
  })
  return res
}

export function recentImports(db: Db): ImportRecord[] {
  return all<{ id: string; store_id: string; kind: ImportKind; file_name: string; rows_total: number; rows_imported: number; rows_skipped: number; created_at: string }>(
    db, 'select * from imports order by created_at desc limit 20'
  ).map((r) => ({ id: r.id, storeId: r.store_id, kind: r.kind, fileName: r.file_name, rowsTotal: r.rows_total, rowsImported: r.rows_imported, rowsSkipped: r.rows_skipped, createdAt: r.created_at }))
}
