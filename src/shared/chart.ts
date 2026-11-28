/** Pure helpers behind the dashboard's column chart. No DOM, so they are unit-tested. */
export type Row = Record<string, string | number | null>

/** Days per column so a range shows at most `max` columns; prefers a size that divides the range evenly. */
export function bucketDays(days: number, max = 8): number {
  if (days <= max) return 1
  const min = Math.ceil(days / max)
  for (let s = min; s <= min + 3; s++) if (days % s === 0) return s
  return min
}

/** Ticks from zero at a clean step (1, 2, 2.5 or 5 x 10^n) in display units, at most five. `scale` turns stored units (minor) into display units. */
export function niceTicks(max: number, scale = 1): number[] {
  const top = max / scale
  if (!(top > 0)) return [0]
  const rough = top / 4
  const mag = 10 ** Math.floor(Math.log10(rough))
  // never finer than one whole unit: no 0.25 orders, no 0.5 pounds
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= rough) ?? 10 * mag)
  return Array.from({ length: Math.ceil(top / step - 1e-9) + 1 }, (_, i) => i * step * scale)
}

/** Sums daily rows into columns, counting back from the newest day so any short column is the oldest one. */
export function bucketize(data: Row[], xKey: string, keys: string[], size: number): Array<Row & { from: string; to: string }> {
  const out: Array<Row & { from: string; to: string }> = []
  for (let end = data.length; end > 0; end -= size) {
    const slice = data.slice(Math.max(0, end - size), end)
    const row: Row & { from: string; to: string } = { from: String(slice[0][xKey]), to: String(slice[slice.length - 1][xKey]) }
    for (const k of keys) row[k] = slice.reduce((a, d) => a + (typeof d[k] === 'number' ? (d[k] as number) : 0), 0)
    out.unshift(row)
  }
  return out
}
