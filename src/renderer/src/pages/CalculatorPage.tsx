import { useEffect, useMemo, useState } from 'react'
import { Settings2 } from 'lucide-react'
import type { FeeProfile } from '@shared/types'
import { formatMoney, formatPercent, parseMoneyInput } from '@shared/money'
import { computeProfit } from '@shared/profit'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate, useRoute } from '@/lib/router'
import { useStores } from '@/state'
import { Banner, Button, Card, CardTitle, MarketDot, PageHeader, cn } from '@/ui/core'
import { Field, Input, Select } from '@/ui/form'
import { FilterChips } from '@/ui/nav'

const minorToText = (m: number | null | undefined) => (m === null || m === undefined ? '' : (m / 100).toFixed(2).replace(/\.00$/, ''))

export function CalculatorPage() {
  const { t, lang } = useI18n()
  const { enabled, label, byId } = useStores()
  const route = useRoute()
  const fees = useLoad(() => api.fees.list(), [])
  const products = useLoad(() => api.products.list({ pageSize: 200, sort: 'name' }), [], { live: false })
  const [storeId, setStoreId] = useState(enabled[0]?.id ?? '')
  const [profileId, setProfileId] = useState('')
  const [productId, setProductId] = useState(route.query.get('product') ?? '')
  const [v, setV] = useState({ price: '', cost: '', shipping: '', ads: '', other: '' })
  const store = byId(storeId)
  const profiles = (fees.data ?? []).filter((f) => f.storeId === storeId)
  const profile: FeeProfile | undefined = profiles.find((p) => p.id === profileId) ?? profiles.find((p) => p.isDefault) ?? profiles[0]
  const product = products.data?.rows.find((p) => p.id === productId)

  useEffect(() => setProfileId(''), [storeId])
  useEffect(() => {
    if (!product) return
    const l = product.listings.find((x) => x.storeId === storeId)
    setV((old) => ({ ...old, price: minorToText(l?.priceMinor ?? null), cost: product.costCurrency === store?.currency ? minorToText(product.costMinor) : old.cost }))
  }, [productId, storeId, product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const num = (s: string) => (s.trim() ? parseMoneyInput(s) : 0)
  const bad = (s: string) => s.trim() !== '' && (parseMoneyInput(s) === null || (parseMoneyInput(s) ?? 0) < 0)
  const input = { priceMinor: num(v.price) ?? 0, costMinor: num(v.cost) ?? 0, shippingMinor: num(v.shipping) ?? 0, adsMinor: num(v.ads) ?? 0, otherMinor: num(v.other) ?? 0 }
  const r = profile && input.priceMinor > 0 && !Object.values(v).some(bad) ? computeProfit(input, profile) : null
  const cur = store?.currency ?? 'EGP'
  const money = (m: number | null | undefined, c = cur) => formatMoney(m ?? null, c, lang)

  const compare = useMemo(() => {
    if (!product || !fees.data) return []
    return enabled.map((s) => {
      const l = product.listings.find((x) => x.storeId === s.id)
      const f = fees.data!.find((x) => x.storeId === s.id && x.isDefault)
      if (!l || l.priceMinor === null || !f) return { store: s, res: null, price: l?.priceMinor ?? null }
      const sameCur = product.costCurrency === s.currency
      return { store: s, price: l.priceMinor, res: sameCur ? computeProfit({ priceMinor: l.priceMinor, costMinor: product.costMinor, shippingMinor: 0, adsMinor: 0, otherMinor: 0 }, f) : null }
    })
  }, [product, fees.data, enabled])

  const row = (k: string, m: number, strong = false) => (
    <div className={cn('flex items-center justify-between py-1.5', strong && 'border-t border-border pt-2.5 font-semibold')}>
      <dt className={strong ? 'text-text' : 'text-muted'}>{k}</dt>
      <dd dir="ltr">{money(m)}</dd>
    </div>
  )

  return (
    <div>
      <PageHeader title={t('calc.title')} subtitle={t('calc.subtitle')} actions={<Button icon={<Settings2 className="h-4 w-4" />} onClick={() => navigate('/settings?tab=fees')}>{t('calc.editFees')}</Button>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <Card>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-semibold">{t('calc.store')}</p>
              <FilterChips label={t('calc.store')} value={storeId} onChange={setStoreId} options={enabled.map((s) => ({ value: s.id, label: label(s.id), dot: <MarketDot marketplace={s.marketplace} /> }))} />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label={t('calc.product')}>
                <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">{t('calc.noProduct')}</option>
                  {products.data?.rows.map((p) => <option key={p.id} value={p.id}>{(lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr)} · {p.sku}</option>)}
                </Select>
              </Field>
              <Field label={t('calc.profile')}>
                <Select value={profile?.id ?? ''} onChange={(e) => setProfileId(e.target.value)}>
                  {profiles.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatPercent(p.referralBp / 10000, lang, 2)}</option>)}
                </Select>
              </Field>
              <Field label={`${t('calc.price')} (${cur})`} error={bad(v.price) ? t('editor.errors.price') : null}><Input dir="ltr" inputMode="decimal" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} placeholder="0.00" /></Field>
              <Field label={`${t('calc.cost')} (${cur})`} error={bad(v.cost) ? t('editor.errors.price') : null}><Input dir="ltr" inputMode="decimal" value={v.cost} onChange={(e) => setV({ ...v, cost: e.target.value })} placeholder="0.00" /></Field>
              <Field label={t('calc.shipping')} error={bad(v.shipping) ? t('editor.errors.price') : null}><Input dir="ltr" inputMode="decimal" value={v.shipping} onChange={(e) => setV({ ...v, shipping: e.target.value })} placeholder="0.00" /></Field>
              <Field label={t('calc.ads')} error={bad(v.ads) ? t('editor.errors.price') : null}><Input dir="ltr" inputMode="decimal" value={v.ads} onChange={(e) => setV({ ...v, ads: e.target.value })} placeholder="0.00" /></Field>
              <Field label={t('calc.other')} error={bad(v.other) ? t('editor.errors.price') : null}><Input dir="ltr" inputMode="decimal" value={v.other} onChange={(e) => setV({ ...v, other: e.target.value })} placeholder="0.00" /></Field>
            </div>
            <p className="text-xs text-muted">{t('calc.feesNote')}</p>
          </div>
        </Card>
        <Card aria-live="polite">
          {!r ? (
            <p className="py-16 text-center text-muted">{t('calc.enterPrice')}</p>
          ) : (
            <div>
              <p className="text-sm text-muted">{t('calc.netProfit')}</p>
              <p className={cn('mt-1 text-display font-bold', r.netMinor < 0 ? 'text-danger' : 'text-text')} dir="ltr" style={{ textAlign: 'start' }}>{money(r.netMinor)}</p>
              {r.netMinor < 0 && <div className="mt-2"><Banner tone="danger">{t('calc.loss')}</Banner></div>}
              <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-border py-3 text-center">
                <div><dt className="text-xs text-muted">{t('calc.margin')}</dt><dd className="text-md font-semibold">{formatPercent(r.margin, lang)}</dd></div>
                <div><dt className="text-xs text-muted">{t('calc.roi')}</dt><dd className="text-md font-semibold">{formatPercent(r.roi, lang)}</dd></div>
                <div><dt className="text-xs text-muted">{t('calc.breakEven')}</dt><dd className="text-md font-semibold" dir="ltr">{money(r.breakEvenMinor)}</dd></div>
              </dl>
              <dl className="mt-3 text-base">
                {row(t('calc.referral'), r.referralMinor)}
                {r.fixedMinor > 0 && row(t('calc.fixed'), r.fixedMinor)}
                {r.fulfilmentMinor > 0 && row(t('calc.fulfilment'), r.fulfilmentMinor)}
                {row(t('calc.vat'), r.vatOnFeesMinor)}
                {row(t('calc.totalFees'), r.feesMinor, true)}
                {row(t('calc.costs'), r.costsMinor, true)}
              </dl>
            </div>
          )}
        </Card>
      </div>
      {product && compare.length > 1 && (
        <Card className="mt-5">
          <CardTitle>{t('calc.compare')}</CardTitle>
          <table className="w-full text-base">
            <thead>
              <tr className="bg-surface-2 text-xs text-muted">
                <th scope="col" className="px-3 py-2 text-start font-semibold">{t('calc.store')}</th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">{t('calc.price')}</th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">{t('calc.totalFees')}</th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">{t('calc.netProfit')}</th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">{t('calc.margin')}</th>
              </tr>
            </thead>
            <tbody>
              {compare.map(({ store: s, price, res }) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <th scope="row" className="px-3 py-2 text-start font-medium"><span className="flex items-center gap-2"><MarketDot marketplace={s.marketplace} />{label(s.id)}</span></th>
                  <td className="px-3 py-2 text-end tabular-nums" dir="ltr">{price === null ? '—' : money(price, s.currency)}</td>
                  <td className="px-3 py-2 text-end tabular-nums" dir="ltr">{res ? money(res.feesMinor, s.currency) : '—'}</td>
                  <td className={cn('px-3 py-2 text-end font-semibold tabular-nums', res && res.netMinor < 0 && 'text-danger')} dir="ltr">{res ? money(res.netMinor, s.currency) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{res ? formatPercent(res.margin, lang) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
