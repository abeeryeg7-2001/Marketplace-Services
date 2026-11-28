import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { Card, cn, focusRing } from './core'

export interface Series {
  key: string
  name: string
  slot: 1 | 2 | 3 | 4 | 5 // fixed per entity, never by rank
}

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

export function LineChartCard({
  title, caption, series, data, xKey, formatX, formatValue, emptyText, labels, height = 260, action
}: {
  title: string
  caption: string
  series: Series[]
  data: Array<Record<string, string | number | null>>
  xKey: string
  formatX: (x: string) => string
  formatValue: (v: number) => string
  emptyText: string
  labels: { chart: string; table: string; legend: string; date: string }
  height?: number
  action?: ReactNode
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const colors = useTokenColors(['series-1', 'series-2', 'series-3', 'series-4', 'series-5', 'border', 'text-muted', 'text', 'surface'])
  const hasData = data.some((d) => series.some((s) => typeof d[s.key] === 'number' && (d[s.key] as number) !== 0))
  const lastIndex = (key: string) => {
    for (let i = data.length - 1; i >= 0; i--) if (typeof data[i][key] === 'number') return i
    return -1
  }

  const Tip = ({ active, payload, label }: { active?: boolean; payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>; label?: unknown }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm shadow-pop">
        <p className="mb-1 text-xs text-muted">{formatX(String(label))}</p>
        {series.map((s) => {
          const p = payload.find((x) => x.dataKey === s.key)
          const v = p?.value
          return (
            <p key={s.key} className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-3 rounded" style={{ background: colors[`series-${s.slot}`] }} aria-hidden />
              <strong className="font-semibold text-text" dir="ltr">{typeof v === 'number' ? formatValue(v) : '—'}</strong>
              <span className="text-muted">{s.name}</span>
            </p>
          )
        })}
      </div>
    )
  }

  const placed: number[] = []
  const placeLabel = (y: number) => {
    let yy = y
    for (let guard = 0; guard < 10 && placed.some((p) => Math.abs(p - yy) < 14); guard++) yy += 14
    placed.push(yy)
    return yy
  }

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-md font-semibold">{title}</h2>
        <div className="flex items-center gap-2">
          {action}
          <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label={`${labels.chart} / ${labels.table}`}>
            {(['chart', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn('inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold', focusRing, view === v ? 'bg-surface-2 text-text' : 'text-muted hover:text-text')}>
                {v === 'chart' ? <BarChart3 className="h-3.5 w-3.5" aria-hidden /> : <Table2 className="h-3.5 w-3.5" aria-hidden />}
                {labels[v]}
              </button>
            ))}
          </div>
        </div>
      </div>
      {series.length >= 2 && (
        <ul aria-label={labels.legend} className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-sm text-text">
              <span className="inline-block h-0.5 w-4 rounded" style={{ background: colors[`series-${s.slot}`] }} aria-hidden />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      {!hasData ? (
        <p className="py-16 text-center text-base text-muted">{emptyText}</p>
      ) : view === 'chart' ? (
        <figure dir="ltr" aria-label={caption} style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: series.length <= 4 ? 72 : 16, bottom: 4, left: 8 }}>
              <CartesianGrid vertical={false} stroke={colors.border} strokeDasharray="0" />
              <XAxis dataKey={xKey} tickFormatter={(x) => formatX(String(x))} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={{ stroke: colors.border }} tickLine={false} minTickGap={24} />
              <YAxis tickFormatter={(v) => formatValue(Number(v))} tick={{ fill: colors['text-muted'], fontSize: 12 }} axisLine={false} tickLine={false} width={84} />
              <Tooltip content={(p) => <Tip active={p.active} payload={p.payload as never} label={p.label} />} cursor={{ stroke: colors['text-muted'], strokeWidth: 1 }} isAnimationActive={false} />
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
                    activeDot={{ r: 4, strokeWidth: 2, stroke: colors.surface }}
                    connectNulls
                    isAnimationActive={false}
                    label={
                      series.length <= 4
                        ? (p: { index?: number; x?: number | string; y?: number | string }) =>
                            p.index === li ? (
                              <text key={`l-${s.key}`} x={Number(p.x) + 8} y={placeLabel(Number(p.y) + 4)} fontSize={12} fill={colors.text}>
                                {s.name}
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
        <div className="max-h-[320px] overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                <th scope="col" className="px-3 py-2 text-start text-xs font-semibold text-muted">{labels.date}</th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-2 text-end text-xs font-semibold text-muted">{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={String(d[xKey])} className="border-b border-border last:border-b-0">
                  <th scope="row" className="px-3 py-1.5 text-start font-normal">{formatX(String(d[xKey]))}</th>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-end tabular-nums" dir="ltr">{typeof d[s.key] === 'number' ? formatValue(d[s.key] as number) : '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
