import { useEffect, useState } from 'react'
import { ShoppingCart, Upload } from 'lucide-react'
import type { Fulfilment, OrderRow, OrderStatus } from '@shared/types'
import { formatMoney, formatNumber } from '@shared/money'
import { formatDate } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useDebounced, useLoad } from '@/lib/api'
import { navigate } from '@/lib/router'
import { useStores } from '@/state'
import { Banner, Button, Card, EmptyState, MarketDot, PageHeader, Spinner } from '@/ui/core'
import { SearchBar, Select } from '@/ui/form'
import { Dialog } from '@/ui/overlay'
import { DataTable, Pagination, type Column } from '@/ui/table'
import { OrderStatusPill, RangePicker, useRange } from './common'

const PAGE = 50
const STATUSES: OrderStatus[] = ['pending', 'shipped', 'delivered', 'cancelled', 'returned']

export function OrdersPage() {
  const { t, lang } = useI18n()
  const { enabled, label, byId } = useStores()
  const range = useRange('30d')
  const [q, setQ] = useState('')
  const [storeId, setStoreId] = useState('')
  const [status, setStatus] = useState<OrderStatus | 'all'>('all')
  const [fulfilment, setFulfilment] = useState<Fulfilment | 'all'>('all')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const dq = useDebounced(q)
  useEffect(() => setPage(1), [dq, storeId, status, fulfilment, range.range.from, range.range.to])

  const list = useLoad(
    () => api.orders.list({ q: dq, storeId: storeId || undefined, status, fulfilment, from: range.range.from, to: range.range.to, page, pageSize: PAGE }),
    [dq, storeId, status, fulfilment, range.range.from, range.range.to, page]
  )
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE))

  const columns: Column<OrderRow>[] = [
    { key: 'order', header: t('orders.col.order'), cell: (r) => <span className="font-semibold" dir="ltr">{r.externalOrderId}</span> },
    { key: 'date', header: t('orders.col.date'), cell: (r) => <span className="whitespace-nowrap text-sm">{formatDate(r.orderedAt, lang, true)}</span> },
    { key: 'store', header: t('orders.col.store'), cell: (r) => { const s = byId(r.storeId); return <span className="flex items-center gap-2 whitespace-nowrap text-sm">{s && <MarketDot marketplace={s.marketplace} />}{label(r.storeId)}</span> } },
    { key: 'status', header: t('orders.col.status'), cell: (r) => <OrderStatusPill status={r.status} /> },
    { key: 'fulfilment', header: t('orders.col.fulfilment'), cell: (r) => <span className="text-sm text-muted">{t(`fulfilment.${byId(r.storeId)?.marketplace ?? 'amazon'}.${r.fulfilment}`)}</span> },
    { key: 'items', header: t('orders.col.items'), numeric: true, cell: (r) => formatNumber(r.itemCount, lang) },
    { key: 'total', header: t('orders.col.total'), numeric: true, cell: (r) => <span className="font-semibold" dir="ltr">{formatMoney(r.totalMinor, r.currency, lang)}</span> }
  ]

  return (
    <div>
      <PageHeader title={t('orders.title')} subtitle={t('orders.subtitle')} actions={<Button icon={<Upload className="h-4 w-4" />} onClick={() => navigate('/import')}>{t('dashboard.importCta')}</Button>} />
      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
          <SearchBar value={q} onChange={setQ} label={t('orders.searchPlaceholder')} placeholder={t('orders.searchPlaceholder')} clearLabel={t('common.clear')} />
          <RangePicker state={range} />
          {enabled.length > 1 && (
            <Select aria-label={t('orders.col.store')} value={storeId} onChange={(e) => setStoreId(e.target.value)} className="w-44">
              <option value="">{t('dashboard.allStores')}</option>
              {enabled.map((s) => <option key={s.id} value={s.id}>{label(s.id)}</option>)}
            </Select>
          )}
          <Select aria-label={t('orders.status')} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | 'all')} className="w-40">
            <option value="all">{t('products.filter.anyStatus')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`orderStatus.${s}`)}</option>)}
          </Select>
          <Select aria-label={t('orders.fulfilment')} value={fulfilment} onChange={(e) => setFulfilment(e.target.value as Fulfilment | 'all')} className="w-48">
            <option value="all">{t('orders.fulfilment')}: {t('common.all')}</option>
            <option value="marketplace">{t('fulfilment.help.marketplace')}</option>
            <option value="merchant">{t('fulfilment.help.merchant')}</option>
          </Select>
        </div>
        {list.error && <div className="p-4"><Banner tone="danger">{t('common.unknownError', { detail: list.error })}</Banner></div>}
        <div className="px-2 pb-2">
          <DataTable
            caption={t('orders.title')}
            columns={columns}
            rows={list.data?.rows ?? []}
            rowKey={(r) => r.id}
            loading={list.loading && !!list.data}
            onRowClick={(r) => setOpenId(r.id)}
            rowLabel={(r) => t('orders.detail', { id: r.externalOrderId })}
            empty={<EmptyState icon={<ShoppingCart className="h-6 w-6" />} title={t('orders.emptyTitle')} body={t('orders.emptyBody')} action={<Button onClick={() => navigate('/import')}>{t('dashboard.importCta')}</Button>} />}
          />
        </div>
      </Card>
      {list.data && list.data.total > 0 && (
        <div className="flex items-center justify-between">
          <p className="mt-4 text-sm text-muted">{t('common.results', { n: formatNumber(list.data.total, lang) })}</p>
          <Pagination page={page} pages={pages} onPage={setPage} label={t('common.page', { page, pages })} prevLabel={t('common.prev')} nextLabel={t('common.next')} />
        </div>
      )}
      <OrderDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}

function OrderDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t, lang } = useI18n()
  const { label } = useStores()
  const order = useLoad(() => (id ? api.orders.get(id) : Promise.resolve(null)), [id], { live: false })
  const o = order.data
  return (
    <Dialog open={!!id} onClose={onClose} drawer title={o ? t('orders.detail', { id: o.externalOrderId }) : t('common.loading')} closeLabel={t('common.close')}>
      {!o ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-4 text-base">
            <div><dt className="text-xs text-muted">{t('orders.col.date')}</dt><dd>{formatDate(o.orderedAt, lang, true)}</dd></div>
            <div><dt className="text-xs text-muted">{t('orders.col.store')}</dt><dd>{label(o.storeId)}</dd></div>
            <div><dt className="text-xs text-muted">{t('orders.col.status')}</dt><dd><OrderStatusPill status={o.status} /></dd></div>
            <div><dt className="text-xs text-muted">{t('orders.col.total')}</dt><dd className="font-semibold" dir="ltr" style={{ textAlign: 'start' }}>{formatMoney(o.totalMinor, o.currency, lang)}</dd></div>
          </dl>
          <section>
            <h3 className="mb-2 text-sm font-semibold">{t('orders.items')}</h3>
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
              {o.items.map((i) => (
                <li key={i.id} className="p-3">
                  {i.productId ? <a href={`#/products/${i.productId}`} onClick={onClose} className="font-medium hover:text-accent" dir="auto">{i.title || i.sellerSku}</a> : <span className="font-medium" dir="auto">{i.title || i.sellerSku}</span>}
                  <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
                    <span dir="ltr">{i.sellerSku}{i.externalId ? ` · ${i.externalId}` : ''}</span>
                    <span>{t('orders.qty')}: {formatNumber(i.quantity, lang)}</span>
                    <span>{t('orders.unitPrice')}: <span dir="ltr">{formatMoney(i.unitPriceMinor, i.currency, lang)}</span></span>
                    <span>{t('orders.subtotal')}: <span dir="ltr">{formatMoney(i.unitPriceMinor * i.quantity, i.currency, lang)}</span></span>
                  </div>
                  {!i.productId && <p className="mt-1 text-xs text-warning">{t('orders.unmatched')}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Dialog>
  )
}
