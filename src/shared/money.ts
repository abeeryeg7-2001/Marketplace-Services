import type { Currency, Lang } from './types'

const LOCALE: Record<Lang, string> = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' }

/** Integer minor units -> "1,234.50 EGP" / "1,234.50 ج.م." with Latin digits in both languages. */
export function formatMoney(minor: number | null | undefined, currency: Currency | string, lang: Lang, opts: { decimals?: boolean } = {}): string {
  if (minor === null || minor === undefined || Number.isNaN(minor)) return '—'
  const decimals = opts.decimals ?? minor % 100 !== 0
  try {
    return new Intl.NumberFormat(LOCALE[lang], {
      style: 'currency',
      currency,
      currencyDisplay: lang === 'ar' ? 'symbol' : 'code',
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0
    }).format(minor / 100)
  } catch {
    return `${(minor / 100).toFixed(decimals ? 2 : 0)} ${currency}`
  }
}

export function formatNumber(n: number | null | undefined, lang: Lang, maxFraction = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: maxFraction }).format(n)
}

/** Short figures for chart axes (18.5K / 18.5 ألف); `short` keeps two significant digits for labels on columns (19K). */
export function formatCompact(n: number | null | undefined, lang: Lang, opts: { short?: boolean } = {}): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat(LOCALE[lang], opts.short ? { notation: 'compact', maximumSignificantDigits: 2 } : { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function formatPercent(fraction: number | null | undefined, lang: Lang, digits = 1): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return '—'
  return new Intl.NumberFormat(LOCALE[lang], { style: 'percent', maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(fraction)
}

/** "1,234.5" -> 123450. Accepts Arabic-Indic digits and Arabic separators. Returns null when not a number. */
export function parseMoneyInput(text: string): number | null {
  const n = parseLocaleNumber(text)
  if (n === null) return null
  return Math.round(n * 100)
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

export function normalizeDigits(s: string): string {
  let out = ''
  for (const ch of s) {
    const a = ARABIC_DIGITS.indexOf(ch)
    const p = PERSIAN_DIGITS.indexOf(ch)
    out += a >= 0 ? String(a) : p >= 0 ? String(p) : ch
  }
  return out
}

/**
 * Parses numbers as written on marketplace pages and in reports:
 * "1,234.50", "1.234,50", "١٬٢٣٤٫٥٠", "EGP 1,299", "1 299,00". Returns null when there is no number.
 */
export function parseLocaleNumber(input: string): number | null {
  if (!input) return null
  let s = normalizeDigits(String(input))
    .replace(/[٬’'  \s]/g, (m) => (m === '٬' ? ',' : m.trim() === '' ? ' ' : ''))
    .replace(/٫/g, '.')
  const match = s.match(/-?\d[\d.,\s]*/)
  if (!match) return null
  s = match[0].trim().replace(/\s(?=\d{3}\b)/g, '').replace(/\s/g, '')
  const lastDot = s.lastIndexOf('.')
  const lastComma = s.lastIndexOf(',')
  if (lastDot >= 0 && lastComma >= 0) {
    // the later separator is the decimal one
    if (lastDot > lastComma) s = s.replace(/,/g, '')
    else s = s.replace(/\./g, '').replace(',', '.')
  } else if (lastComma >= 0) {
    const decimals = s.length - lastComma - 1
    const commas = (s.match(/,/g) || []).length
    s = commas === 1 && decimals > 0 && decimals <= 2 ? s.replace(',', '.') : s.replace(/,/g, '')
  } else if (lastDot >= 0) {
    const dots = (s.match(/\./g) || []).length
    const decimals = s.length - lastDot - 1
    if (dots > 1 || (decimals === 3 && s.length > 4)) s = s.replace(/\./g, '')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Currency from a symbol or code found on a page or in a report. */
export function detectCurrency(text: string): Currency | null {
  const t = text.toUpperCase()
  if (/EGP|ج\.?\s?م|جنيه|E£|LE\b/.test(t) || /ج\.م/.test(text)) return 'EGP'
  if (/SAR|ر\.?\s?س|ريال|SR\b/.test(t) || /ر\.س/.test(text)) return 'SAR'
  if (/AED|د\.?\s?إ|درهم|DHS?\b/.test(t) || /د\.إ/.test(text)) return 'AED'
  return null
}
