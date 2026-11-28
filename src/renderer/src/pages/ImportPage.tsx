import { useState } from 'react'
import { CheckCircle2, FileSpreadsheet, FolderOpen, RotateCcw } from 'lucide-react'
import type { ImportKind, ImportPreview, ImportResult } from '@shared/types'
import { formatNumber } from '@shared/money'
import { formatDate } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { navigate } from '@/lib/router'
import { useStores } from '@/state'
import { Banner, Button, Card, CardTitle, MarketDot, PageHeader, cn } from '@/ui/core'
import { Select } from '@/ui/form'
import { FilterChips } from '@/ui/nav'

export function ImportPage() {
  const { t, lang } = useI18n()
  const { enabled, label, byId } = useStores()
  const [storeId, setStoreId] = useState(enabled[0]?.id ?? '')
  const [kind, setKind] = useState<ImportKind>('orders')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'pick' | 'run' | null>(null)
  const recent = useLoad(() => api.imports.recent(), [])
  const store = byId(storeId)

  const reset = () => {
    setPreview(null)
    setResult(null)
    setError(null)
    setMapping({})
  }
  const pick = async () => {
    reset()
    setBusy('pick')
    const r = await api.imports.pick(storeId, kind)
    setBusy(null)
    if (!r) return
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    setPreview(r.data)
    setMapping(r.data.mapping)
  }
  const run = async () => {
    if (!preview) return
    setBusy('run')
    setError(null)
    const r = await api.imports.run(preview.token, storeId, kind, mapping)
    setBusy(null)
    if (!r.ok) return setError(t(r.code ?? 'common.unknownError', { detail: r.error }))
    setResult(r.data)
    setPreview(null)
    recent.reload()
  }
  const missing = preview ? preview.fields.filter((f) => f.required && !mapping[f.key]).map((f) => f.key) : []
  const howKey = `import.how${store?.marketplace === 'noon' ? 'Noon' : 'Amazon'}${kind === 'orders' ? 'Orders' : 'Inventory'}`
  const sampleFor = (header: string) => {
    const i = preview?.headers.indexOf(header) ?? -1
    return i >= 0 ? preview?.sample.find((r) => r[i])?.[i] ?? '' : ''
  }
  const step = result ? 3 : preview ? 2 : 1

  return (
    <div>
      <PageHeader title={t('import.title')} subtitle={t('import.subtitle')} />
      <ol className="mb-5 flex flex-wrap gap-2" aria-label={t('import.title')}>
        {[t('import.step1'), t('import.step2'), t('import.step3')].map((s, i) => (
          <li key={s} aria-current={step === i + 1 ? 'step' : undefined} className={cn('flex min-h-[40px] items-center gap-2.5 rounded-full border px-2 pe-4 text-base backdrop-blur transition-colors', step === i + 1 ? 'border-highlight/60 bg-highlight/15 font-semibold text-text shadow-glow' : step > i + 1 ? 'border-border bg-surface/60 text-text' : 'border-border bg-surface/60 text-muted')}>
            <span className={cn('flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold', step > i + 1 ? 'bg-success text-bg' : step === i + 1 ? 'bg-primary text-on-primary' : 'border border-border-input')}>{step > i + 1 ? '✓' : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <Card>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-semibold">{t('import.store')}</p>
                <FilterChips label={t('import.store')} value={storeId} onChange={setStoreId} options={enabled.map((s) => ({ value: s.id, label: label(s.id), dot: <MarketDot marketplace={s.marketplace} /> }))} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">{t('import.kind')}</p>
                <FilterChips label={t('import.kind')} value={kind} onChange={setKind} options={[{ value: 'orders', label: t('import.kinds.orders') }, { value: 'inventory', label: t('import.kinds.inventory') }]} />
              </div>
              <Button variant="primary" icon={<FolderOpen className="h-4 w-4" />} onClick={pick} loading={busy === 'pick'} disabled={!storeId}>{busy === 'pick' ? t('import.reading') : t('import.choose')}</Button>
            </div>
            <div className="space-y-3">
              <Banner tone="info">{t(howKey)}</Banner>
              <p className="text-sm text-muted">{t('import.sameFile')}</p>
            </div>
          </div>
          {error && <div className="mt-4"><Banner tone="danger">{error}</Banner></div>}
        </Card>
      )}

      {step === 2 && preview && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <FileSpreadsheet className="h-5 w-5 text-accent" aria-hidden />
            <p className="font-semibold" dir="auto">{preview.fileName}</p>
            <span className="text-sm text-muted">{t('import.rows', { n: formatNumber(preview.rowCount, lang) })} · {label(storeId)} · {t(`import.kinds.${kind}`)}</span>
            {preview.detected && <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success ring-1 ring-inset ring-success/25">{t('import.detected', { name: preview.detected })}</span>}
          </div>
          <h2 className="mb-2 text-md font-semibold">{t('import.mapping')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead>
                <tr className="bg-surface-2 text-xs text-muted">
                  <th scope="col" className="px-3 py-2 text-start font-semibold">{t('import.field')}</th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">{t('import.column')}</th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">{t('import.sample')}</th>
                </tr>
              </thead>
              <tbody>
                {preview.fields.map((f) => (
                  <tr key={f.key} className="border-b border-border">
                    <th scope="row" className="px-3 py-2 text-start font-medium">
                      {t(`import.fields.${f.key}`)}
                      {f.required && <span className="ms-1 text-danger" aria-label={t('common.required')}>*</span>}
                    </th>
                    <td className="px-3 py-2">
                      <Select aria-label={t(`import.fields.${f.key}`)} value={mapping[f.key] ?? ''} onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })} className={cn('w-64', f.required && !mapping[f.key] && 'border-danger')} dir="ltr">
                        <option value="">{t('import.notMapped')}</option>
                        {preview.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                      </Select>
                    </td>
                    <td className="max-w-[280px] truncate px-3 py-2 text-sm text-muted" dir="auto">{mapping[f.key] ? sampleFor(mapping[f.key]) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {missing.length > 0 && <div className="mt-4"><Banner tone="warning">{t('import.requiredMissing')}</Banner></div>}
          {error && <div className="mt-4"><Banner tone="danger">{error}</Banner></div>}
          <div className="mt-4 flex gap-2">
            <Button onClick={reset} icon={<RotateCcw className="h-4 w-4" />}>{t('common.back')}</Button>
            <Button variant="primary" onClick={run} loading={busy === 'run'} disabled={missing.length > 0}>{busy === 'run' ? t('import.running') : t('import.run', { n: formatNumber(preview.rowCount, lang) })}</Button>
          </div>
        </Card>
      )}

      {step === 3 && result && (
        <Card>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 text-success" aria-hidden />
            <div className="flex-1">
              <h2 className="text-lg font-semibold">{t('import.resultTitle')}</h2>
              <p className="mt-1 text-base">{t('import.result', { imported: formatNumber(result.imported, lang), updated: formatNumber(result.updated, lang), skipped: formatNumber(result.skipped, lang) })}</p>
              {result.productsCreated > 0 && <p className="mt-1 text-sm text-muted">{t('import.productsCreated', { n: formatNumber(result.productsCreated, lang) })}</p>}
            </div>
          </div>
          {result.errors.length > 0 && (
            <details className="mt-4 rounded-md border border-border bg-surface/50 p-3">
              <summary className="cursor-pointer text-sm font-semibold">{t('import.errorsTitle')} ({formatNumber(result.skipped, lang)})</summary>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-sm text-muted">
                {result.errors.map((e) => <li key={`${e.row}-${e.message}`}>{t('import.rowError', { row: e.row, message: e.message })}</li>)}
              </ul>
            </details>
          )}
          <div className="mt-4 flex gap-2">
            <Button onClick={reset} icon={<RotateCcw className="h-4 w-4" />}>{t('import.again')}</Button>
            <Button variant="primary" onClick={() => navigate(kind === 'orders' ? '/orders' : '/products')}>{t(kind === 'orders' ? 'nav.orders' : 'nav.products')}</Button>
          </div>
        </Card>
      )}

      <Card className="mt-6">
        <CardTitle>{t('import.recent')}</CardTitle>
        {recent.data && recent.data.length === 0 ? (
          <p className="text-muted">{t('import.recentEmpty')}</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.data?.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <FileSpreadsheet className="h-4 w-4 text-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{r.fileName}</span>
                <span className="text-muted">{label(r.storeId)} · {t(`import.kinds.${r.kind}`)}</span>
                <span className="text-muted">{formatNumber(r.rowsImported, lang)} / {formatNumber(r.rowsTotal, lang)}</span>
                <span className="w-40 text-end text-muted">{formatDate(r.createdAt, lang, true)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
