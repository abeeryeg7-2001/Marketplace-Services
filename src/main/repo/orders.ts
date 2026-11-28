import type { Currency, DashboardSummary, DateRange, OrderDetail, OrderQuery, OrderRow, OrderStatus, StoreSummary } from '@shared/types'
import { eachDay, isoDate, previousRange, rangeToUtc } from '@shared/dates'
import { all, get, type Db } from '../db'
import { getSettings, listStores } from './core'

interface OrderDbRow { id: string; store_id: string; external_order_id: string; ordered_at: string; status: OrderStatus; fulfilment: OrderRow['fulfilment']; total_minor: number; currency: Currency; item_count: number }
const toOrder = (r: OrderDbRow): OrderRow => ({ id: r.id, storeId: r.store_id, externalOrderId: r.external_order_id, orderedAt: r.ordered_at, status: r.status, fulfilment: r.fulfilment, totalMinor: r.total_minor, currency: r.currency, itemCount: r.item_count })

export function listOrders(db: Db, q: OrderQuery): { rows: OrderRow[]; total: number } {
  const where: string[] = []
  const params: Array<string | number> = []
  if (q.storeId) { where.push('o.store_id = ?'); params.push(q.storeId) }
  if (q.status && q.status !== 'all') { where.push('o.status = ?'); params.push(q.status) }
  if (q.fulfilment && q.fulfilment !== 'all') { where.push('o.fulfilment = ?'); params.push(q.fulfilment) }
  if (q.from && q.to) {
    const { start, end } = rangeToUtc({ from: q.from, to: q.to })
    where.push('o.ordered_at >= ? and o.ordered_at < ?')
    params.push(start, end)
  }
  if (q.q && q.q.trim()) {
    const like = `%${q.q.trim().replace(/[%_]/g, '')}%`
    where.push('(o.external_order_id like ? or exists (select 1 from order_items i where i.order_id = o.id and (i.seller_sku like ? or i.external_id like ? or i.title like ?)))')
    params.push(like, like, like, like)
  }
  const w = where.length ? `where ${where.join(' and ')}` : ''
  const total = get<{ n: number }>(db, `select count(*) n from orders o ${w}`, params)!.n
  const pageSize = Math.min(200, Math.max(1, q.pageSize ?? 50))
  const page = Math.max(1, q.page ?? 1)
  const rows = all<OrderDbRow>(db, `select o.* from orders o ${w} order by o.ordered_at desc limit ? offset ?`, [...params, pageSize, (page - 1) * pageSize]).map(toOrder)
  return { rows, total }
}

export function getOrder(db: Db, id: string): OrderDetail | null {
  const r = get<OrderDbRow>(db, 'select * from orders where id = ?', [id])
  if (!r) return null
  const items = all<{ id: string; product_id: string | null; seller_sku: string; external_id: string; title: string; quantity: number; unit_price_minor: number; currency: Currency }>(
    db, 'select * from order_items where order_id = ?', [id]
  ).map((i) => ({ id: i.id, productId: i.product_id, sellerSku: i.seller_sku, externalId: i.external_id, title: i.title, quantity: i.quantity, unitPriceMinor: i.unit_price_minor, currency: i.currency }))
  return { ...toOrder(r), items }
}

const COUNTED = "o.status not in ('cancelled','returned')"

export function dashboardSummary(db: Db, range: DateRange, storeIdsIn: string[]): DashboardSummary {
  const stores = listStores(db).filter((s) => s.enabled)
  const storeIds = (storeIdsIn.length ? storeIdsIn : stores.map((s) => s.id)).filter((id) => stores.some((s) => s.id === id))
  const chosen = stores.filter((s) => storeIds.includes(s.id))
  const currencies = new Set(chosen.map((s) => s.currency))
  const currency: DashboardSummary['currency'] = currencies.size === 1 ? [...currencies][0] : currencies.size === 0 ? 'EGP' : 'MIXED'
  const inList = storeIds.length ? storeIds.map(() => '?').join(',') : "''"
  const { start, end } = rangeToUtc(range)
  const prev = rangeToUtc(previousRange(range))

  const orders = all<{ store_id: string; ordered_at: string; status: OrderStatus; total_minor: number }>(
    db, `select o.store_id, o.ordered_at, o.status, o.total_minor from orders o where o.store_id in (${inList}) and o.ordered_at >= ? and o.ordered_at < ?`, [...storeIds, start, end]
  )
  const prevAgg = get<{ s: number | null; n: number }>(
    db, `select sum(case when ${COUNTED} then o.total_minor else 0 end) s, count(*) n from orders o where o.store_id in (${inList}) and o.ordered_at >= ? and o.ordered_at < ?`, [...storeIds, prev.start, prev.end]
  )!
  const activeByStore = new Map(all<{ store_id: string; n: number }>(db, `select store_id, count(*) n from listings where status = 'active' group by store_id`).map((r) => [r.store_id, r.n]))

  const days = eachDay(range)
  const daily = days.map((d) => Object.fromEntries([['date', d], ...storeIds.flatMap((id) => [[id, 0], [`${id}#n`, 0]])])) as DashboardSummary['daily']
  const dayIndex = new Map(days.map((d, i) => [d, i]))
  const per = new Map<string, StoreSummary>()
  for (const s of chosen) per.set(s.id, { storeId: s.id, orders: 0, salesMinor: 0, currency: s.currency, aovMinor: 0, activeProducts: activeByStore.get(s.id) ?? 0, status: { pending: 0, shipped: 0, delivered: 0, cancelled: 0, returned: 0 } })
  let counted = 0
  for (const o of orders) {
    const s = per.get(o.store_id)!
    s.orders++
    s.status[o.status]++
    if (o.status !== 'cancelled' && o.status !== 'returned') {
      s.salesMinor += o.total_minor
      counted++
      const i = dayIndex.get(isoDate(new Date(o.ordered_at)))
      if (i !== undefined) {
        ;(daily[i] as Record<string, number>)[o.store_id] += o.total_minor
        ;(daily[i] as Record<string, number>)[`${o.store_id}#n`] += 1
      }
    }
  }
  for (const s of per.values()) {
    const c = s.orders - s.status.cancelled - s.status.returned
    s.aovMinor = c > 0 ? Math.round(s.salesMinor / c) : 0
  }
  const salesMinor = [...per.values()].reduce((a, s) => a + s.salesMinor, 0)

  const units = get<{ u: number | null }>(
    db, `select sum(i.quantity) u from order_items i join orders o on o.id = i.order_id where o.store_id in (${inList}) and o.ordered_at >= ? and o.ordered_at < ? and ${COUNTED}`, [...storeIds, start, end]
  )!.u ?? 0
  const products = get<{ n: number }>(db, `select count(distinct product_id) n from listings where status = 'active' and store_id in (${inList})`, storeIds)!.n

  const settings = getSettings(db)
  const lowStock = all<{ product_id: string; sku: string; name_ar: string; name_en: string; store_id: string; quantity: number; threshold: number }>(
    db,
    `select l.product_id, p.sku, p.name_ar, p.name_en, l.store_id, l.quantity, coalesce(p.low_stock_threshold, ?) threshold
     from listings l join products p on p.id = l.product_id
     where l.status <> 'inactive' and l.store_id in (${inList}) and l.quantity <= coalesce(p.low_stock_threshold, ?)
     order by l.quantity, p.name_en limit 8`,
    [settings.defaultLowStock, ...storeIds, settings.defaultLowStock]
  ).map((r) => ({ productId: r.product_id, sku: r.sku, name: r.name_en || r.name_ar, storeId: r.store_id, quantity: r.quantity, threshold: r.threshold }))

  const topProducts = all<{ product_id: string | null; title: string; units: number; sales: number; currency: Currency }>(
    db,
    `select i.product_id, coalesce(nullif(p.name_en, ''), nullif(p.name_ar, ''), max(i.title)) title, sum(i.quantity) units, sum(i.quantity * i.unit_price_minor) sales, max(i.currency) currency
     from order_items i join orders o on o.id = i.order_id left join products p on p.id = i.product_id
     where o.store_id in (${inList}) and o.ordered_at >= ? and o.ordered_at < ? and ${COUNTED}
     group by coalesce(i.product_id, i.seller_sku || i.title) order by units desc limit 5`,
    [...storeIds, start, end]
  ).map((r) => ({ productId: r.product_id, title: r.title, units: r.units, salesMinor: r.sales, currency: r.currency }))

  return {
    range,
    currency,
    totals: { salesMinor, orders: orders.length, aovMinor: counted ? Math.round(salesMinor / counted) : 0, products, units },
    previous: { salesMinor: prevAgg.s ?? 0, orders: prevAgg.n },
    stores: [...per.values()],
    daily,
    lowStock,
    topProducts
  }
}
