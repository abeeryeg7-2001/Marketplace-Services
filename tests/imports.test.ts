import { describe, expect, it } from 'vitest'
import { openDb } from '../src/main/db'
import { addStore } from '../src/main/repo/core'
import { autoMap, detectReport, parseDelimited, parseOrderStatus, parseReportDate, decodeText } from '../src/main/imports/parse'
import { applyImport, missingRequired } from '../src/main/imports/apply'
import { listOrders, getOrder } from '../src/main/repo/orders'
import { listProducts } from '../src/main/repo/products'

const AMAZON_ORDERS = [
  'amazon-order-id\tmerchant-order-id\tpurchase-date\tlast-updated-date\torder-status\tfulfillment-channel\tproduct-name\tsku\tasin\titem-status\tquantity\tcurrency\titem-price',
  'DEMO-0000001-0000001\t\t2026-11-20T10:15:00+00:00\t2026-11-21T10:15:00+00:00\tShipped\tAmazon\tDemo Bottle\tDEMO-001\tDEMO000001\tShipped\t2\tEGP\t898.00',
  'DEMO-0000001-0000001\t\t2026-11-20T10:15:00+00:00\t2026-11-21T10:15:00+00:00\tShipped\tAmazon\tDemo Cable\tDEMO-009\tDEMO000009\tShipped\t1\tEGP\t129.00',
  'DEMO-0000002-0000002\t\t2026-11-21T08:00:00+00:00\t2026-11-21T08:00:00+00:00\tPending\tMerchant\tDemo Bottle\tDEMO-001\tDEMO000001\tUnshipped\t1\tEGP\t449.00',
  'DEMO-0000003-0000003\t\t2026-11-22T08:00:00+00:00\t2026-11-22T08:00:00+00:00\tCancelled\tMerchant\tDemo Bottle\tDEMO-001\tDEMO000001\tCancelled\t1\tEGP\t0.00',
  '\t\t2026-11-22\t\tShipped\tAmazon\tNo id\tX\tY\tShipped\t1\tEGP\t1'
].join('\n')

const NOON_ORDERS = '﻿order_nr,partner_sku,sku,item_status,offer_price,currency_code,ordered_at,fulfillment_model\nNEG-DEMO-1,DEMO-001,N70012345V,delivered,"1,299.00",EGP,20/11/2026 14:05,FBN\nNEG-DEMO-2,DEMO-002,N70012346V,returned,99,SAR,21/11/2026 09:00,FBP\n'

const AMAZON_LISTINGS = 'item-name\tseller-sku\tprice\tquantity\tasin1\tfulfillment-channel\tstatus\nDemo Bottle\tDEMO-001\t449.00\t12\tDEMO000001\tDEFAULT\tActive\nمنتج جديد\tDEMO-777\t99.5\t0\tDEMO000777\tAMAZON_EU\tInactive\nBad row\t\t1\t1\tX\t\t\n'

describe('parsing', () => {
  it('reads tab-separated Amazon reports and maps the columns itself', () => {
    const t = parseDelimited(AMAZON_ORDERS)
    expect(t.headers).toHaveLength(13)
    expect(detectReport(t.headers)).toBe('Amazon orders report')
    const m = autoMap(t.headers, 'orders', 'amazon')
    expect(m).toMatchObject({ orderId: 'amazon-order-id', date: 'purchase-date', status: 'order-status', sku: 'sku', externalId: 'asin', quantity: 'quantity', itemPrice: 'item-price', currency: 'currency', fulfilment: 'fulfillment-channel' })
    expect(missingRequired('orders', m, t.headers)).toEqual([])
  })
  it('reads Noon CSV with a BOM and tells partner SKU from Noon SKU', () => {
    const t = parseDelimited(decodeText(new TextEncoder().encode(NOON_ORDERS)))
    expect(t.headers[0]).toBe('order_nr')
    const m = autoMap(t.headers, 'orders', 'noon')
    expect(m).toMatchObject({ orderId: 'order_nr', sku: 'partner_sku', externalId: 'sku', status: 'item_status', itemPrice: 'offer_price', date: 'ordered_at' })
  })
  it('understands dates and statuses in both languages', () => {
    expect(parseReportDate('2026-11-20T10:15:00+00:00')?.toISOString()).toBe('2026-11-20T10:15:00.000Z')
    const d = parseReportDate('20/11/2026 14:05')!
    expect([d.getDate(), d.getMonth() + 1, d.getHours()]).toEqual([20, 11, 14])
    const us = parseReportDate('11/20/2026')!
    expect([us.getDate(), us.getMonth() + 1]).toEqual([20, 11])
    expect(parseReportDate('٢٠٢٦-١١-٢٠')!.getDate()).toBe(20)
    expect(parseReportDate('not a date')).toBeNull()
    expect(['Shipped', 'Unshipped', 'Canceled', 'delivered', 'Undelivered', 'ملغي', 'تم الشحن', 'Ready to ship'].map(parseOrderStatus)).toEqual(['shipped', 'pending', 'cancelled', 'delivered', 'returned', 'cancelled', 'shipped', 'shipped'])
  })
})

describe('applying', () => {
  it('imports Amazon orders grouped by order number, and re-importing does not duplicate', () => {
    const db = openDb(':memory:')
    const s = addStore(db, 'amazon', 'EG')
    const t = parseDelimited(AMAZON_ORDERS)
    const m = autoMap(t.headers, 'orders', 'amazon')
    const r1 = applyImport(db, s, 'orders', t, m, 'orders.txt')
    expect(r1).toMatchObject({ rowsTotal: 5, imported: 4, updated: 0, skipped: 1 })
    expect(r1.errors[0]).toEqual({ row: 6, message: 'no order number' })
    const { rows } = listOrders(db, {})
    expect(rows).toHaveLength(3)
    const first = rows.find((o) => o.externalOrderId === 'DEMO-0000001-0000001')!
    expect(first).toMatchObject({ status: 'shipped', fulfilment: 'marketplace', totalMinor: 102700, itemCount: 3 })
    const detail = getOrder(db, first.id)!
    expect(detail.items.find((i) => i.sellerSku === 'DEMO-001')).toMatchObject({ quantity: 2, unitPriceMinor: 44900 }) // line price / qty
    expect(rows.find((o) => o.externalOrderId === 'DEMO-0000003-0000003')!.status).toBe('cancelled')
    const r2 = applyImport(db, s, 'orders', t, m, 'orders.txt')
    expect(r2).toMatchObject({ imported: 0, updated: 4 })
    expect(listOrders(db, {}).rows).toHaveLength(3)
  })
  it('skips Noon rows in another currency and keeps unit prices', () => {
    const db = openDb(':memory:')
    const s = addStore(db, 'noon', 'EG')
    const t = parseDelimited(decodeText(new TextEncoder().encode(NOON_ORDERS)))
    const r = applyImport(db, s, 'orders', t, autoMap(t.headers, 'orders', 'noon'), 'noon.csv')
    expect(r).toMatchObject({ imported: 1, skipped: 1 })
    expect(r.errors[0].message).toContain('EGP')
    expect(listOrders(db, {}).rows[0]).toMatchObject({ status: 'delivered', fulfilment: 'marketplace', totalMinor: 129900 })
  })
  it('creates products from an inventory report and updates stock on the next import', () => {
    const db = openDb(':memory:')
    const s = addStore(db, 'amazon', 'EG')
    const t = parseDelimited(AMAZON_LISTINGS)
    expect(detectReport(t.headers)).toBe('Amazon active listings report')
    const m = autoMap(t.headers, 'inventory', 'amazon')
    expect(m).toMatchObject({ sku: 'seller-sku', externalId: 'asin1', quantity: 'quantity', price: 'price', title: 'item-name', listingStatus: 'status', fulfilment: 'fulfillment-channel' })
    const r = applyImport(db, s, 'inventory', t, m, 'listings.txt')
    expect(r).toMatchObject({ imported: 2, productsCreated: 2, skipped: 1 })
    const prods = listProducts(db, {}).rows
    expect(prods.find((p) => p.sku === 'DEMO-777')).toMatchObject({ nameAr: 'منتج جديد', nameEn: '' })
    expect(prods.find((p) => p.sku === 'DEMO-777')!.listings[0]).toMatchObject({ status: 'inactive', fulfilment: 'marketplace', priceMinor: 9950, quantity: 0 })
    const t2 = parseDelimited(AMAZON_LISTINGS.replace('\t449.00\t12\t', '\t459.00\t3\t'))
    expect(applyImport(db, s, 'inventory', t2, m, 'listings.txt')).toMatchObject({ imported: 0, updated: 2, productsCreated: 0 })
    expect(listProducts(db, { q: 'DEMO-001' }).rows[0].listings[0]).toMatchObject({ quantity: 3, priceMinor: 45900 })
  })
})
