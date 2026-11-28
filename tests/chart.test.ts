import { describe, expect, it } from 'vitest'
import { bucketDays, bucketize, niceTicks } from '@shared/chart'
import { formatCompact } from '@shared/money'
import { formatDayRange } from '@shared/dates'

// Intl separates with no-break and thin spaces; compare the words, not the space kind
const plain = (s: string) => s.replace(/[\u00a0\u202f\u2009]/g, ' ')
const days = (n: number) => Array.from({ length: n }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, a: 1, b: i }))

describe('column chart periods', () => {
  it('uses one column per day for short ranges', () => {
    expect(bucketDays(1)).toBe(1)
    expect(bucketDays(7)).toBe(1)
  })
  it('prefers a column size that divides the range evenly', () => {
    expect(bucketDays(30)).toBe(5)
    expect(bucketDays(90)).toBe(15)
    expect(bucketDays(28)).toBe(4)
  })
  it('falls back to a short oldest column when nothing divides evenly', () => {
    expect(bucketDays(31)).toBe(4)
    const rows = bucketize(days(31), 'date', ['a'], 4)
    expect(rows).toHaveLength(8)
    expect(rows[0]).toMatchObject({ from: '2026-11-01', to: '2026-11-03', a: 3 })
    expect(rows[7]).toMatchObject({ from: '2026-11-28', to: '2026-11-31', a: 4 })
  })
  it('keeps totals: the columns add up to the days', () => {
    const rows = bucketize(days(30), 'date', ['a', 'b'], 5)
    expect(rows).toHaveLength(6)
    expect(rows.reduce((t, r) => t + (r.b as number), 0)).toBe((29 * 30) / 2)
  })
})

describe('axis ticks', () => {
  it('lands on round amounts in display units', () => {
    expect(niceTicks(2_600_000, 100)).toEqual([0, 1_000_000, 2_000_000, 3_000_000])
    expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40])
  })
  it('never steps by less than one whole unit', () => {
    expect(niceTicks(1)).toEqual([0, 1])
    expect(niceTicks(3)).toEqual([0, 1, 2, 3])
    expect(niceTicks(0)).toEqual([0])
  })
})

describe('chart labels', () => {
  it('prints compact figures in both languages', () => {
    expect(plain(formatCompact(18_540.3, 'en'))).toBe('18.5k')
    expect(plain(formatCompact(18_540.3, 'ar'))).toBe('18.5 ألف')
    expect(plain(formatCompact(25_450, 'ar', { short: true }))).toBe('25 ألف')
  })
  it('prints period ranges', () => {
    expect(plain(formatDayRange('2026-10-30', '2026-11-03', 'en'))).toBe('30 Oct – 3 Nov')
    expect(plain(formatDayRange('2026-11-05', '2026-11-05', 'en'))).toBe('5 Nov')
  })
})
