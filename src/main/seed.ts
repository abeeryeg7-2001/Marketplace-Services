import type { Currency, Fulfilment, ListingStatus, OrderStatus, Store } from '@shared/types'
import { get, nowIso, run, tx, uuid, type Db } from './db'
import { listStores } from './repo/core'

/** Small deterministic PRNG so demo data is the same every time. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Made-up catalogue. No real brands, no real listings.
const CATALOGUE: Array<[string, string, string, number]> = [
  ['سماعات أذن لاسلكية مع علبة شحن', 'Wireless earbuds with charging case', 'Electronics', 899],
  ['زجاجة مياه ستانلس ستيل 750 مل', 'Stainless steel water bottle 750 ml', 'Home & Kitchen', 349],
  ['طقم مناشف قطن 4 قطع', 'Cotton towel set, 4 pieces', 'Home & Kitchen', 599],
  ['جراب هاتف شفاف مقاوم للصدمات', 'Clear shockproof phone case', 'Electronics', 149],
  ['مصباح مكتب LED بثلاث درجات إضاءة', 'LED desk lamp with three brightness levels', 'Home & Kitchen', 749],
  ['طقم سكاكين مطبخ 6 قطع', 'Kitchen knife set, 6 pieces', 'Home & Kitchen', 1199],
  ['حقيبة ظهر للابتوب مقاومة للماء', 'Water-resistant laptop backpack', 'Bags', 1099],
  ['شاحن سريع 20 واط USB-C', '20 W fast charger, USB-C', 'Electronics', 399],
  ['كابل شحن مضفر 2 متر', 'Braided charging cable, 2 m', 'Electronics', 129],
  ['مرطب يدين بزبدة الشيا', 'Shea butter hand cream', 'Beauty', 179],
  ['فرشاة شعر خشبية', 'Wooden hair brush', 'Beauty', 159],
  ['سجادة يوغا مانعة للانزلاق', 'Non-slip yoga mat', 'Sports', 649],
  ['زجاجة رياضية بمؤشر كمية الماء', 'Sports bottle with water level marks', 'Sports', 249],
  ['منظم أدراج قابل للتعديل', 'Adjustable drawer organiser', 'Home & Kitchen', 299],
  ['ميزان مطبخ رقمي', 'Digital kitchen scale', 'Home & Kitchen', 449],
  ['حامل هاتف للسيارة مغناطيسي', 'Magnetic car phone holder', 'Automotive', 229],
  ['ساعة حائط صامتة 30 سم', 'Silent wall clock, 30 cm', 'Home & Kitchen', 389],
  ['ألوان مائية للأطفال 24 لون', 'Kids watercolour set, 24 colours', 'Toys', 199],
  ['مكعبات بناء تعليمية 120 قطعة', 'Educational building blocks, 120 pieces', 'Toys', 549],
  ['وسادة طبية من الفوم', 'Memory foam pillow', 'Home & Kitchen', 799],
  ['مروحة مكتب USB صغيرة', 'Small USB desk fan', 'Electronics', 279],
  ['محفظة جلد رجالي', 'Men’s leather wallet', 'Fashion', 459],
  ['نظارة شمسية مستقطبة', 'Polarised sunglasses', 'Fashion', 529],
  ['ترمس قهوة 500 مل', 'Coffee thermos, 500 ml', 'Home & Kitchen', 429]
]

const RATE: Record<Currency, number> = { EGP: 1, SAR: 0.077, AED: 0.075 } // rough demo conversion so prices look plausible

export function loadDemoData(db: Db, stores: Store[] = listStores(db).filter((s) => s.enabled)): void {
  if (get(db, "select 1 from products where sku = 'DEMO-001'")) return // already loaded
  const r = rng(20261128)
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const t = nowIso()
  tx(db, () => {
    const listingsByStore = new Map<string, Array<{ productId: string; listingId: string; price: number; title: string; sku: string; ext: string; currency: Currency }>>()
    CATALOGUE.forEach(([ar, en, cat, egp], i) => {
      const pid = uuid()
      const sku = `DEMO-${String(i + 1).padStart(3, '0')}`
      const cost = Math.round(egp * (0.38 + r() * 0.2)) * 100
      run(db, 'insert or ignore into products (id, sku, name_ar, name_en, brand, category, cost_minor, cost_currency, low_stock_threshold, notes, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        pid, sku, ar, en, 'Demo', cat, cost, 'EGP', i % 5 === 0 ? 10 : null, '', t, t
      ])
      for (const s of stores) {
        if (r() < (s.marketplace === 'amazon' ? 0.12 : 0.3)) continue // not every product is on every store
        const price = Math.max(500, Math.round((egp * RATE[s.currency] * (0.95 + r() * 0.15)) / 1) * 100 - 1)
        const roll = r()
        const qty = roll < 0.08 ? 0 : roll < 0.2 ? 1 + Math.floor(r() * 4) : 6 + Math.floor(r() * 80)
        const status: ListingStatus = r() < 0.07 ? 'issue' : r() < 0.05 ? 'inactive' : 'active'
        const fulfilment: Fulfilment = r() < 0.55 ? 'marketplace' : 'merchant'
        const ext = s.marketplace === 'amazon' ? `DEMO${String(i + 1).padStart(6, '0')}` : `DEMON${String(i + 1).padStart(6, '0')}`
        const lid = uuid()
        run(db, 'insert into listings (id, product_id, store_id, external_id, seller_sku, url, price_minor, currency, quantity, fulfilment, status, issue_note, created_at, updated_at) values (?, ?, ?, ?, ?, null, ?, ?, ?, ?, ?, ?, ?, ?)', [
          lid, pid, s.id, ext, sku, price, s.currency, qty, fulfilment, status, status === 'issue' ? 'Demo: main image needs a white background' : '', t, t
        ])
        const arr = listingsByStore.get(s.id) ?? []
        arr.push({ productId: pid, listingId: lid, price, title: en, sku, ext, currency: s.currency })
        listingsByStore.set(s.id, arr)
      }
    })

    // 60 days of orders
    const now = new Date()
    for (const s of stores) {
      const ls = listingsByStore.get(s.id) ?? []
      if (!ls.length) continue
      const perDay = s.marketplace === 'amazon' ? 6 : 3
      for (let d = 59; d >= 0; d--) {
        const n = Math.max(0, Math.round(perDay * (0.5 + r()) * (d < 14 ? 1.15 : 1)))
        for (let k = 0; k < n; k++) {
          const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, 8 + Math.floor(r() * 14), Math.floor(r() * 60))
          if (at > now) continue
          const roll = r()
          const status: OrderStatus = d <= 2 && roll < 0.6 ? 'pending' : roll < 0.05 ? 'cancelled' : roll < 0.08 ? 'returned' : d > 7 && roll < 0.55 ? 'delivered' : 'shipped'
          const oid = uuid()
          const extId = s.marketplace === 'amazon'
            ? `DEMO-${String(Math.floor(r() * 1e7)).padStart(7, '0')}-${String(Math.floor(r() * 1e7)).padStart(7, '0')}`
            : `DEMO-N${String(Math.floor(r() * 1e9)).padStart(9, '0')}`
          const items = 1 + (r() < 0.2 ? 1 : 0)
          let total = 0
          const lines: Array<[typeof ls[number], number]> = []
          for (let j = 0; j < items; j++) {
            const l = pick(ls)
            const q = r() < 0.85 ? 1 : 2
            total += l.price * q
            lines.push([l, q])
          }
          run(db, 'insert or ignore into orders (id, store_id, external_order_id, ordered_at, status, fulfilment, total_minor, currency, item_count, import_id, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, null, ?, ?)', [
            oid, s.id, extId, at.toISOString(), status, r() < 0.55 ? 'marketplace' : 'merchant', total, s.currency, lines.reduce((a, [, q]) => a + q, 0), t, t
          ])
          for (const [l, q] of lines) {
            run(db, 'insert into order_items (id, order_id, product_id, seller_sku, external_id, title, quantity, unit_price_minor, currency) values (?, ?, ?, ?, ?, ?, ?, ?, ?)', [uuid(), oid, l.productId, l.sku, l.ext, l.title, q, l.price, l.currency])
          }
        }
      }
    }

    // A few demo competitor watches with history. Their links are fake and they are turned off, so nothing is fetched.
    for (const s of stores.filter((x) => x.marketplace === 'amazon').slice(0, 1)) {
      const ls = (listingsByStore.get(s.id) ?? []).slice(0, 3)
      ls.forEach((l, idx) => {
        const wid = uuid()
        const url = `https://www.${s.country === 'EG' ? 'amazon.eg' : s.country === 'SA' ? 'amazon.sa' : 'amazon.ae'}/dp/DEMOC${String(idx + 1).padStart(5, '0')}`
        let p = Math.round(l.price * (0.94 + r() * 0.12))
        for (let d = 20; d >= 0; d--) {
          p = Math.max(100, p + Math.round((r() - 0.5) * l.price * 0.03))
          const at = new Date(Date.now() - d * 86400000).toISOString()
          if (d === 20) {
            run(db, "insert or ignore into watches (id, product_id, store_id, listing_id, kind, label, url, enabled, last_error, fail_count, created_at, updated_at) values (?, ?, ?, null, 'competitor', ?, ?, 0, '', 0, ?, ?)", [wid, l.productId, s.id, `Demo seller ${idx + 1}`, url, at, at])
          }
          run(db, "insert into price_points (id, watch_id, checked_at, status, price_minor, currency, in_stock) values (?, ?, ?, 'ok', ?, ?, 1)", [uuid(), wid, at, p, l.currency])
        }
        run(db, "update watches set last_price_minor = ?, last_currency = ?, last_status = 'ok', last_checked_at = ? where id = ?", [p, l.currency, new Date().toISOString(), wid])
      })
    }
  })
}

export function resetData(db: Db): void {
  tx(db, () => {
    for (const table of ['alerts', 'listing_drafts', 'price_points', 'watches', 'order_items', 'orders', 'imports', 'listings', 'products']) run(db, `delete from ${table}`)
  })
}
