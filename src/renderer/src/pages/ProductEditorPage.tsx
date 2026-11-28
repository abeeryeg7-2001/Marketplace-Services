import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ExternalLink, FlaskConical, Plus, RefreshCw, Save, Trash2 } from 'lucide-react'
import type { CheckStatus, Currency, FieldErrorInfo, Fulfilment, ListingStatus, PriceCheckResult, ProductDetail, ProductInput, Store, Watch } from '@shared/types'
import { formatMoney, parseMoneyInput } from '@shared/money'
import { timeAgo } from '@shared/dates'
import { expectedHost } from '@shared/urls'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate, useRoute } from '@/lib/router'
import { useApp, useStores } from '@/state'
import { Banner, Button, Card, IconButton, MarketDot, PageHeader, Spinner, StatusPill, cn } from '@/ui/core'
import { Field, Input, Select, Textarea, Toggle } from '@/ui/form'
import { TabPanel, Tabs } from '@/ui/nav'
import { ConfirmDialog, useToast } from '@/ui/overlay'

interface ListingForm {
  id?: string
  on: boolean
  externalId: string
  sellerSku: string
  url: string
  price: string
  quantity: string
  fulfilment: Fulfilment
  status: ListingStatus
  issueNote: string
  watchOwn: boolean
}
interface Form {
  sku: string
  nameAr: string
  nameEn: string
  brand: string
  category: string
  cost: string
  costCurrency: Currency
  lowStock: string
  notes: string
  listings: Record<string, ListingForm>
}

const minorToText = (m: number | null | undefined) => (m === null || m === undefined ? '' : (m / 100).toFixed(2).replace(/\.00$/, ''))
const emptyListing = (): ListingForm => ({ on: false, externalId: '', sellerSku: '', url: '', price: '', quantity: '0', fulfilment: 'merchant', status: 'active', issueNote: '', watchOwn: false })

function toForm(p: ProductDetail | null, stores: Store[]): Form {
  const listings: Record<string, ListingForm> = {}
  for (const s of stores) {
    const l = p?.listings.find((x) => x.storeId === s.id)
    const own = p?.watches.find((w) => w.kind === 'own' && w.listingId === l?.id)
    listings[s.id] = l
      ? { id: l.id, on: true, externalId: l.externalId, sellerSku: l.sellerSku, url: l.url, price: minorToText(l.priceMinor), quantity: String(l.quantity), fulfilment: l.fulfilment, status: l.status, issueNote: l.issueNote, watchOwn: !!own }
      : emptyListing()
  }
  return {
    sku: p?.sku ?? '', nameAr: p?.nameAr ?? '', nameEn: p?.nameEn ?? '', brand: p?.brand ?? '', category: p?.category ?? '',
    cost: minorToText(p?.costMinor ?? null), costCurrency: p?.costCurrency ?? stores[0]?.currency ?? 'EGP', lowStock: p?.lowStockThreshold === null || p?.lowStockThreshold === undefined ? '' : String(p.lowStockThreshold), notes: p?.notes ?? '', listings
  }
}

export function ProductEditorPage({ id }: { id: string | null }) {
  const { t, lang } = useI18n()
  const { settings, stores } = useApp()
  const { label } = useStores()
  const toast = useToast()
  const route = useRoute()
  const [tab, setTab] = useState<'details' | 'stores' | 'prices'>((route.query.get('tab') as 'prices') || 'details')
  const product = useLoad(() => (id ? api.products.get(id) : Promise.resolve(null)), [id], { live: false })
  const visibleStores = useMemo(() => stores.filter((s) => s.enabled || product.data?.listings.some((l) => l.storeId === s.id)), [stores, product.data])
  const [form, setForm] = useState<Form | null>(null)
  const [initial, setInitial] = useState('')
  const [errors, setErrors] = useState<FieldErrorInfo[]>([])
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (product.loading) return
    const f = toForm(product.data, visibleStores)
    setForm(f)
    setInitial(JSON.stringify(f))
    setErrors([])
  }, [product.data, product.loading]) // eslint-disable-line react-hooks/exhaustive-deps

  if (id && !product.loading && !product.data) return <Banner tone="danger">{t('common.unknownError', { detail: '404' })}</Banner>
  if (!form) return <div className="py-20 text-center"><Spinner label={t('common.loading')} /></div>

  const dirty = JSON.stringify(form) !== initial
  const err = (field: string) => {
    const e = errors.find((x) => x.field === field)
    return e ? t(e.code, e.params) : null
  }
  const set = (patch: Partial<Form>) => setForm({ ...form, ...patch })
  const setL = (storeId: string, patch: Partial<ListingForm>) => setForm({ ...form, listings: { ...form.listings, [storeId]: { ...form.listings[storeId], ...patch } } })

  const save = async () => {
    const local: FieldErrorInfo[] = []
    const cost = form.cost.trim() ? parseMoneyInput(form.cost) : 0
    if (cost === null || cost < 0) local.push({ field: 'cost', code: 'editor.errors.price' })
    const lowStock = form.lowStock.trim() === '' ? null : Number(form.lowStock)
    if (lowStock !== null && (!Number.isInteger(lowStock) || lowStock < 0)) local.push({ field: 'lowStock', code: 'editor.errors.number' })
    const listings: ProductInput['listings'] = []
    for (const s of visibleStores) {
      const l = form.listings[s.id]
      if (!l?.on) continue
      const price = l.price.trim() ? parseMoneyInput(l.price) : null
      if (l.price.trim() && (price === null || price < 0)) local.push({ field: `listings.${s.id}.price`, code: 'editor.errors.price' })
      const qty = Number(l.quantity || '0')
      if (!Number.isInteger(qty) || qty < 0) local.push({ field: `listings.${s.id}.quantity`, code: 'editor.errors.number' })
      listings.push({ id: l.id, storeId: s.id, externalId: l.externalId, sellerSku: l.sellerSku, url: l.url, priceMinor: price, currency: s.currency, quantity: qty, fulfilment: l.fulfilment, status: l.status, issueNote: l.issueNote, watchOwn: l.watchOwn && !!l.url.trim() })
    }
    if (local.length) {
      setErrors(local)
      return
    }
    setSaving(true)
    const res = await api.products.save({ id: id ?? undefined, sku: form.sku, nameAr: form.nameAr, nameEn: form.nameEn, brand: form.brand, category: form.category, costMinor: cost ?? 0, costCurrency: form.costCurrency, lowStockThreshold: lowStock, notes: form.notes, listings })
    setSaving(false)
    if (!res.ok) {
      setErrors(res.fields ?? [])
      if (res.fields?.some((f) => f.field.startsWith('listings.'))) setTab('stores')
      else if (res.fields?.length) setTab('details')
      if (!res.fields) toast(t('common.unknownError', { detail: res.error }), 'error')
      return
    }
    toast(t('editor.saved'))
    setErrors([])
    if (!id) navigate(`/products/${res.data.id}`)
    else product.reload()
  }

  const title = id ? t('editor.editTitle') : t('editor.newTitle')
  const nameShown = lang === 'ar' ? form.nameAr || form.nameEn : form.nameEn || form.nameAr

  return (
    <div>
      <PageHeader
        title={nameShown || title}
        subtitle={nameShown ? title : undefined}
        actions={
          <>
            <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />} onClick={() => navigate('/products')}>{t('common.back')}</Button>
            {id && <Button variant="outline" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>{t('common.delete')}</Button>}
            <Button variant="primary" icon={<Save className="h-4 w-4" />} loading={saving} onClick={save}>{t('common.save')}</Button>
          </>
        }
      />
      {dirty && <p className="mb-3 text-sm text-warning" role="status">{t('editor.unsaved')}</p>}
      {errors.length > 0 && <div className="mb-4"><Banner tone="danger">{errors.map((e) => t(e.code, e.params)).filter((v, i, a) => a.indexOf(v) === i).join(' ')}</Banner></div>}
      <Card>
        <Tabs idBase="editor" label={title} value={tab} onChange={setTab} tabs={[
          { value: 'details', label: t('editor.tabs.details') },
          { value: 'stores', label: t('editor.tabs.stores') },
          ...(id ? [{ value: 'prices' as const, label: t('editor.tabs.prices') }] : [])
        ]} />
        {tab === 'details' && (
          <TabPanel idBase="editor" value="details">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label={t('editor.nameAr')} hint={t('editor.nameHint')} error={err('name')}><Input dir="rtl" lang="ar" value={form.nameAr} onChange={(e) => set({ nameAr: e.target.value })} maxLength={300} /></Field>
              <Field label={t('editor.nameEn')} error={err('name')}><Input dir="ltr" lang="en" value={form.nameEn} onChange={(e) => set({ nameEn: e.target.value })} maxLength={300} /></Field>
              <Field label={t('editor.sku')} hint={t('editor.skuHint')} error={err('sku')}><Input dir="ltr" value={form.sku} onChange={(e) => set({ sku: e.target.value })} maxLength={80} /></Field>
              <Field label={t('editor.brand')} optionalLabel={t('common.optional')}><Input dir="auto" value={form.brand} onChange={(e) => set({ brand: e.target.value })} maxLength={120} /></Field>
              <Field label={t('editor.category')} optionalLabel={t('common.optional')}><Input dir="auto" value={form.category} onChange={(e) => set({ category: e.target.value })} maxLength={120} /></Field>
              <div className="grid grid-cols-[1fr_120px] gap-2">
                <Field label={t('editor.cost')} hint={t('editor.costHint')} error={err('cost')}><Input dir="ltr" inputMode="decimal" value={form.cost} onChange={(e) => set({ cost: e.target.value })} placeholder="0.00" /></Field>
                <Field label={"\u00a0"}><Select aria-label={t('editor.cost')} value={form.costCurrency} onChange={(e) => set({ costCurrency: e.target.value as Currency })}>{['EGP', 'SAR', 'AED'].map((c) => <option key={c}>{c}</option>)}</Select></Field>
              </div>
              <Field label={t('editor.lowStock')} hint={t('editor.lowStockHint', { n: settings.defaultLowStock })} error={err('lowStock')} optionalLabel={t('common.optional')}><Input dir="ltr" inputMode="numeric" value={form.lowStock} onChange={(e) => set({ lowStock: e.target.value.replace(/[^\d٠-٩]/g, '') })} placeholder={String(settings.defaultLowStock)} /></Field>
              <Field label={t('editor.notes')} className="md:col-span-2" optionalLabel={t('common.optional')}><Textarea dir="auto" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={2000} /></Field>
            </div>
          </TabPanel>
        )}
        {tab === 'stores' && (
          <TabPanel idBase="editor" value="stores">
            <div className="space-y-4">
              {visibleStores.map((s) => {
                const l = form.listings[s.id] ?? emptyListing()
                const e = (f: string) => err(`listings.${s.id}.${f}`)
                return (
                  <section key={s.id} className={cn('rounded-lg border p-4 transition-colors', l.on ? 'border-highlight/30 bg-highlight/[0.03]' : 'border-dashed border-border')} aria-labelledby={`st-${s.id}`}>
                    <div className="flex items-center gap-2">
                      <MarketDot marketplace={s.marketplace} />
                      <h3 id={`st-${s.id}`} className="flex-1 text-md font-semibold">{label(s.id)}</h3>
                      <div className="w-56"><Toggle checked={l.on} onChange={(v) => setL(s.id, { on: v })} label={t('editor.soldHere')} /></div>
                    </div>
                    {l.on && (
                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <Field label={t(`editor.externalId.${s.marketplace}`)} error={e('externalId')} optionalLabel={t('common.optional')}><Input dir="ltr" value={l.externalId} onChange={(ev) => setL(s.id, { externalId: ev.target.value.toUpperCase() })} maxLength={40} /></Field>
                        <Field label={t('editor.sellerSku')} hint={t('editor.sellerSkuHint')}><Input dir="ltr" value={l.sellerSku} onChange={(ev) => setL(s.id, { sellerSku: ev.target.value })} maxLength={80} /></Field>
                        <Field label={t('editor.fulfilment')}>
                          <Select value={l.fulfilment} onChange={(ev) => setL(s.id, { fulfilment: ev.target.value as Fulfilment })}>
                            <option value="marketplace">{t(`fulfilment.${s.marketplace}.marketplace`)} · {t('fulfilment.help.marketplace')}</option>
                            <option value="merchant">{t(`fulfilment.${s.marketplace}.merchant`)} · {t('fulfilment.help.merchant')}</option>
                          </Select>
                        </Field>
                        <Field label={`${t('editor.price')} (${s.currency})`} error={e('price')}><Input dir="ltr" inputMode="decimal" value={l.price} onChange={(ev) => setL(s.id, { price: ev.target.value })} placeholder="0.00" /></Field>
                        <Field label={t('editor.quantity')} error={e('quantity')}><Input dir="ltr" inputMode="numeric" value={l.quantity} onChange={(ev) => setL(s.id, { quantity: ev.target.value.replace(/[^\d]/g, '') })} /></Field>
                        <Field label={t('editor.status')}>
                          <Select value={l.status} onChange={(ev) => setL(s.id, { status: ev.target.value as ListingStatus })}>
                            {(['active', 'inactive', 'issue'] as const).map((x) => <option key={x} value={x}>{t(`listingStatus.${x}`)}</option>)}
                          </Select>
                        </Field>
                        <Field label={t('editor.url')} hint={`${t('editor.urlHint')} ${expectedHost(s.marketplace, s.country)}`} error={e('url')} className="md:col-span-2" optionalLabel={t('common.optional')}><Input dir="ltr" type="url" value={l.url} onChange={(ev) => setL(s.id, { url: ev.target.value.trim() })} placeholder={`https://${expectedHost(s.marketplace, s.country)}/…`} /></Field>
                        <div className="flex items-end pb-2"><Toggle checked={l.watchOwn && !!l.url} disabled={!l.url} onChange={(v) => setL(s.id, { watchOwn: v })} label={t('editor.watchOwn')} hint={t('editor.watchOwnHint')} /></div>
                        {l.status === 'issue' && <Field label={t('editor.issueNote')} className="md:col-span-3"><Input dir="auto" value={l.issueNote} onChange={(ev) => setL(s.id, { issueNote: ev.target.value })} maxLength={500} /></Field>}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </TabPanel>
        )}
        {tab === 'prices' && id && product.data && (
          <TabPanel idBase="editor" value="prices">
            <WatchesEditor product={product.data} onChanged={product.reload} />
          </TabPanel>
        )}
      </Card>
      <ConfirmDialog
        open={confirmDelete}
        title={t('products.deleteTitle', { name: nameShown })}
        body={t('products.deleteBody')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (!id) return
          await api.products.remove(id)
          toast(t('products.deleted'))
          navigate('/products')
        }}
      />
    </div>
  )
}

export function checkTone(s: CheckStatus | null): 'success' | 'warning' | 'danger' | 'neutral' {
  return s === 'ok' ? 'success' : s === 'no_price' || s === 'unavailable' ? 'warning' : s === 'blocked' || s === 'error' ? 'danger' : 'neutral'
}

function WatchesEditor({ product, onChanged }: { product: ProductDetail; onChanged: () => void }) {
  const { t, lang } = useI18n()
  const toast = useToast()
  const [url, setUrl] = useState('')
  const [labelText, setLabelText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const [test, setTest] = useState<PriceCheckResult | null>(null)
  const [adding, setAdding] = useState(false)

  const runTest = async () => {
    setTesting(true)
    setTest(null)
    setError(null)
    const r = await api.prices.testUrl(url)
    setTesting(false)
    if (r.ok) setTest(r.data)
    else setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
  }
  const add = async () => {
    setAdding(true)
    setError(null)
    const r = await api.prices.addWatch({ productId: product.id, url, kind: 'competitor', label: labelText })
    setAdding(false)
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    setUrl('')
    setLabelText('')
    setTest(null)
    toast(t('common.saved'))
    onChanged()
  }

  const row = (w: Watch) => (
    <li key={w.id} className="flex flex-wrap items-center gap-3 py-3">
      <StatusPill tone={w.kind === 'own' ? 'accent' : 'neutral'}>{t(`prices.kind.${w.kind}`)}</StatusPill>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-medium" dir="auto">{w.label || new URL(w.url).hostname}</p>
        <p className="truncate text-xs text-muted" dir="ltr">{w.url}</p>
      </div>
      <span className="text-base font-semibold" dir="ltr">{w.lastPriceMinor !== null ? formatMoney(w.lastPriceMinor, w.lastCurrency ?? 'EGP', lang) : '—'}</span>
      <StatusPill tone={checkTone(w.lastStatus)}>{w.lastStatus ? t(`checkStatus.${w.lastStatus}`) : t('prices.never')}</StatusPill>
      <span className="w-28 text-xs text-muted">{w.lastCheckedAt ? timeAgo(w.lastCheckedAt, lang) : ''}</span>
      <IconButton size="sm" label={t('common.open')} icon={<ExternalLink className="h-4 w-4" />} onClick={() => void api.app.openExternal(w.url)} />
      <IconButton size="sm" label={t('common.refresh')} icon={<RefreshCw className="h-4 w-4" />} disabled={!w.enabled} onClick={async () => { await api.prices.check(w.id); toast(t('prices.checking', { done: 0, total: 1 }), 'info') }} />
      {w.kind === 'competitor' && <IconButton size="sm" label={t('common.remove')} icon={<Trash2 className="h-4 w-4" />} onClick={async () => { await api.prices.removeWatch(w.id); onChanged() }} />}
    </li>
  )

  return (
    <div className="space-y-5">
      <Banner tone="info">{t('editor.competitorsHint')}</Banner>
      {product.watches.length > 0 && <ul className="divide-y divide-border">{product.watches.map(row)}</ul>}
      <section aria-labelledby="add-comp" className="rounded-lg border border-border bg-surface/50 p-4">
        <h3 id="add-comp" className="mb-3 text-md font-semibold">{t('editor.addCompetitor')}</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[2fr_1fr]">
          <Field label={t('editor.competitorUrl')} hint={t('prices.urlHint')}><Input dir="ltr" type="url" value={url} onChange={(e) => { setUrl(e.target.value.trim()); setTest(null) }} placeholder="https://www.amazon.eg/dp/…" /></Field>
          <Field label={t('editor.competitorLabel')}><Input dir="auto" value={labelText} onChange={(e) => setLabelText(e.target.value)} maxLength={80} /></Field>
        </div>
        {error && <div className="mt-3"><Banner tone="danger">{error}</Banner></div>}
        {test && (
          <div className="mt-3">
            <Banner tone={test.status === 'ok' ? 'info' : 'warning'}>
              {test.status === 'ok' ? t('prices.testFound', { price: formatMoney(test.priceMinor, test.currency ?? 'EGP', lang) }) : t('prices.testNone', { status: t(`checkStatus.${test.status}`) })}
              {test.title && <span className="mt-1 block text-xs text-muted" dir="auto">{test.title}</span>}
            </Banner>
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <Button icon={<FlaskConical className="h-4 w-4" />} disabled={!url} loading={testing} onClick={runTest}>{testing ? t('prices.testing') : t('prices.test')}</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} disabled={!url} loading={adding} onClick={add}>{t('common.add')}</Button>
        </div>
      </section>
    </div>
  )
}
