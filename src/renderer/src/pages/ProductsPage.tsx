import { useEffect, useState } from 'react'
import { AlertTriangle, Boxes, Calculator, CheckCircle2, PackageX, PenLine, Plus, TrendingDown, Trash2 } from 'lucide-react'
import type { ProductQuery, ProductRow } from '@shared/types'
import { formatMoney, formatNumber } from '@shared/money'
import { useI18n } from '@/i18n'
import { api, useDebounced, useLoad } from '@/lib/api'
import { navigate, useRoute } from '@/lib/router'
import { useStores } from '@/state'
import { Banner, Button, Card, EmptyState, IconButton, MarketDot, PageHeader, StatTile, StatusPill } from '@/ui/core'
import { SearchBar, Select } from '@/ui/form'
import { ConfirmDialog, useToast } from '@/ui/overlay'
import { DataTable, Pagination, type Column } from '@/ui/table'
import { ListingStatusPill } from './common'

const PAGE = 25

export function ProductsPage() {
  const { t, lang } = useI18n()
  const { enabled, label, byId } = useStores()
  const route = useRoute()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [storeId, setStoreId] = useState('')
  const [status, setStatus] = useState<NonNullable<ProductQuery['status']>>('all')
  const [stock, setStock] = useState<NonNullable<ProductQuery['stock']>>((route.query.get('stock') as 'low' | 'out') || 'all')
  const [page, setPage] = useState(1)
  const [toDelete, setToDelete] = useState<ProductRow | null>(null)
  const [busy, setBusy] = useState(false)
  const dq = useDebounced(q)
  useEffect(() => setPage(1), [dq, storeId, status, stock])

  const list = useLoad(() => api.products.list({ q: dq, storeId: storeId || undefined, status, stock, page, pageSize: PAGE }), [dq, storeId, status, stock, page])
  const stats = useLoad(() => api.products.stats(storeId || undefined), [storeId])
  const filtered = !!(dq || status !== 'all' || stock !== 'all')
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE))
  const name = (r: ProductRow) => (lang === 'ar' ? r.nameAr || r.nameEn : r.nameEn || r.nameAr)

  const columns: Column<ProductRow>[] = [
    {
      key: 'product',
      header: t('products.col.product'),
      cell: (r) => (
        <div className="min-w-[200px] max-w-[300px]">
          <a href={`#/products/${r.id}`} className="block truncate font-semibold text-text hover:text-accent" dir="auto" title={name(r)}>{name(r)}</a>
          <span className="mt-0.5 block text-xs text-muted">
            <bdi dir="ltr">{['SKU ' + r.sku, ...r.listings.map((l) => l.externalId).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 2)].join(' · ')}</bdi>
          </span>
        </div>
      )
    },
    {
      key: 'stores',
      header: `${t('products.col.price')} · ${t('products.col.stock')}`,
      cell: (r) =>
        r.listings.length === 0 ? (
          <span className="text-sm text-muted">{t('products.noListing')}</span>
        ) : (
          <ul className="space-y-1">
            {r.listings.filter((l) => !storeId || l.storeId === storeId).map((l) => {
              const s = byId(l.storeId)
              return (
                <li key={l.id} className="flex items-center gap-2 text-sm">
                  {s && <MarketDot marketplace={s.marketplace} />}
                  <span className="w-20 truncate text-muted" title={label(l.storeId)}>{label(l.storeId)}</span>
                  <span className="w-24 whitespace-nowrap font-semibold" dir="ltr" style={{ textAlign: 'end' }}>{formatMoney(l.priceMinor, l.currency, lang)}</span>
                  <span className={l.quantity === 0 ? 'whitespace-nowrap font-semibold text-danger' : 'whitespace-nowrap text-text'}>{t('products.qty', { n: formatNumber(l.quantity, lang) })}</span>
                  <span className="text-xs text-muted">{t(`fulfilment.${s?.marketplace ?? 'amazon'}.${l.fulfilment}`)}</span>
                </li>
              )
            })}
          </ul>
        )
    },
    {
      key: 'status',
      header: t('products.col.status'),
      cell: (r) => (
        <div className="flex flex-col items-start gap-1">
          {r.outOfStock ? <StatusPill tone="danger" icon>{t('products.stats.out')}</StatusPill> : r.lowStock ? <StatusPill tone="warning" icon>{t('products.stats.low')}</StatusPill> : null}
          {r.listings.some((l) => l.status === 'issue') ? <ListingStatusPill status="issue" /> : r.listings.length > 0 && r.listings.every((l) => l.status === 'inactive') ? <ListingStatusPill status="inactive" /> : r.listings.length > 0 && !r.outOfStock && !r.lowStock ? <ListingStatusPill status="active" /> : null}
        </div>
      )
    },
    {
      key: 'competitor',
      header: t('products.col.competitor'),
      cell: (r) => (r.bestCompetitor ? <span className="text-sm font-semibold" dir="ltr">{formatMoney(r.bestCompetitor.priceMinor, r.bestCompetitor.currency, lang)}</span> : <span className="text-sm text-muted">{r.watchCount ? t('products.watches', { n: r.watchCount }) : '—'}</span>)
    },
    {
      key: 'actions',
      header: <span className="sr-only">{t('products.col.actions')}</span>,
      cell: (r) => (
        <div className="flex justify-end gap-0.5">
          <IconButton size="sm" label={t('products.write')} icon={<PenLine className="h-4 w-4" />} onClick={() => navigate(`/writer?product=${r.id}`)} />
          <IconButton size="sm" label={t('products.calc')} icon={<Calculator className="h-4 w-4" />} onClick={() => navigate(`/calculator?product=${r.id}`)} />
          <IconButton size="sm" label={t('nav.prices')} icon={<TrendingDown className="h-4 w-4" />} onClick={() => navigate(`/products/${r.id}?tab=prices`)} />
          <IconButton size="sm" label={t('common.delete')} icon={<Trash2 className="h-4 w-4" />} onClick={() => setToDelete(r)} />
        </div>
      )
    }
  ]

  const st = stats.data
  return (
    <div>
      <PageHeader title={t('products.title')} subtitle={t('products.subtitle')} actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => navigate('/products/new')}>{t('products.new')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile loading={stats.loading} label={t('products.stats.total')} value={st ? formatNumber(st.total, lang) : '…'} icon={<Boxes className="h-4 w-4" />} tone="accent" />
        <StatTile loading={stats.loading} label={t('products.stats.active')} value={st ? formatNumber(st.active, lang) : '…'} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <StatTile loading={stats.loading} label={t('products.stats.issues')} value={st ? formatNumber(st.withIssues, lang) : '…'} icon={<AlertTriangle className="h-4 w-4" />} tone="warning" />
        <StatTile loading={stats.loading} label={t('products.stats.out')} value={st ? formatNumber(st.outOfStock, lang) : '…'} hint={st && st.lowStock ? `${t('products.stats.low')}: ${formatNumber(st.lowStock, lang)}` : undefined} icon={<PackageX className="h-4 w-4" />} tone="danger" />
      </div>
      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
          <SearchBar value={q} onChange={setQ} label={t('products.searchLabel')} placeholder={t('products.searchPlaceholder')} clearLabel={t('common.clear')} />
          {enabled.length > 1 && (
            <Select aria-label={t('products.filter.store')} value={storeId} onChange={(e) => setStoreId(e.target.value)} className="w-44">
              <option value="">{t('dashboard.allStores')}</option>
              {enabled.map((s) => <option key={s.id} value={s.id}>{label(s.id)}</option>)}
            </Select>
          )}
          <Select aria-label={t('products.filter.status')} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-40">
            <option value="all">{t('products.filter.anyStatus')}</option>
            <option value="active">{t('listingStatus.active')}</option>
            <option value="issue">{t('listingStatus.issue')}</option>
            <option value="inactive">{t('listingStatus.inactive')}</option>
          </Select>
          <Select aria-label={t('products.filter.stock')} value={stock} onChange={(e) => setStock(e.target.value as typeof stock)} className="w-40">
            <option value="all">{t('products.filter.anyStock')}</option>
            <option value="low">{t('products.filter.low')}</option>
            <option value="out">{t('products.filter.out')}</option>
          </Select>
        </div>
        {list.error && <div className="p-4"><Banner tone="danger">{t('common.unknownError', { detail: list.error })}</Banner></div>}
        <div className="px-2 pb-2">
          <DataTable
            caption={t('products.title')}
            columns={columns}
            rows={list.data?.rows ?? []}
            rowKey={(r) => r.id}
            loading={list.loading && !!list.data}
            empty={
              filtered ? (
                <EmptyState title={t('products.noResultsTitle')} body={t('products.noResultsBody')} action={<Button onClick={() => { setQ(''); setStatus('all'); setStock('all') }}>{t('common.clear')}</Button>} />
              ) : (
                <EmptyState icon={<Boxes className="h-6 w-6" />} title={t('products.emptyTitle')} body={t('products.emptyBody')} action={<div className="flex gap-2"><Button variant="primary" onClick={() => navigate('/products/new')}>{t('products.new')}</Button><Button onClick={() => navigate('/import')}>{t('nav.import')}</Button></div>} />
              )
            }
          />
        </div>
      </Card>
      {list.data && list.data.total > 0 && (
        <div className="flex items-center justify-between">
          <p className="mt-4 text-sm text-muted">{t('common.results', { n: formatNumber(list.data.total, lang) })}</p>
          <Pagination page={page} pages={pages} onPage={setPage} label={t('common.page', { page, pages })} prevLabel={t('common.prev')} nextLabel={t('common.next')} />
        </div>
      )}
      <ConfirmDialog
        open={!!toDelete}
        title={toDelete ? t('products.deleteTitle', { name: name(toDelete) }) : ''}
        body={t('products.deleteBody')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        busy={busy}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return
          setBusy(true)
          const r = await api.products.remove(toDelete.id)
          setBusy(false)
          setToDelete(null)
          if (r.ok) toast(t('products.deleted'))
          else toast(t('common.unknownError', { detail: r.error }), 'error')
          list.reload()
          stats.reload()
        }}
      />
    </div>
  )
}
