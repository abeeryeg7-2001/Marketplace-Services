import { describe, expect, it, beforeEach } from 'vitest'
import { openDb, type Db } from '../src/main/db'
import { addStore, getSettings, listStores, setSettings, listFees, saveFee, removeFee } from '../src/main/repo/core'
import { saveProduct, listProducts, productStats, getProduct, removeProduct } from '../src/main/repo/products'
import { dashboardSummary, listOrders } from '../src/main/repo/orders'
import { evaluateAlerts, listAlerts } from '../src/main/repo/alerts'
import { loadDemoData, resetData } from '../src/main/seed'
import { ValidationError } from '../src/main/repo/errors'
import { presetRange } from '../src/shared/dates'
import type { ProductInput } from '../src/shared/types'

let db: Db
beforeEach(() => {
  db = openDb(':memory:')
})

const base = (storeId: string, over: Partial<ProductInput> = {}): ProductInput => ({
  sku: 'SKU-1', nameAr: 'منتج', nameEn: 'Product', brand: '', category: '', costMinor: 10000, costCurrency: 'EGP', lowStockThreshold: null, notes: '',
  listings: [{ storeId, externalId: 'B0TEST0001', sellerSku: '', url: 'https://www.amazon.eg/Some-Product/dp/B0TEST0001/ref=sr_1_1?keywords=x', priceMinor: 29900, currency: 'EGP', quantity: 3, fulfilment: 'marketplace', status: 'active', issueNote: '', watchOwn: true }],
  ...over
})

describe('settings and stores', () => {
  it('has defaults and saves a patch', () => {
    expect(getSettings(db).lang).toBe('ar')
    const s = setSettings(db, { lang: 'en', defaultLowStock: 7, priceCheckHours: 5 as never })
    expect(s.lang).toBe('en')
    expect(s.defaultLowStock).toBe(7)
    expect(s.priceCheckHours).toBe(0)
  })
  it('adds a store once, with a default fee profile and the right VAT', () => {
    const a = addStore(db, 'amazon', 'EG')
    const b = addStore(db, 'amazon', 'EG')
    expect(a.id).toBe(b.id)
    expect(listStores(db)).toHaveLength(1)
    const fees = listFees(db)
    expect(fees).toHaveLength(1)
    expect(fees[0].vatOnFeesBp).toBe(1400)
    expect(fees[0].isDefault).toBe(true)
    const second = saveFee(db, { ...fees[0], id: '', name: 'Electronics', referralBp: 800, isDefault: true })
    expect(listFees(db).filter((f) => f.isDefault).map((f) => f.id)).toEqual([second.id])
    removeFee(db, second.id)
    expect(listFees(db).filter((f) => f.isDefault)).toHaveLength(1)
    expect(() => removeFee(db, listFees(db)[0].id)).toThrow()
  })
})

describe('products', () => {
  it('saves, normalises the page link and creates the own price watch', () => {
    const s = addStore(db, 'amazon', 'EG')
    const p = saveProduct(db, base(s.id))
    expect(p.listings[0].url).toBe('https://www.amazon.eg/dp/B0TEST0001')
    expect(p.watches).toHaveLength(1)
    expect(p.watches[0].kind).toBe('own')
    const again = saveProduct(db, { ...base(s.id), id: p.id, listings: [{ ...base(s.id).listings[0], watchOwn: false }] })
    expect(again.watches).toHaveLength(0)
  })
  it('rejects a duplicate SKU, a missing name and a link from the wrong marketplace', () => {
    const s = addStore(db, 'amazon', 'EG')
    saveProduct(db, base(s.id))
    try {
      saveProduct(db, base(s.id, { nameAr: '', nameEn: '', listings: [{ ...base(s.id).listings[0], externalId: 'B0OTHER001', url: 'https://www.noon.com/egypt-en/x/N123456789/p/' }] }))
      throw new Error('should fail')
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError)
      const codes = (e as ValidationError).fields.map((f) => f.code).sort()
      expect(codes).toEqual(['editor.errors.name', 'editor.errors.skuTaken', 'editor.errors.urlHost'])
    }
  })
  it('flags low and out of stock and filters by them', () => {
    const s = addStore(db, 'amazon', 'EG')
    saveProduct(db, base(s.id))
    saveProduct(db, base(s.id, { sku: 'SKU-2', nameEn: 'Empty', listings: [{ ...base(s.id).listings[0], externalId: 'B0TEST0002', url: '', quantity: 0 }] }))
    expect(productStats(db)).toMatchObject({ total: 2, outOfStock: 1, lowStock: 1 })
    expect(listProducts(db, { stock: 'out' }).rows.map((r) => r.sku)).toEqual(['SKU-2'])
    expect(listProducts(db, { q: 'b0test0001' }).rows.map((r) => r.sku)).toEqual(['SKU-1'])
    const created = evaluateAlerts(db)
    expect(created.map((a) => a.kind).sort()).toEqual(['low_stock', 'out_of_stock'])
    expect(evaluateAlerts(db)).toHaveLength(0) // deduplicated
    const p2 = listProducts(db, { stock: 'out' }).rows[0]
    saveProduct(db, { ...base(s.id), id: p2.id, sku: 'SKU-2', listings: [{ ...base(s.id).listings[0], externalId: 'B0TEST0002', url: '', quantity: 50 }] })
    evaluateAlerts(db)
    expect(listAlerts(db).map((a) => a.kind)).toEqual(['low_stock'])
    removeProduct(db, p2.id)
    expect(getProduct(db, p2.id)).toBeNull()
  })
})

describe('demo data and dashboard', () => {
  it('loads demo data and summarises it', () => {
    addStore(db, 'amazon', 'EG')
    addStore(db, 'noon', 'EG')
    loadDemoData(db)
    const sum = dashboardSummary(db, presetRange('30d'), [])
    expect(sum.currency).toBe('EGP')
    expect(sum.totals.orders).toBeGreaterThan(50)
    expect(sum.totals.salesMinor).toBeGreaterThan(0)
    expect(sum.stores).toHaveLength(2)
    expect(sum.daily).toHaveLength(30)
    const dailyTotal = sum.daily.reduce((a, d) => a + sum.stores.reduce((b, s) => b + (d[s.storeId] as number), 0), 0)
    expect(dailyTotal).toBe(sum.totals.salesMinor)
    expect(listOrders(db, { pageSize: 10 }).rows).toHaveLength(10)
    resetData(db)
    expect(dashboardSummary(db, presetRange('30d'), []).totals.orders).toBe(0)
  })
  it('marks mixed currencies', () => {
    addStore(db, 'amazon', 'EG')
    addStore(db, 'noon', 'SA')
    expect(dashboardSummary(db, presetRange('7d'), []).currency).toBe('MIXED')
  })
})
