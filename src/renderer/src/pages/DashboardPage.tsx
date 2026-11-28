import { useMemo, useState } from 'react'
import { AlertTriangle, Boxes, ChartLine, Package, Receipt, RefreshCw, ShoppingBag, Trophy, Upload, Wallet } from 'lucide-react'
import type { OrderStatus } from '@shared/types'
import { formatCompact, formatMoney, formatNumber, formatPercent } from '@shared/money'
import { formatDayRange } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate } from '@/lib/router'
import { useApp, useStores } from '@/state'
import { Banner, Button, Card, CardTitle, EmptyState, IconButton, Kpi, MarketDot, PageHeader, StatTile, StatusPill, cn, focusRing, type Delta } from '@/ui/core'
import { FilterChips } from '@/ui/nav'
import { ColumnChartCard, type Series } from '@/ui/chart'
import { useToast } from '@/ui/overlay'
import { RangePicker, storeSlot, useRange } from './common'

const STATUSES: OrderStatus[] = ['shipped', 'delivered', 'pending', 'cancelled', 'returned']
// status colours are reserved: done is green, waiting is amber, undone is red; the second of each pair is a lighter step
const STATUS_FILL: Record<OrderStatus, string> = { shipped: 'bg-success', delivered: 'bg-success/55', pending: 'bg-warning', cancelled: 'bg-danger', returned: 'bg-danger/55' }

export function DashboardPage() {
  const { t, lang } = useI18n()
  const { stores: allStores } = useApp()
  const { enabled, label, byId } = useStores()
  const toast = useToast()
  const range = useRange('30d')
  const [storeFilter, setStoreFilter] = useState('all')
  const storeIds = storeFilter === 'all' ? [] : [storeFilter]
  const sum = useLoad(() => api.dashboard.summary(range.range, storeIds), [range.range.from, range.range.to, storeFilter])
  const s = sum.data
  const [demoBusy, setDemoBusy] = useState(false)

  const mixed = s?.currency === 'MIXED'
  const cur = s && !mixed ? (s.currency as string) : 'EGP'
  const money = (m: number, c = cur) => formatMoney(m, c, lang)
  const change = (now: number, before: number) => (before > 0 ? (now - before) / before : null)
  // keep the sign with the number inside Arabic text (Unicode isolate)
  const signed = (f: number | null) => `\u2066${(f ?? 0) >= 0 ? '+' : ''}${formatPercent(f, lang, 0)}\u2069`

  const chartStores = (s?.stores ?? []).map((x) => x.storeId)
  const series: Series[] = useMemo(() => chartStores.map((id) => ({ key: mixed ? `${id}#n` : id, name: label(id), slot: storeSlot(allStores, id) })), [chartStores.join(','), mixed, label, allStores]) // eslint-disable-line react-hooks/exhaustive-deps

  const delta = (now: number, before: number): Delta | undefined => {
    const f = change(now, before)
    if (f === null) return undefined
    const flat = Math.abs(f) < 0.005
    return { text: signed(flat ? 0 : f), direction: flat ? 'flat' : f > 0 ? 'up' : 'down', good: f >= 0 }
  }
  // daily totals across the stores in view, for the sparklines
  const salesTrend = (s?.daily ?? []).map((d) => chartStores.reduce((a, id) => a + (Number(d[id]) || 0), 0))
  const ordersTrend = (s?.daily ?? []).map((d) => chartStores.reduce((a, id) => a + (Number(d[`${id}#n`]) || 0), 0))
  // average order per day, over the days that had orders
  const aovTrend = salesTrend.flatMap((v, i) => (ordersTrend[i] > 0 ? [v / ordersTrend[i]] : []))
  const topMax = Math.max(0, ...(s?.topProducts ?? []).map((p) => p.salesMinor))
  const topShare = s && topMax > 0 && new Set(s.topProducts.map((p) => p.currency)).size === 1 ? (v: number) => Math.max(2, (v / topMax) * 100) : null

  const noOrdersEver = s && s.totals.orders === 0 && s.previous.orders === 0 && s.lowStock.length === 0 && s.totals.products === 0

  return (
    <div>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        actions={
          <>
            <RangePicker state={range} />
            <Button icon={<Upload className="h-4 w-4" />} onClick={() => navigate('/import')}>{t('dashboard.importCta')}</Button>
            <IconButton label={t('common.refresh')} variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={sum.reload} />
          </>
        }
      />
      {enabled.length > 1 && (
        <div className="mb-5">
          <FilterChips
            label={t('dashboard.storeFilter')}
            value={storeFilter}
            onChange={setStoreFilter}
            options={[{ value: 'all', label: t('dashboard.allStores') }, ...enabled.map((st) => ({ value: st.id, label: label(st.id), dot: <MarketDot marketplace={st.marketplace} /> }))]}
          />
        </div>
      )}
      {sum.error && <Banner tone="danger">{t('common.unknownError', { detail: sum.error })}</Banner>}

      {noOrdersEver ? (
        <Card>
          <EmptyState
            icon={<ChartLine className="h-6 w-6" />}
            title={t('dashboard.emptyTitle')}
            body={t('dashboard.emptyBody')}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="primary" icon={<Upload className="h-4 w-4" />} onClick={() => navigate('/import')}>{t('dashboard.importCta')}</Button>
                <Button loading={demoBusy} onClick={async () => { setDemoBusy(true); const r = await api.data.loadDemo(); setDemoBusy(false); if (!r.ok) toast(t('common.unknownError', { detail: r.error }), 'error') }}>{t('dashboard.demoCta')}</Button>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {mixed && <Banner tone="info">{t('dashboard.mixedCurrency')}</Banner>}
          <section aria-label={t('dashboard.totals')} className="grid grid-cols-2 gap-4 xl:grid-cols-12">
            <StatTile hero loading={sum.loading} label={t('dashboard.sales')} tone="gold" icon={<Wallet className="h-4 w-4" />} className="col-span-2 xl:col-span-6 xl:row-span-2"
              value={s ? (mixed ? '—' : undefined) : '…'}
              count={s && !mixed ? { value: s.totals.salesMinor, format: (v) => money(Math.round(v)) } : undefined}
              delta={s && !mixed ? delta(s.totals.salesMinor, s.previous.salesMinor) : undefined}
              hint={s && !mixed ? (change(s.totals.salesMinor, s.previous.salesMinor) === null ? t('dashboard.noPrevious') : t('dashboard.vsPreviousShort')) : undefined}
              trend={s && !mixed ? salesTrend : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.orders')} tone="sky" icon={<ShoppingBag className="h-4 w-4" />} className="xl:col-span-3"
              value={s ? undefined : '…'}
              count={s ? { value: s.totals.orders, format: (v) => formatNumber(Math.round(v), lang) } : undefined}
              delta={s ? delta(s.totals.orders, s.previous.orders) : undefined}
              hint={s && change(s.totals.orders, s.previous.orders) === null ? t('dashboard.noPrevious') : undefined}
              trend={s ? ordersTrend : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.aov')} tone="violet" icon={<Receipt className="h-4 w-4" />} className="xl:col-span-3"
              value={s ? (mixed ? '—' : undefined) : '…'}
              count={s && !mixed ? { value: s.totals.aovMinor, format: (v) => money(Math.round(v)) } : undefined}
              trend={s && !mixed ? aovTrend : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.units')} tone="emerald" icon={<Boxes className="h-4 w-4" />} className="xl:col-span-3"
              value={s ? undefined : '…'}
              count={s ? { value: s.totals.units, format: (v) => formatNumber(Math.round(v), lang) } : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.products')} tone="neutral" icon={<Package className="h-4 w-4" />} className="xl:col-span-3"
              value={s ? undefined : '…'}
              count={s ? { value: s.totals.products, format: (v) => formatNumber(Math.round(v), lang) } : undefined} />
          </section>

          {s && s.stores.length > 0 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {s.stores.map((st) => {
                const store = byId(st.storeId)
                const total = STATUSES.reduce((a, k) => a + st.status[k], 0)
                return (
                  <Card key={st.storeId} as="article" glow aria-labelledby={`store-${st.storeId}`} className="flex flex-col">
                    <div className="flex items-center gap-2.5">
                      {store && <MarketDot marketplace={store.marketplace} />}
                      <h2 id={`store-${st.storeId}`} className="text-md font-semibold">{label(st.storeId)}</h2>
                      <span className="ms-auto rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-muted">{st.currency}</span>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-4">
                      <Kpi big label={t('dashboard.storeCard.sales')} value={money(st.salesMinor, st.currency)} className="col-span-3" />
                      <Kpi label={t('dashboard.storeCard.orders')} value={formatNumber(st.orders, lang)} />
                      <Kpi label={t('dashboard.storeCard.aov')} value={money(st.aovMinor, st.currency)} />
                      <Kpi label={t('dashboard.storeCard.products')} value={formatNumber(st.activeProducts, lang)} />
                    </dl>
                    {/* the order mix as one thin bar; the legend below carries every name and number */}
                    <div className="mt-5 flex h-2 gap-[2px] overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      {total > 0 && STATUSES.filter((k) => st.status[k] > 0).map((k) => (
                        <span key={k} className={cn('h-full first:rounded-s-full last:rounded-e-full', STATUS_FILL[k])} style={{ width: `${(st.status[k] / total) * 100}%` }} />
                      ))}
                    </div>
                    <ul aria-label={t('dashboard.storeCard.statuses')} className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                      {STATUSES.map((k) => (
                        <li key={k} className="flex items-center gap-1.5 text-xs text-muted">
                          <span aria-hidden className={cn('h-2 w-2 rounded-full', STATUS_FILL[k])} />
                          {t(`orderStatus.${k}`)}
                          <span className="font-semibold text-text"><bdi>{formatNumber(st.status[k], lang)}</bdi></span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )
              })}
            </div>
          )}

          <ColumnChartCard
            title={mixed ? t('dashboard.ordersChartTitle') : t('dashboard.chartTitle')}
            caption={mixed ? t('dashboard.ordersChartCaption') : t('dashboard.chartCaption')}
            xKey="date"
            data={s?.daily ?? []}
            series={series}
            formatValue={(v) => (mixed ? formatNumber(v, lang) : money(v))}
            formatCompact={(v) => formatCompact(mixed ? v : v / 100, lang)}
            formatCap={(v) => formatCompact(mixed ? v : v / 100, lang, { short: true })}
            valueScale={mixed ? 1 : 100}
            formatRange={(from, to) => formatDayRange(from, to, lang)}
            subtitleFor={(n) => {
              const per = n === 1 ? t('chart.perDay') : n === 2 ? t('chart.perTwoDays') : n <= 10 ? t('chart.perFewDays', { n }) : t('chart.perManyDays', { n })
              return mixed ? per : `${per} · ${cur}`
            }}
            emptyText={t('dashboard.chartEmpty')}
            labels={{ chart: t('common.chart'), table: t('common.table'), legend: t('chart.legend'), date: t('chart.date'), period: t('chart.period') }}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardTitle tone="slab" icon={<AlertTriangle className="h-4 w-4" />} action={<Button size="sm" variant="ghost" onClick={() => navigate('/products?stock=low')}>{t('common.view')}</Button>}>{t('dashboard.lowStock')}</CardTitle>
              {s && s.lowStock.length === 0 ? (
                <p className="py-6 text-center text-muted">{t('dashboard.lowStockEmpty')}</p>
              ) : (
                <ul className="-mx-2 space-y-0.5">
                  {s?.lowStock.map((l) => (
                    <li key={`${l.productId}-${l.storeId}`}>
                      <a href={`#/products/${l.productId}`} className={cn('flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-highlight/[0.06]', focusRing)}>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium" dir="auto">{l.name}</span>
                          <span className="block text-xs text-muted">{label(l.storeId)} · <span dir="ltr">{l.sku}</span></span>
                        </span>
                        {l.quantity === 0 ? <StatusPill tone="danger" icon>{t('products.stats.out')}</StatusPill> : <StatusPill tone="warning" icon>{t('dashboard.lowStockLine', { qty: l.quantity, threshold: l.threshold })}</StatusPill>}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <CardTitle icon={<Trophy className="h-4 w-4" />}>{t('dashboard.topProducts')}</CardTitle>
              {s && s.topProducts.length === 0 ? (
                <p className="py-6 text-center text-muted">{t('dashboard.topEmpty')}</p>
              ) : (
                <ol className="space-y-3.5">
                  {s?.topProducts.map((p, i) => (
                    <li key={`${p.productId}-${i}`} className="flex items-center gap-3">
                      <span className="gold-text w-7 shrink-0 text-center font-display text-xl" aria-hidden>{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-3">
                          {p.productId ? <a href={`#/products/${p.productId}`} className="min-w-0 flex-1 truncate font-medium hover:text-gold" dir="auto">{p.title}</a> : <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{p.title}</span>}
                          <span className="shrink-0 text-xs text-muted">{t('dashboard.unitsSold', { n: formatNumber(p.units, lang) })}</span>
                          <span className="shrink-0 text-sm font-semibold"><bdi>{money(p.salesMinor, p.currency)}</bdi></span>
                        </span>
                        {/* share of the best seller's sales, only when every row is in one currency */}
                        {topShare && (
                          <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-surface-2">
                            <span className="block h-full rounded-full bg-highlight/80" style={{ width: `${topShare(p.salesMinor)}%` }} />
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
