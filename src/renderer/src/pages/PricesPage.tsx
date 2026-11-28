import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, FlaskConical, History, Plus, RefreshCw, Trash2, TrendingDown } from 'lucide-react'
import type { PriceCheckResult, PricePoint, PriceProgress, WatchKind, WatchRow } from '@shared/types'
import { formatMoney } from '@shared/money'
import { formatDate, formatShortDay, timeAgo } from '@shared/dates'
import { parseProductUrl } from '@shared/urls'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { useApp } from '@/state'
import { Banner, Button, Card, EmptyState, IconButton, PageHeader, ProgressBar, StatusPill } from '@/ui/core'
import { Field, Input, Select } from '@/ui/form'
import { FilterChips } from '@/ui/nav'
import { ConfirmDialog, Dialog, useToast } from '@/ui/overlay'
import { DataTable, type Column } from '@/ui/table'
import { LineChartCard, type Series } from '@/ui/chart'
import { checkTone } from './ProductEditorPage'

export function PricesPage() {
  const { t, lang } = useI18n()
  const { settings, updateSettings } = useApp()
  const toast = useToast()
  const watches = useLoad(() => api.prices.watches(), [])
  const [progress, setProgress] = useState<PriceProgress | null>(null)
  const [adding, setAdding] = useState(false)
  const [historyFor, setHistoryFor] = useState<string | null>(null) // product id
  const [removing, setRemoving] = useState<WatchRow | null>(null)

  useEffect(() => {
    void api.prices.progress().then(setProgress)
    const off1 = api.on('prices:progress', (p) => setProgress(p as PriceProgress))
    const off2 = api.on('prices:done', () => watches.reload())
    return () => { off1(); off2() }
  }, [watches.reload])

  const running = !!progress && progress.queued > 0 && progress.done < progress.queued
  const money = (m: number | null, c: string | null) => formatMoney(m, c ?? 'EGP', lang)

  const columns: Column<WatchRow>[] = [
    { key: 'product', header: t('prices.col.product'), cell: (w) => <a href={`#/products/${w.productId}?tab=prices`} className="block max-w-[200px] truncate font-semibold hover:text-accent" dir="auto">{w.productName}</a> },
    {
      key: 'page', header: t('prices.col.page'), cell: (w) => (
        <div className="max-w-[200px]">
          <p className="truncate text-sm font-medium" dir="auto">{w.label || parseProductUrl(w.url)?.host.replace('www.', '')} · {t(`prices.kind.${w.kind}`)}</p>
          <p className="truncate text-xs text-muted" dir="ltr">{w.url.replace(/^https:\/\/(www\.)?/, '')}</p>
        </div>
      )
    },
    {
      key: 'price', header: t('prices.col.price'), numeric: true, cell: (w) => {
        const d = w.lastPriceMinor !== null && w.previousPriceMinor !== null ? w.lastPriceMinor - w.previousPriceMinor : 0
        return (
          <div className="whitespace-nowrap">
            <span className="block font-semibold" dir="ltr">{money(w.lastPriceMinor, w.lastCurrency)}</span>
            {d !== 0 && <span className={d < 0 ? 'block text-xs text-success' : 'block text-xs text-danger'} dir="ltr" title={t('prices.col.change')}>{d > 0 ? '▲ +' : '▼ −'}{money(Math.abs(d), w.lastCurrency)}</span>}
          </div>
        )
      }
    },
    {
      key: 'vs', header: t('prices.col.vsYou'), cell: (w) => {
        if (w.kind === 'own' || w.lastPriceMinor === null || w.ownPriceMinor === null) return <span className="text-muted">—</span>
        const d = w.lastPriceMinor - w.ownPriceMinor
        if (d === 0) return <span className="text-sm">{t('prices.same')}</span>
        return d < 0 ? <StatusPill tone="danger" icon>{t('prices.cheaper', { amount: money(-d, w.lastCurrency) })}</StatusPill> : <span className="text-sm text-muted">{t('prices.pricier', { amount: money(d, w.lastCurrency) })}</span>
      }
    },
    {
      key: 'status', header: t('prices.col.status'), cell: (w) => (
        <div title={w.lastError || undefined}>
          <StatusPill tone={w.enabled ? checkTone(w.lastStatus) : 'neutral'}>{w.lastStatus ? t(`checkStatus.${w.lastStatus}`) : t('prices.never')}</StatusPill>
          <span className="mt-0.5 block whitespace-nowrap text-xs text-muted" title={w.lastCheckedAt ? formatDate(w.lastCheckedAt, lang, true) : undefined}>{w.lastCheckedAt ? timeAgo(w.lastCheckedAt, lang) : ''}</span>
        </div>
      )
    },
    {
      key: 'actions', header: <span className="sr-only">{t('products.col.actions')}</span>, cell: (w) => (
        <div className="flex justify-end gap-1">
          <IconButton size="sm" label={t('prices.history')} icon={<History className="h-4 w-4" />} onClick={() => setHistoryFor(w.productId)} />
          <IconButton size="sm" label={t('common.refresh')} icon={<RefreshCw className="h-4 w-4" />} disabled={!w.enabled} onClick={async () => { await api.prices.check(w.id) }} />
          <IconButton size="sm" label={t('common.open')} icon={<ExternalLink className="h-4 w-4" />} onClick={() => void api.app.openExternal(w.url)} />
          {w.kind === 'competitor' && <IconButton size="sm" label={t('common.remove')} icon={<Trash2 className="h-4 w-4" />} onClick={() => setRemoving(w)} />}
        </div>
      )
    }
  ]

  return (
    <div>
      <PageHeader
        title={t('prices.title')}
        subtitle={t('prices.subtitle')}
        actions={
          <>
            <Select aria-label={t('prices.schedule')} value={settings.priceCheckHours} onChange={(e) => void updateSettings({ priceCheckHours: Number(e.target.value) as 0 | 6 | 12 | 24 })} className="w-52">
              <option value={0}>{t('prices.scheduleOff')}</option>
              {[6, 12, 24].map((h) => <option key={h} value={h}>{t('prices.scheduleEvery', { n: h })}</option>)}
            </Select>
            <Button icon={<RefreshCw className="h-4 w-4" />} disabled={running || !watches.data?.some((w) => w.enabled)} onClick={async () => { const r = await api.prices.check(); if (r.ok && r.data.queued === 0) toast(t('prices.never'), 'info') }}>{t('prices.checkAll')}</Button>
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>{t('prices.add')}</Button>
          </>
        }
      />
      <div className="mb-5 space-y-3">
        {running && progress && <Card className="py-4"><ProgressBar value={progress.done} max={progress.queued} label={t('prices.checking', { done: progress.done, total: progress.queued })} /></Card>}
        {progress?.pausedHosts.map((p) => <Banner key={p.host} tone="warning">{t('prices.paused', { host: p.host, time: formatDate(p.until, lang, true) })}</Banner>)}
        <Banner tone="info">{t('prices.politeNote')}</Banner>
        <details className="rounded-md border border-border bg-surface px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">{t('common.more')}</summary>
          <p className="mt-2 text-muted">{t('prices.tosNote')}</p>
        </details>
      </div>
      <Card className="p-0">
        <div className="px-2 py-2">
          <DataTable
            caption={t('prices.title')}
            columns={columns}
            rows={watches.data ?? []}
            rowKey={(w) => w.id}
            loading={watches.loading && !!watches.data}
            empty={<EmptyState icon={<TrendingDown className="h-6 w-6" />} title={t('prices.emptyTitle')} body={t('prices.emptyBody')} action={<Button variant="primary" onClick={() => setAdding(true)}>{t('prices.add')}</Button>} />}
          />
        </div>
      </Card>
      <AddWatchDialog open={adding} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); watches.reload() }} />
      <HistoryDialog productId={historyFor} watches={(watches.data ?? []).filter((w) => w.productId === historyFor)} onClose={() => setHistoryFor(null)} />
      <ConfirmDialog open={!!removing} title={t('prices.removeTitle')} body={t('prices.removeBody')} confirmLabel={t('common.remove')} cancelLabel={t('common.cancel')} onCancel={() => setRemoving(null)}
        onConfirm={async () => { if (removing) await api.prices.removeWatch(removing.id); setRemoving(null); watches.reload() }} />
    </div>
  )
}

function AddWatchDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const { t, lang } = useI18n()
  const products = useLoad(() => (open ? api.products.list({ pageSize: 200, sort: 'name' }) : Promise.resolve({ rows: [], total: 0 })), [open], { live: false })
  const [productId, setProductId] = useState('')
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [kind, setKind] = useState<WatchKind>('competitor')
  const [error, setError] = useState<string | null>(null)
  const [test, setTest] = useState<PriceCheckResult | null>(null)
  const [busy, setBusy] = useState<'test' | 'add' | null>(null)
  useEffect(() => { if (open) { setUrl(''); setLabel(''); setError(null); setTest(null) } }, [open])
  useEffect(() => { if (!productId && products.data?.rows[0]) setProductId(products.data.rows[0].id) }, [products.data, productId])

  const add = async () => {
    setBusy('add')
    setError(null)
    const r = await api.prices.addWatch({ productId, url, kind, label })
    setBusy(null)
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    onAdded()
  }
  return (
    <Dialog open={open} onClose={onClose} title={t('prices.addTitle')} closeLabel={t('common.close')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" onClick={add} loading={busy === 'add'} disabled={!url || !productId}>{t('common.add')}</Button></>}>
      <div className="space-y-4">
        <Field label={t('prices.product')}>
          <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.data?.rows.map((p) => <option key={p.id} value={p.id}>{(lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr)} · {p.sku}</option>)}
          </Select>
        </Field>
        <div>
          <p className="mb-2 text-sm font-semibold">{t('prices.kindLabel')}</p>
          <FilterChips label={t('prices.kindLabel')} value={kind} onChange={setKind} options={[{ value: 'competitor', label: t('prices.kind.competitor') }, { value: 'own', label: t('prices.kind.own') }]} />
        </div>
        <Field label={t('prices.url')} hint={t('prices.urlHint')}><Input dir="ltr" type="url" value={url} onChange={(e) => { setUrl(e.target.value.trim()); setTest(null) }} placeholder="https://www.amazon.eg/dp/…" /></Field>
        <Field label={t('prices.label')} hint={t('prices.labelHint')}><Input dir="auto" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} /></Field>
        <Button size="sm" icon={<FlaskConical className="h-4 w-4" />} disabled={!url} loading={busy === 'test'} onClick={async () => {
          setBusy('test'); setTest(null); setError(null)
          const r = await api.prices.testUrl(url)
          setBusy(null)
          if (r.ok) setTest(r.data)
          else setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
        }}>{busy === 'test' ? t('prices.testing') : t('prices.test')}</Button>
        {test && (
          <Banner tone={test.status === 'ok' ? 'info' : 'warning'}>
            {test.status === 'ok' ? t('prices.testFound', { price: formatMoney(test.priceMinor, test.currency ?? 'EGP', lang) }) : t('prices.testNone', { status: t(`checkStatus.${test.status}`) })}
            {test.title && <span className="mt-1 block text-xs" dir="auto">{test.title}</span>}
          </Banner>
        )}
        {error && <Banner tone="danger">{error}</Banner>}
      </div>
    </Dialog>
  )
}

function HistoryDialog({ productId, watches, onClose }: { productId: string | null; watches: WatchRow[]; onClose: () => void }) {
  const { t, lang } = useI18n()
  const ordered = useMemo(() => [...watches].sort((a, b) => (a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind === 'own' ? -1 : 1)).slice(0, 5), [watches])
  const hist = useLoad(async () => (productId ? Promise.all(ordered.map((w) => api.prices.history(w.id, 90))) : []), [productId, ordered.map((w) => w.id).join(',')], { live: false })
  const { data, series } = useMemo(() => {
    const byDay = new Map<string, Record<string, number | string | null>>()
    ;(productId ? hist.data ?? [] : []).forEach((points: PricePoint[], i) => {
      const w = ordered[i]
      if (!w) return // history from a previous product, still loading the new one
      for (const p of points) {
        if (p.status !== 'ok' || p.priceMinor === null) continue
        const day = p.checkedAt.slice(0, 10)
        const row = byDay.get(day) ?? { date: day }
        row[w.id] = p.priceMinor // last check of the day wins
        byDay.set(day, row)
      }
    })
    let slot = 1
    const series: Series[] = ordered.map((w) => ({ key: w.id, name: w.kind === 'own' ? t('prices.kind.own') : w.label || `${t('prices.kind.competitor')} ${slot}`, slot: (w.kind === 'own' ? 1 : Math.min(5, ++slot)) as Series['slot'] }))
    return { data: [...byDay.values()].sort((a, b) => String(a.date).localeCompare(String(b.date))), series }
  }, [hist.data, ordered, t, productId])
  const currency = watches.find((w) => w.lastCurrency)?.lastCurrency ?? 'EGP'
  return (
    <Dialog open={!!productId} onClose={onClose} size="lg" title={`${t('prices.history')} · ${watches[0]?.productName ?? ''}`} closeLabel={t('common.close')}>
      <LineChartCard
        title={t('prices.history')}
        caption={t('prices.historyCaption')}
        xKey="date"
        data={data}
        series={series}
        formatX={(x) => formatShortDay(x, lang)}
        formatValue={(v) => formatMoney(v, currency, lang)}
        emptyText={t('prices.historyEmpty')}
        labels={{ chart: t('common.chart'), table: t('common.table'), legend: t('chart.legend'), date: t('chart.date') }}
      />
    </Dialog>
  )
}
