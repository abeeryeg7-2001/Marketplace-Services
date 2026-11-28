import Papa from 'papaparse'
import type { Fulfilment, ImportField, ImportKind, ListingStatus, Marketplace, OrderStatus } from '@shared/types'
import { normalizeDigits } from '@shared/money'

export type Cell = string | number | boolean | Date | null
export interface Table {
  headers: string[]
  rows: Cell[][]
}

// ---------- reading ----------

/** Decode text from a report: UTF-8 (with or without BOM), UTF-16, else Windows-1256 (Arabic) / 1252. */
export function decodeText(buf: Uint8Array): string {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf.subarray(2))
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf.subarray(2))
  const start = buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf ? 3 : 0
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(start))
  } catch {
    for (const enc of ['windows-1256', 'windows-1252']) {
      try {
        return new TextDecoder(enc).decode(buf)
      } catch {
        /* try next */
      }
    }
    return new TextDecoder('utf-8').decode(buf)
  }
}

/** Parse CSV or tab-separated text. The header row is the first non-empty row. */
export function parseDelimited(text: string): Table {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = (firstLine.match(/\t/g) || []).length >= Math.max(1, (firstLine.match(/,/g) || []).length) ? '\t' : (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ','
  const res = Papa.parse<string[]>(text, { delimiter, skipEmptyLines: 'greedy', quoteChar: delimiter === '\t' ? '\u0000' : '"' })
  const data = res.data.filter((r) => r.some((c) => String(c).trim() !== ''))
  if (!data.length) return { headers: [], rows: [] }
  const headers = data[0].map((h) => String(h).trim())
  return { headers, rows: data.slice(1).map((r) => headers.map((_, i) => (r[i] ?? '').trim())) }
}

export function tableFromSheet(rows: Cell[][]): Table {
  const data = rows.filter((r) => r && r.some((c) => c !== null && String(c).trim() !== ''))
  if (!data.length) return { headers: [], rows: [] }
  const headers = data[0].map((h) => String(h ?? '').trim())
  return { headers, rows: data.slice(1).map((r) => headers.map((_, i) => (r[i] === undefined ? null : r[i]))) }
}

// ---------- fields and automatic mapping ----------

export const FIELDS: Record<ImportKind, ImportField[]> = {
  orders: [
    { key: 'orderId', required: true }, { key: 'date', required: true }, { key: 'status', required: false }, { key: 'sku', required: false },
    { key: 'externalId', required: false }, { key: 'title', required: false }, { key: 'quantity', required: false }, { key: 'itemPrice', required: false },
    { key: 'total', required: false }, { key: 'currency', required: false }, { key: 'fulfilment', required: false }
  ],
  inventory: [
    { key: 'sku', required: true }, { key: 'externalId', required: false }, { key: 'title', required: false }, { key: 'price', required: false },
    { key: 'quantity', required: true }, { key: 'listingStatus', required: false }, { key: 'fulfilment', required: false }
  ]
}

const squash = (s: string) => normalizeDigits(s).toLowerCase().replace(/[\s_\-.:/()]+/g, '')

// Header names seen in marketplace exports, in English and Arabic (squashed). First match wins, so order matters.
const SYNONYMS: Record<Marketplace, Record<string, string[]>> = {
  amazon: {
    orderId: ['amazonorderid', 'orderid', 'ordernumber', 'رقمالطلب'],
    date: ['purchasedate', 'orderdate', 'date', 'createdat', 'تاريخالطلب', 'التاريخ'],
    status: ['orderstatus', 'itemstatus', 'status', 'حالةالطلب', 'الحالة'],
    sku: ['sku', 'sellersku', 'merchantsku'],
    externalId: ['asin', 'asin1', 'productid'],
    title: ['productname', 'itemname', 'title', 'name', 'اسمالمنتج'],
    quantity: ['quantity', 'quantitypurchased', 'qty', 'afnfulfillablequantity', 'available', 'الكمية'],
    itemPrice: ['itemprice', 'price', 'unitprice', 'السعر'],
    total: ['ordertotal', 'total', 'grandtotal', 'الإجمالي'],
    currency: ['currency', 'العملة'],
    fulfilment: ['fulfillmentchannel', 'fulfilmentchannel', 'fulfillment', 'fulfilment'],
    price: ['price', 'yourprice', 'standardprice', 'السعر'],
    listingStatus: ['status', 'listingstatus', 'الحالة']
  },
  noon: {
    orderId: ['ordernr', 'ordernumber', 'orderid', 'ordercode', 'رقمالطلب'],
    date: ['orderedat', 'ordercreatedat', 'createdat', 'orderdate', 'date', 'تاريخالطلب', 'التاريخ'],
    status: ['itemstatus', 'orderstatus', 'status', 'حالةالطلب', 'الحالة'],
    sku: ['partnersku', 'sellersku', 'psku', 'sku'],
    externalId: ['noonsku', 'skunoon', 'zsku', 'sku', 'catalogsku'],
    title: ['productname', 'title', 'name', 'itemname', 'اسمالمنتج'],
    quantity: ['quantity', 'qty', 'stock', 'stockquantity', 'availablestock', 'الكمية'],
    itemPrice: ['offerprice', 'invoiceprice', 'itemprice', 'unitprice', 'price', 'السعر'],
    total: ['ordertotal', 'total', 'grandtotal', 'الإجمالي'],
    currency: ['currency', 'currencycode', 'العملة'],
    fulfilment: ['fulfillmentmodel', 'fulfilmentmodel', 'fulfillmenttype', 'fulfillment', 'fulfilment', 'shippingmodel'],
    price: ['price', 'offerprice', 'saleprice', 'السعر'],
    listingStatus: ['status', 'isactive', 'listingstatus', 'الحالة']
  }
}

/** Guess which column holds each field. A column is used at most once. */
export function autoMap(headers: string[], kind: ImportKind, marketplace: Marketplace): Record<string, string> {
  const squashed = headers.map(squash)
  const used = new Set<number>()
  const out: Record<string, string> = {}
  for (const f of FIELDS[kind]) {
    for (const syn of SYNONYMS[marketplace][f.key] ?? []) {
      const i = squashed.findIndex((h, idx) => h === syn && !used.has(idx))
      if (i >= 0) {
        out[f.key] = headers[i]
        used.add(i)
        break
      }
    }
  }
  return out
}

export function detectReport(headers: string[]): string | null {
  const h = new Set(headers.map(squash))
  if (h.has('amazonorderid') && h.has('purchasedate')) return 'Amazon orders report'
  if (h.has('sellersku') && h.has('asin1')) return 'Amazon active listings report'
  if (h.has('sku') && h.has('afnfulfillablequantity')) return 'Amazon FBA inventory report'
  if (h.has('ordernr') || (h.has('partnersku') && h.has('itemstatus'))) return 'Noon orders export'
  if (h.has('partnersku') && (h.has('stock') || h.has('quantity'))) return 'Noon stock export'
  return null
}

// ---------- value parsing ----------

export function cellText(c: Cell): string {
  if (c === null || c === undefined) return ''
  if (c instanceof Date) return c.toISOString()
  return String(c).trim()
}

/**
 * Report dates: ISO with or without zone, "2026-11-20 14:23", "20/11/2026 14:23" (day first, as in Egypt and the Gulf),
 * Excel serial numbers, and Date cells. Times without a zone are treated as the computer's local time.
 */
export function parseReportDate(c: Cell): Date | null {
  if (c instanceof Date) return Number.isNaN(c.getTime()) ? null : c
  if (typeof c === 'number') {
    if (c > 20000 && c < 80000) return new Date(Math.round((c - 25569) * 86400000)) // Excel serial (UTC midnight-based)
    return null
  }
  const s = normalizeDigits(cellText(c))
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s)
    return Number.isNaN(d.getTime()) ? null : d
  }
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*(?:(Z|UTC|GMT|[+-]\d{2}:?\d{2}))?/i)
  if (m) {
    const [, y, mo, d, hh = '0', mm = '0', ss = '0', zone] = m
    if (zone) return new Date(`${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}T${hh.padStart(2, '0')}:${mm}:${ss.padStart(2, '0')}${/^(z|utc|gmt)$/i.test(zone) ? 'Z' : zone.replace(/^([+-]\d{2})(\d{2})$/, '$1:$2')}`)
    return new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm), Number(ss))
  }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (m) {
    let [, a, b] = m
    const [, , , y, hh = '0', mm = '0', ss = '0'] = m
    // day first unless that is impossible
    if (Number(b) > 12 && Number(a) <= 12) [a, b] = [b, a]
    const d = new Date(Number(y), Number(b) - 1, Number(a), Number(hh), Number(mm), Number(ss))
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

export function parseOrderStatus(c: Cell): OrderStatus {
  const s = cellText(c).toLowerCase()
  if (!s) return 'pending'
  if (/cancel|ملغ|إلغاء|الغاء/.test(s)) return 'cancelled'
  if (/return|refund|undeliver|rto|مرتجع|استرجاع/.test(s)) return 'returned'
  if (/(^|[^n])deliver|تم التسليم|تسليم/.test(s)) return 'delivered'
  if (/unship/.test(s)) return 'pending'
  if (/ship|dispatch|transit|تم الشحن|شحن/.test(s)) return 'shipped'
  return 'pending'
}

export function parseFulfilment(c: Cell, marketplace: Marketplace): Fulfilment | null {
  const s = cellText(c).toLowerCase()
  if (!s) return null
  if (/^(amazon|afn|fba)(\b|_)|fulfilled by amazon|by noon|^fbn|^noon|marketplace/.test(s)) return 'marketplace'
  if (/merchant|mfn|fbm|fbp|partner|seller|direct ?ship|self/.test(s)) return 'merchant'
  return marketplace === 'amazon' && s === 'default' ? 'merchant' : null
}

export function parseListingStatus(c: Cell): ListingStatus | null {
  const s = cellText(c).toLowerCase()
  if (!s) return null
  if (/^(active|live|true|1|yes|نشط|مفعل)$/.test(s) || /^active/.test(s)) return 'active'
  if (/inactive|false|^0$|^no$|closed|disabled|غير نشط|متوقف/.test(s)) return 'inactive'
  if (/incomplete|suppress|error|issue|blocked|rejected|مشكل|خطأ/.test(s)) return 'issue'
  return null
}
