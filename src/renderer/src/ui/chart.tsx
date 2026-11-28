import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { bucketDays, bucketize, niceTicks, type Row } from '@shared/chart'
import { Card, cn, focusRing } from './core'

export interface Series {
  key: string
  name: string
  slot: 1 | 2 | 3 | 4 | 5 // fixed per entity, never by rank
}

type Labels = { chart: string; table: string; legend: string; date: string }
const SERIES_TOKENS = ['series-1', 'series-2', 'series-3', 'series-4', 'series-5', 'border', 'line', 'text-muted', 'text', 'surface', 'surface-2']

/** Reads token hex values for SVG (presentation attributes do not take var()). Re-reads when the theme changes. */
export function useTokenColors(names: string[]): Record<string, string> {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const obs = new MutationObserver(() => setTick((t) => t + 1))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => setTick((t) => t + 1)
    mq.addEventListener('change', on)
    return () => {
      obs.disconnect()
      mq.removeEventListener('change', on)
    }
  }, [])
  return useMemo(() => {
    const cs = getComputedStyle(document.documentElement)
    return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--hex-${n}`).trim() || '#888']))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, names.join(',')])
}

/** Width of a label as it will render, so a value is only drawn where it fits (never clipped). */
let measureCtx: CanvasRenderingContext2D | null = null
function textWidth(text: string, px: number, weight = 800): number {
  measureCtx ??= document.createElement('canvas').getContext('2d')
  if (!measureCtx) return text.length * px * 0.62
  measureCtx.font = `${weight} ${px}px ${getComputedStyle(document.body).fontFamily}`
  return measureCtx.measureText(text).width
}

/** Plots stay left-to-right (time runs that way in both languages); Arabic labels inside them are isolated as RTL runs. */
const isRtl = () => document.documentElement.dir === 'rtl'
const iso = (s: string) => (isRtl() ? `\u2067${s}\u2069` : s)

/** Card chrome shared by every chart: title band, chart/table switch, legend that mirrors the mark. */
function ChartFrame({ title, subtitle, action, series, colors, view, setView, labels, mark, children }: {
  title: string
  subtitle?: string
  action?: ReactNode
  series: Series[]
  colors: Record<string, string>
  view: 'chart' | 'table'
  setView: (v: 'chart' | 'table') => void
  labels: Labels
  mark: 'rect' | 'line'
  children: ReactNode
}) {
  return (
    <Card glow>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-md font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {action}
          <div className="inline-flex gap-1 rounded-full border border-border bg-surface/60 p-1" role="group" aria-label={`${labels.chart} / ${labels.table}`}>
            {(['chart', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors', focusRing, view === v ? 'bg-primary text-on-primary shadow-glow' : 'text-muted hover:text-text')}>
                {v === 'chart' ? <BarChart3 className="h-4 w-4" aria-hidden /> : <Table2 className="h-4 w-4" aria-hidden />}
                {labels[v]}
              </button>
            ))}
          </div>
        </div>
      </div>
      {series.length >= 2 && (
        <ul aria-label={labels.legend} className="mb-3 flex flex-wrap gap-x-5 gap-y-1">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-sm font-semibold text-text">
              {mark === 'rect' ? (
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: colors[`series-${s.slot}`], boxShadow: `0 0 10px ${colors[`series-${s.slot}`]}` }} aria-hidden />
              ) : (
                <span className="inline-block h-[3px] w-4" style={{ background: colors[`series-${s.slot}`] }} aria-hidden />
              )}
              {s.name}
            </li>
          ))}
        </ul>
      )}
      {children}
    </Card>
  )
}

/** One readout per x position, every series in it. Values lead, names follow, keyed by a short stroke. */
function Readout({ heading, series, colors, payload, formatValue }: { heading: string; series: Series[]; colors: Record<string, string>; payload: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>; formatValue: (v: number) => string }) {
  return (
    <div dir={isRtl() ? 'rtl' : 'ltr'} className="rounded-md border border-border bg-surface/95 px-3 py-2 text-sm shadow-pop backdrop-blur-xl">
      <p className="mb-1 text-xs font-semibold text-muted">{heading}</p>
      {series.map((s) => {
        const v = payload.find((x) => x.dataKey === s.key)?.value
        return (
          <p key={s.key} className="flex items-center gap-2">
            <span className="inline-block h-[3px] w-3" style={{ background: colors[`series-${s.slot}`] }} aria-hidden />
            <strong className="font-bold text-text" dir="ltr">{typeof v === 'number' ? formatValue(v) : '—'}</strong>
            <span className="text-muted">{s.name}</span>
          </p>
        )
      })}
    </div>
  )
}

function DataTableView({ caption, head, rows, series, formatValue }: { caption: string; head: string; rows: Array<{ key: string; label: string; values: Row }>; series: Series[]; formatValue: (v: number) => string }) {
  return (
    <div className="max-h-[320px] overflow-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 border-b border-border bg-surface-2">
          <tr>
            <th scope="col" className="px-3 py-2 text-start text-xs font-semibold text-muted">{head}</th>
            {series.map((s) => (
              <th key={s.key} scope="col" className="px-3 py-2 text-end text-xs font-semibold text-muted">{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line last:border-b-0">
              <th scope="row" className="px-3 py-1.5 text-start font-normal">{r.label}</th>
              {series.map((s) => (
                <td key={s.key} className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{typeof r.values[s.key] === 'number' ? formatValue(r.values[s.key] as number) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Columns per period, grouped by store: the dashboard's chart. Daily rows go in; they are summed into at most
 * eight columns. Only the newest period carries values on the caps (where they fit); the rest are in the
 * readout and the table.
 */
export function ColumnChartCard({
  title, caption, series, data, xKey, formatValue, formatCompact, formatCap = formatCompact, formatRange, subtitleFor, emptyText, labels, height = 260, valueScale = 1
}: {
  title: string
  caption: string
  series: Series[]
  data: Row[]
  xKey: string
  formatValue: (v: number) => string
  formatCompact: (v: number) => string
  /** value printed on the newest columns' caps; defaults to formatCompact */
  formatCap?: (v: number) => string
  formatRange: (from: string, to: string) => string
  subtitleFor: (daysPerColumn: number) => string
  emptyText: string
  labels: Labels & { period: string }
  height?: number
  /** stored units per display unit (100 for money in minor units), so axis ticks land on round amounts */
  valueScale?: number
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const colors = useTokenColors(SERIES_TOKENS)
  const size = bucketDays(data.length)
  const keys = series.map((s) => s.key)
  const rows = useMemo(() => bucketize(data, xKey, keys, size), [data, xKey, keys.join(','), size]) // eslint-disable-line react-hooks/exhaustive-deps
  const hasData = rows.some((r) => keys.some((k) => (r[k] as number) > 0))
  const last = rows.length - 1
  const ticks = niceTicks(Math.max(0, ...rows.flatMap((r) => keys.map((k) => r[k] as number))), valueScale)
  const labelOf = (i: number) => (rows[i] ? formatRange(rows[i].from, rows[i].to) : '')

  return (
    <ChartFrame title={title} subtitle={hasData ? subtitleFor(size) : undefined} series={series} colors={colors} view={view} setView={setView} labels={labels} mark="rect">
      {!hasData ? (
        <p className="py-16 text-center text-base text-muted">{emptyText}</p>
      ) : view === 'chart' ? (
        <figure dir="ltr" aria-label={caption} style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows.map((r, i) => ({ ...r, i }))} barGap={2} barCategoryGap="24%" margin={{ top: 22, right: 8, bottom: 0, left: 8 }}>
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`col-${s.slot}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={colors[`series-${s.slot}`]} stopOpacity={1} />
                    <stop offset="100%" stopColor={colors[`series-${s.slot}`]} stopOpacity={0.55} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke={colors.line} />
              <XAxis dataKey="i" tickFormatter={(i) => iso(labelOf(Number(i)))} interval={0} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={{ stroke: colors.border, strokeWidth: 1 }} tickLine={false} height={28} />
              <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} interval={0} tickFormatter={(v) => iso(formatCompact(Number(v)))} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={false} tickLine={false} width={60} />
              <Tooltip
                cursor={{ fill: colors['surface-2'], fillOpacity: 0.6, radius: 8 } as never}
                isAnimationActive={false}
                content={(p) => (p.active && p.payload?.length ? <Readout heading={labelOf(Number(p.label))} series={series} colors={colors} payload={p.payload as never} formatValue={formatValue} /> : null)}
              />
              {series.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={`url(#col-${s.slot})`}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                  label={(p: { index?: number; x?: number | string; y?: number | string; width?: number | string; value?: unknown }) => {
                    // newest period only, and only when the figure fits over its column
                    const w = Number(p.width)
                    if (p.index !== last || typeof p.value !== 'number' || p.value <= 0) return null
                    const text = formatCap(p.value)
                    if (textWidth(text, 12) > w + 2) return null
                    return (
                      <text key={`cap-${s.key}`} x={Number(p.x) + w / 2} y={Number(p.y) - 6} textAnchor="middle" fontSize={12} fontWeight={800} fill={colors.text}>
                        {iso(text)}
                      </text>
                    )
                  }}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </figure>
      ) : (
        <DataTableView caption={caption} head={labels.period} series={series} formatValue={formatValue} rows={rows.map((r, i) => ({ key: `${r.from}-${r.to}`, label: labelOf(i), values: r }))} />
      )}
    </ChartFrame>
  )
}

/** Change over time for a handful of series (price history): 2px lines, end labels for up to four. */
export function LineChartCard({
  title, caption, series, data, xKey, formatX, formatValue, emptyText, labels, height = 260, action
}: {
  title: string
  caption: string
  series: Series[]
  data: Row[]
  xKey: string
  formatX: (x: string) => string
  formatValue: (v: number) => string
  emptyText: string
  labels: Labels
  height?: number
  action?: ReactNode
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const colors = useTokenColors(SERIES_TOKENS)
  const hasData = data.some((d) => series.some((s) => typeof d[s.key] === 'number' && (d[s.key] as number) !== 0))
  const lastIndex = (key: string) => {
    for (let i = data.length - 1; i >= 0; i--) if (typeof data[i][key] === 'number') return i
    return -1
  }

  // room on the right for the end labels, measured so a long store name is never cut off
  const endRoom = series.length <= 4 ? Math.ceil(Math.max(0, ...series.map((s) => textWidth(s.name, 12, 700)))) + 14 : 16
  const placed: number[] = []
  const placeLabel = (y: number) => {
    let yy = y
    for (let guard = 0; guard < 10 && placed.some((p) => Math.abs(p - yy) < 14); guard++) yy += 14
    placed.push(yy)
    return yy
  }

  return (
    <ChartFrame title={title} action={action} series={series} colors={colors} view={view} setView={setView} labels={labels} mark="line">
      {!hasData ? (
        <p className="py-16 text-center text-base text-muted">{emptyText}</p>
      ) : view === 'chart' ? (
        <figure dir="ltr" aria-label={caption} style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: endRoom, bottom: 4, left: 8 }}>
              <CartesianGrid vertical={false} stroke={colors.line} />
              <XAxis dataKey={xKey} tickFormatter={(x) => iso(formatX(String(x)))} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={{ stroke: colors.border, strokeWidth: 1 }} tickLine={false} minTickGap={24} />
              <YAxis tickFormatter={(v) => iso(formatValue(Number(v)))} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={false} tickLine={false} width={84} />
              <Tooltip
                cursor={{ stroke: colors.text, strokeWidth: 1 }}
                isAnimationActive={false}
                content={(p) => (p.active && p.payload?.length ? <Readout heading={formatX(String(p.label))} series={series} colors={colors} payload={p.payload as never} formatValue={formatValue} /> : null)}
              />
              {series.map((s) => {
                const li = lastIndex(s.key)
                return (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name}
                    stroke={colors[`series-${s.slot}`]}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: colors.surface }}
                    connectNulls
                    isAnimationActive={false}
                    label={
                      series.length <= 4
                        ? (p: { index?: number; x?: number | string; y?: number | string }) =>
                            p.index === li ? (
                              <text key={`l-${s.key}`} x={Number(p.x) + 8} y={placeLabel(Number(p.y) + 4)} fontSize={12} fontWeight={700} fill={colors.text}>
                                {iso(s.name)}
                              </text>
                            ) : null
                        : undefined
                    }
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </figure>
      ) : (
        <DataTableView caption={caption} head={labels.date} series={series} formatValue={formatValue} rows={data.map((d) => ({ key: String(d[xKey]), label: formatX(String(d[xKey])), values: d }))} />
      )}
    </ChartFrame>
  )
}
