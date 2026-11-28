import { useMemo, useState } from 'react'
import { ChartLine, RefreshCw, Upload } from 'lucide-react'
import type { OrderStatus } from '@shared/types'
import { formatCompact, formatMoney, formatNumber, formatPercent } from '@shared/money'
import { formatDayRange } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate } from '@/lib/router'
import { useApp, useStores } from '@/state'
import { Banner, Button, Card, CardTitle, EmptyState, IconButton, Kpi, MarketDot, PageHeader, StatTile, cn, focusRing, type PillTone } from '@/ui/core'
import { FilterChips } from '@/ui/nav'
import { ColumnChartCard, type Series } from '@/ui/chart'
import { useToast } from '@/ui/overlay'
import { ORDER_TONE, RangePicker, storeSlot, useRange } from './common'

const STATUSES: OrderStatus[] = ['shipped', 'delivered', 'pending', 'cancelled', 'returned']
const STATUS_CAP: Record<PillTone, string> = { success: 'border-t-success', warning: 'border-t-highlight', danger: 'border-t-danger', neutral: 'border-t-line', accent: 'border-t-accent' }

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
          <section aria-label={t('dashboard.totals')} className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
            <StatTile loading={sum.loading} label={t('dashboard.sales')} tone="saffron"
              value={s ? (mixed ? '—' : money(s.totals.salesMinor)) : '…'}
              hint={s && !mixed ? (change(s.totals.salesMinor, s.previous.salesMinor) === null ? t('dashboard.noPrevious') : t('dashboard.vsPrevious', { change: signed(change(s.totals.salesMinor, s.previous.salesMinor)) })) : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.orders')} tone="clay"
              value={s ? formatNumber(s.totals.orders, lang) : '…'}
              hint={s ? (change(s.totals.orders, s.previous.orders) === null ? t('dashboard.noPrevious') : t('dashboard.vsPrevious', { change: signed(change(s.totals.orders, s.previous.orders)) })) : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.aov')} tone="green" value={s ? (mixed ? '—' : money(s.totals.aovMinor)) : '…'} hint={s ? `${formatNumber(s.totals.units, lang)} · ${t('dashboard.units')}` : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.products')} tone="sand" value={s ? formatNumber(s.totals.products, lang) : '…'} />
          </section>

          {s && s.stores.length > 0 && (
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 2xl:grid-cols-3">
              {s.stores.map((st) => {
                const store = byId(st.storeId)
                const kpis: Array<[string, string]> = [
                  [t('dashboard.storeCard.orders'), formatNumber(st.orders, lang)],
                  [t('dashboard.storeCard.sales'), money(st.salesMinor, st.currency)],
                  [t('dashboard.storeCard.aov'), money(st.aovMinor, st.currency)],
                  [t('dashboard.storeCard.products'), formatNumber(st.activeProducts, lang)]
                ]
                return (
                  <article key={st.storeId} aria-labelledby={`store-${st.storeId}`} className="border border-border bg-surface">
                    <div className="flex items-center gap-2.5 border-b border-border bg-surface-2 px-4 py-2.5">
                      {store && <MarketDot marketplace={store.marketplace} />}
                      <h2 id={`store-${st.storeId}`} className="text-lg">{label(st.storeId)}</h2>
                      <span className="ms-auto text-xs font-semibold text-muted">{st.currency}</span>
                    </div>
                    <dl className="grid grid-cols-2">
                      {kpis.map(([k, v], i) => (
                        <Kpi key={k} label={k} value={v} className={cn('border-b border-border px-4 py-2.5', i % 2 === 1 && 'border-s')} />
                      ))}
                    </dl>
                    {/* every status, each under a coloured cap; the word carries the meaning, the colour groups it */}
                    <ul aria-label={t('dashboard.storeCard.statuses')} className="grid grid-cols-5">
                      {STATUSES.map((k, i) => (
                        <li key={k} className={cn('border-t-6 px-1.5 pb-2.5 pt-2 text-center', STATUS_CAP[ORDER_TONE[k]], i > 0 && 'border-s border-s-border')}>
                          <span className="block text-lg font-extrabold" dir="ltr">{formatNumber(st.status[k], lang)}</span>
                          <span className="block text-xs">{t(`orderStatus.${k}`)}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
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

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            <Card>
              <CardTitle tone="slab" action={<Button size="sm" onClick={() => navigate('/products?stock=low')}>{t('common.view')}</Button>}>{t('dashboard.lowStock')}</CardTitle>
              {s && s.lowStock.length === 0 ? (
                <p className="py-6 text-center text-muted">{t('dashboard.lowStockEmpty')}</p>
              ) : (
                <ul className="-mx-5 -mb-5 -mt-4">
                  {s?.lowStock.map((l) => (
                    <li key={`${l.productId}-${l.storeId}`} className="border-b border-border last:border-b-0 even:bg-surface-2">
                      <a href={`#/products/${l.productId}`} className={cn('flex items-center gap-3 px-5 py-2.5 hover:bg-bg', focusRing)}>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold" dir="auto">{l.name}</span>
                          <span className="block text-xs text-muted">{label(l.storeId)} · <span dir="ltr">{l.sku}</span></span>
                        </span>
                        <span className={cn('shrink-0 border border-border px-2.5 py-0.5 text-sm font-extrabold', l.quantity === 0 ? 'bg-danger text-on-danger' : 'bg-highlight text-on-highlight')}>
                          {l.quantity === 0 ? t('products.stats.out') : t('dashboard.lowStockLine', { qty: l.quantity, threshold: l.threshold })}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <CardTitle>{t('dashboard.topProducts')}</CardTitle>
              {s && s.topProducts.length === 0 ? (
                <p className="py-6 text-center text-muted">{t('dashboard.topEmpty')}</p>
              ) : (
                <ol className="-mx-5 -mb-5 -mt-4">
                  {s?.topProducts.map((p, i) => (
                    <li key={`${p.productId}-${i}`} className="flex items-center gap-3 border-b border-border px-5 py-2.5 last:border-b-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-primary text-sm font-extrabold text-on-primary" aria-hidden>{i + 1}</span>
                      {p.productId ? <a href={`#/products/${p.productId}`} className="min-w-0 flex-1 truncate font-semibold hover:underline" dir="auto">{p.title}</a> : <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{p.title}</span>}
                      <span className="text-sm text-muted">{t('dashboard.unitsSold', { n: formatNumber(p.units, lang) })}</span>
                      <span className="w-32 text-end font-extrabold" dir="ltr">{money(p.salesMinor, p.currency)}</span>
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
