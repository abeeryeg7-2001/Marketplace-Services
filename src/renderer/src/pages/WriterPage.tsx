import { useEffect, useState } from 'react'
import { Copy, Languages, Save, Sparkles, Trash2 } from 'lucide-react'
import type { Lang, ListingDraft, ListingFacts, Marketplace } from '@shared/types'
import { LISTING_LIMITS } from '@shared/types'
import { formatDate } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate, useRoute } from '@/lib/router'
import { Banner, Button, Card, CardTitle, IconButton, PageHeader, cn } from '@/ui/core'
import { CharCounter, Field, Input, Select, Textarea } from '@/ui/form'
import { FilterChips } from '@/ui/nav'
import { useToast } from '@/ui/overlay'

const bytes = (s: string) => new TextEncoder().encode(s).length

export function WriterPage() {
  const { t, lang } = useI18n()
  const route = useRoute()
  const toast = useToast()
  const status = useLoad(() => api.ai.status(), [], { live: false })
  const products = useLoad(() => api.products.list({ pageSize: 200, sort: 'name' }), [], { live: false })
  const [productId, setProductId] = useState(route.query.get('product') ?? '')
  const [facts, setFacts] = useState<ListingFacts>({ marketplace: 'amazon', name: '', brand: '', category: '', features: '', audience: '', keywords: '', tone: 'clear' })
  const [langs, setLangs] = useState<'both' | Lang>('both')
  const [drafts, setDrafts] = useState<ListingDraft[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const saved = useLoad(() => api.drafts.list(productId || undefined), [productId])

  useEffect(() => {
    const p = products.data?.rows.find((x) => x.id === productId)
    if (p) setFacts((f) => ({ ...f, productId: p.id, name: lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr, brand: p.brand, category: p.category }))
    else setFacts((f) => ({ ...f, productId: undefined }))
  }, [productId, products.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const generate = async () => {
    setError(null)
    if (!facts.name.trim()) return setError(t('writer.needName'))
    if (!facts.features.trim()) return setError(t('writer.needFeatures'))
    setBusy('write')
    const r = await api.ai.write(facts, langs === 'both' ? ['ar', 'en'] : [langs])
    setBusy(null)
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    setDrafts(r.data)
  }
  const translate = async (i: number) => {
    const d = drafts[i]
    const to: Lang = d.lang === 'ar' ? 'en' : 'ar'
    setBusy(`tr-${i}`)
    setError(null)
    const r = await api.ai.translate(d, to)
    setBusy(null)
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    setDrafts((xs) => [...xs.filter((x) => x.lang !== to), r.data])
  }
  const update = (i: number, patch: Partial<ListingDraft>) => setDrafts((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const copy = async (d: ListingDraft) => {
    const text = [d.title, '', ...d.bullets.map((b) => `• ${b}`), '', d.description, '', d.keywords].join('\n')
    await navigator.clipboard.writeText(text)
    toast(t('common.copied'))
  }

  const noKey = status.data && !status.data.hasKey
  return (
    <div>
      <PageHeader title={t('writer.title')} subtitle={t('writer.subtitle')} />
      {noKey && <div className="mb-5"><Banner tone="warning" action={<Button size="sm" onClick={() => navigate('/settings?tab=ai')}>{t('writer.toSettings')}</Button>}>{t('writer.noKey')}</Banner></div>}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[420px_1fr]">
        <Card>
          <div className="space-y-4">
            <Field label={t('writer.product')}>
              <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">{t('writer.none')}</option>
                {products.data?.rows.map((p) => <option key={p.id} value={p.id}>{(lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr)} · {p.sku}</option>)}
              </Select>
            </Field>
            <div>
              <p className="mb-2 text-sm font-semibold">{t('writer.marketplace')}</p>
              <FilterChips label={t('writer.marketplace')} value={facts.marketplace} onChange={(m: Marketplace) => setFacts({ ...facts, marketplace: m })} options={[{ value: 'amazon', label: t('marketplace.amazon') }, { value: 'noon', label: t('marketplace.noon') }]} />
            </div>
            <Field label={t('writer.name')}><Input dir="auto" value={facts.name} onChange={(e) => setFacts({ ...facts, name: e.target.value })} maxLength={300} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('writer.brand')} optionalLabel={t('common.optional')}><Input dir="auto" value={facts.brand} onChange={(e) => setFacts({ ...facts, brand: e.target.value })} maxLength={120} /></Field>
              <Field label={t('writer.category')} optionalLabel={t('common.optional')}><Input dir="auto" value={facts.category} onChange={(e) => setFacts({ ...facts, category: e.target.value })} maxLength={120} /></Field>
            </div>
            <Field label={t('writer.features')} hint={t('writer.featuresHint')}><Textarea dir="auto" rows={6} value={facts.features} onChange={(e) => setFacts({ ...facts, features: e.target.value })} maxLength={4000} /></Field>
            <Field label={t('writer.audience')} optionalLabel={t('common.optional')}><Input dir="auto" value={facts.audience} onChange={(e) => setFacts({ ...facts, audience: e.target.value })} maxLength={300} /></Field>
            <Field label={t('writer.keywords')} optionalLabel={t('common.optional')}><Input dir="auto" value={facts.keywords} onChange={(e) => setFacts({ ...facts, keywords: e.target.value })} maxLength={500} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('writer.tone')}>
                <Select value={facts.tone} onChange={(e) => setFacts({ ...facts, tone: e.target.value as ListingFacts['tone'] })}>
                  {(['clear', 'premium', 'friendly'] as const).map((x) => <option key={x} value={x}>{t(`writer.tones.${x}`)}</option>)}
                </Select>
              </Field>
              <Field label={t('writer.langs')}>
                <Select value={langs} onChange={(e) => setLangs(e.target.value as 'both' | Lang)}>
                  <option value="both">{t('writer.both')}</option>
                  <option value="ar">{t('writer.arOnly')}</option>
                  <option value="en">{t('writer.enOnly')}</option>
                </Select>
              </Field>
            </div>
            {error && <Banner tone="danger">{error}</Banner>}
            <Button variant="primary" className="w-full" icon={<Sparkles className="h-4 w-4" />} loading={busy === 'write'} disabled={!!noKey} onClick={generate}>
              {busy === 'write' ? t('writer.generating') : drafts.length ? t('writer.regenerate') : t('writer.generate')}
            </Button>
            <p className="text-xs text-muted">{t('writer.checkNote')} {t('writer.fallbackNote')}</p>
          </div>
        </Card>
        <div className="space-y-5">
          {drafts.map((d, i) => (
            <DraftCard key={`${d.lang}-${i}`} draft={d} onChange={(p) => update(i, p)} onCopy={() => copy(d)} onTranslate={() => translate(i)} translating={busy === `tr-${i}`}
              onSave={async () => { const r = await api.drafts.save({ ...d, productId: productId || null }); if (r.ok) { toast(t('writer.draftSaved')); saved.reload() } else toast(t('common.unknownError', { detail: r.error }), 'error') }} />
          ))}
          <Card>
            <CardTitle>{t('writer.drafts')}</CardTitle>
            {saved.data && saved.data.length === 0 ? (
              <p className="text-muted">{t('writer.draftsEmpty')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {saved.data?.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-2.5">
                    <button type="button" className="min-w-0 flex-1 text-start hover:text-accent" onClick={() => setDrafts([d])}>
                      <span className="block truncate font-medium" dir="auto">{d.title}</span>
                      <span className="text-xs text-muted">{t(`marketplace.${d.marketplace}`)} · {t(`writer.lang.${d.lang}`)} · {formatDate(d.createdAt, lang, true)}</span>
                    </button>
                    <IconButton size="sm" label={t('common.delete')} icon={<Trash2 className="h-4 w-4" />} onClick={async () => { await api.drafts.remove(d.id!); saved.reload() }} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

function DraftCard({ draft, onChange, onCopy, onTranslate, onSave, translating }: { draft: ListingDraft; onChange: (p: Partial<ListingDraft>) => void; onCopy: () => void; onTranslate: () => void; onSave: () => void; translating: boolean }) {
  const { t } = useI18n()
  const lim = LISTING_LIMITS[draft.marketplace]
  const dir = draft.lang === 'ar' ? 'rtl' : 'ltr'
  const counter = (n: number, limit: number, b = false) => <CharCounter count={n} limit={limit} text={b ? t('writer.bytes', { n, limit }) : t('writer.chars', { n, limit })} />
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="flex-1 text-md font-semibold">{t(`marketplace.${draft.marketplace}`)} · {t(`writer.lang.${draft.lang}`)}</h2>
        <Button size="sm" icon={<Copy className="h-4 w-4" />} onClick={onCopy}>{t('common.copy')}</Button>
        <Button size="sm" icon={<Languages className="h-4 w-4" />} loading={translating} onClick={onTranslate}>{t('writer.translateTo', { lang: t(`writer.lang.${draft.lang === 'ar' ? 'en' : 'ar'}`) })}</Button>
        <Button size="sm" variant="primary" icon={<Save className="h-4 w-4" />} onClick={onSave}>{t('writer.saveDraft')}</Button>
      </div>
      <div className="space-y-4" lang={draft.lang} dir={dir}>
        <div>
          <Field label={t('writer.out.title')}><Textarea rows={2} value={draft.title} onChange={(e) => onChange({ title: e.target.value })} /></Field>
          {counter([...draft.title].length, lim.title)}
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold">{t('writer.out.bullets')}</legend>
          {draft.bullets.map((b, i) => (
            <div key={i}>
              <Textarea aria-label={`${t('writer.out.bullets')} ${i + 1}`} rows={2} value={b} onChange={(e) => onChange({ bullets: draft.bullets.map((x, j) => (j === i ? e.target.value : x)) })} />
              {counter([...b].length, lim.bullet)}
            </div>
          ))}
        </fieldset>
        <div>
          <Field label={t('writer.out.description')}><Textarea rows={7} value={draft.description} onChange={(e) => onChange({ description: e.target.value })} /></Field>
          {counter([...draft.description].length, lim.description)}
        </div>
        <div className={cn()}>
          <Field label={t('writer.out.keywords')}><Input value={draft.keywords} onChange={(e) => onChange({ keywords: e.target.value })} /></Field>
          {counter(bytes(draft.keywords), lim.keywordsBytes, true)}
        </div>
      </div>
    </Card>
  )
}
