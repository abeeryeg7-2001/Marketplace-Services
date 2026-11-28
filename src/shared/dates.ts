import type { DateRange, Lang } from './types'

export type RangePreset = 'today' | '7d' | '30d' | '90d' | 'thisMonth' | 'lastMonth' | 'custom'

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function presetRange(preset: RangePreset, now = new Date()): DateRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const back = (days: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)
  switch (preset) {
    case 'today':
      return { from: isoDate(today), to: isoDate(today) }
    case '7d':
      return { from: isoDate(back(6)), to: isoDate(today) }
    case '90d':
      return { from: isoDate(back(89)), to: isoDate(today) }
    case 'thisMonth':
      return { from: isoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to: isoDate(today) }
    case 'lastMonth': {
      const first = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const last = new Date(today.getFullYear(), today.getMonth(), 0)
      return { from: isoDate(first), to: isoDate(last) }
    }
    case '30d':
    case 'custom':
    default:
      return { from: isoDate(back(29)), to: isoDate(today) }
  }
}

/** Local-date range -> UTC ISO bounds [start, end) for querying stored UTC timestamps. */
export function rangeToUtc(range: DateRange): { start: string; end: string } {
  const [fy, fm, fd] = range.from.split('-').map(Number)
  const [ty, tm, td] = range.to.split('-').map(Number)
  const start = new Date(fy, fm - 1, fd)
  const end = new Date(ty, tm - 1, td + 1)
  return { start: start.toISOString(), end: end.toISOString() }
}

/** The same-length period just before `range`. */
export function previousRange(range: DateRange): DateRange {
  const [fy, fm, fd] = range.from.split('-').map(Number)
  const [ty, tm, td] = range.to.split('-').map(Number)
  const from = new Date(fy, fm - 1, fd)
  const to = new Date(ty, tm - 1, td)
  const days = Math.round((to.getTime() - from.getTime()) / 86400000) + 1
  const pTo = new Date(fy, fm - 1, fd - 1)
  const pFrom = new Date(fy, fm - 1, fd - days)
  return { from: isoDate(pFrom), to: isoDate(pTo) }
}

export function eachDay(range: DateRange): string[] {
  const [fy, fm, fd] = range.from.split('-').map(Number)
  const out: string[] = []
  const end = range.to
  for (let i = 0; i < 800; i++) {
    const d = isoDate(new Date(fy, fm - 1, fd + i))
    if (d > end) break
    out.push(d)
  }
  return out
}

const LOCALE: Record<Lang, string> = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' }

export function formatDate(iso: string | null | undefined, lang: Lang, withTime = false): string {
  if (!iso) return '—'
  const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(LOCALE[lang], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(d)
}

export function formatShortDay(iso: string, lang: Lang): string {
  const d = new Date(iso + 'T00:00:00')
  return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short' }).format(d)
}

/** "30 Oct – 3 Nov", "5–10 Nov"; one day prints as a single date. */
export function formatDayRange(fromIso: string, toIso: string, lang: Lang): string {
  if (fromIso === toIso) return formatShortDay(fromIso, lang)
  const f = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short' })
  return f.formatRange(new Date(fromIso + 'T00:00:00'), new Date(toIso + 'T00:00:00'))
}

export function timeAgo(iso: string | null | undefined, lang: Lang, now = Date.now()): string {
  if (!iso) return '—'
  const diff = (new Date(iso).getTime() - now) / 1000
  const rtf = new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  return rtf.format(Math.round(diff / 86400), 'day')
}
