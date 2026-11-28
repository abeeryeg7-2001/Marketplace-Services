import { useMemo, useState } from 'react'
import { AlertTriangle, Boxes, ChartLine, Package, RefreshCw, ShoppingBag, Upload, Wallet } from 'lucide-react'
import type { OrderStatus } from '@shared/types'
import { formatMoney, formatNumber, formatPercent } from '@shared/money'
import { formatShortDay } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate } from '@/lib/router'
import { useApp, useStores } from '@/state'
import { Banner, Button, Card, CardTitle, EmptyState, IconButton, Kpi, MarketDot, PageHeader, StatTile, StatusPill } from '@/ui/core'
import { FilterChips } from '@/ui/nav'
import { LineChartCard, type Series } from '@/ui/chart'
import { useToast } from '@/ui/overlay'
import { ORDER_TONE, RangePicker, storeSlot, useRange } from './common'

const PILLS: OrderStatus[] = ['shipped', 'delivered', 'pending', 'cancelled', 'returned']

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
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatTile loading={sum.loading} label={t('dashboard.sales')} tone="accent" icon={<Wallet className="h-4 w-4" />}
              value={s ? (mixed ? '—' : money(s.totals.salesMinor)) : '…'}
              hint={s && !mixed ? (change(s.totals.salesMinor, s.previous.salesMinor) === null ? t('dashboard.noPrevious') : t('dashboard.vsPrevious', { change: signed(change(s.totals.salesMinor, s.previous.salesMinor)) })) : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.orders')} tone="success" icon={<ShoppingBag className="h-4 w-4" />}
              value={s ? formatNumber(s.totals.orders, lang) : '…'}
              hint={s ? (change(s.totals.orders, s.previous.orders) === null ? t('dashboard.noPrevious') : t('dashboard.vsPrevious', { change: signed(change(s.totals.orders, s.previous.orders)) })) : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.aov')} tone="neutral" icon={<Boxes className="h-4 w-4" />} value={s ? (mixed ? '—' : money(s.totals.aovMinor)) : '…'} hint={s ? `${formatNumber(s.totals.units, lang)} · ${t('dashboard.units')}` : undefined} />
            <StatTile loading={sum.loading} label={t('dashboard.products')} tone="neutral" icon={<Package className="h-4 w-4" />} value={s ? formatNumber(s.totals.products, lang) : '…'} />
          </div>

          {s && s.stores.length > 0 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {s.stores.map((st) => {
                const store = byId(st.storeId)
                return (
                  <Card key={st.storeId} as="article" aria-labelledby={`store-${st.storeId}`}>
                    <div className="mb-4 flex items-center gap-2">
                      {store && <MarketDot marketplace={store.marketplace} />}
                      <h2 id={`store-${st.storeId}`} className="text-md font-semibold">{label(st.storeId)}</h2>
                      <span className="ms-auto text-xs text-muted">{st.currency}</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <Kpi label={t('dashboard.storeCard.orders')} value={formatNumber(st.orders, lang)} />
                      <Kpi label={t('dashboard.storeCard.sales')} value={money(st.salesMinor, st.currency)} />
                      <Kpi label={t('dashboard.storeCard.aov')} value={money(st.aovMinor, st.currency)} />
                      <Kpi label={t('dashboard.storeCard.products')} value={formatNumber(st.activeProducts, lang)} />
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                      {PILLS.filter((k) => k === 'shipped' || k === 'pending' || k === 'cancelled' || st.status[k] > 0).map((k) => (
                        <StatusPill key={k} tone={ORDER_TONE[k]}>{t(`orderStatus.${k}`)}: {formatNumber(st.status[k], lang)}</StatusPill>
                      ))}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          <LineChartCard
            title={mixed ? t('dashboard.ordersChartTitle') : t('dashboard.chartTitle')}
            caption={mixed ? t('dashboard.ordersChartCaption') : t('dashboard.chartCaption')}
            xKey="date"
            data={s?.daily ?? []}
            series={series}
            formatX={(x) => formatShortDay(x, lang)}
            formatValue={(v) => (mixed ? formatNumber(v, lang) : money(v))}
            emptyText={t('dashboard.chartEmpty')}
            labels={{ chart: t('common.chart'), table: t('common.table'), legend: t('chart.legend'), date: t('chart.date') }}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardTitle action={<Button size="sm" variant="ghost" onClick={() => navigate('/products?stock=low')}>{t('common.view')}</Button>}>{t('dashboard.lowStock')}</CardTitle>
              {s && s.lowStock.length === 0 ? (
                <p className="py-6 text-center text-muted">{t('dashboard.lowStockEmpty')}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {s?.lowStock.map((l) => (
                    <li key={`${l.productId}-${l.storeId}`}>
                      <a href={`#/products/${l.productId}`} className="flex items-center gap-3 py-2.5 hover:text-accent">
                        <AlertTriangle className={l.quantity === 0 ? 'h-4 w-4 shrink-0 text-danger' : 'h-4 w-4 shrink-0 text-warning'} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium" dir="auto">{l.name}</span>
                          <span className="block text-xs text-muted">{label(l.storeId)} · <span dir="ltr">{l.sku}</span></span>
                        </span>
                        {l.quantity === 0 ? <StatusPill tone="danger">{t('products.stats.out')}</StatusPill> : <span className="text-sm text-muted">{t('dashboard.lowStockLine', { qty: l.quantity, threshold: l.threshold })}</span>}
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
                <ol className="divide-y divide-border">
                  {s?.topProducts.map((p, i) => (
                    <li key={`${p.productId}-${i}`} className="flex items-center gap-3 py-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">{i + 1}</span>
                      {p.productId ? <a href={`#/products/${p.productId}`} className="min-w-0 flex-1 truncate font-medium hover:text-accent" dir="auto">{p.title}</a> : <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{p.title}</span>}
                      <span className="text-sm text-muted">{t('dashboard.unitsSold', { n: formatNumber(p.units, lang) })}</span>
                      <span className="w-28 text-end text-sm font-semibold" dir="ltr">{money(p.salesMinor, p.currency)}</span>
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
