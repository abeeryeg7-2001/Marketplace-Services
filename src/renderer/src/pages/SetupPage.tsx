import { useState } from 'react'
import type { Country, Lang, Marketplace } from '@shared/types'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useApp } from '@/state'
import { Banner, Button, Card, MarketDot, cn } from '@/ui/core'
import { Checkbox } from '@/ui/form'
import { FilterChips } from '@/ui/nav'
import { Mark } from '@/shell/Mark'

const ALL: Array<{ m: Marketplace; c: Country }> = [
  { m: 'amazon', c: 'EG' }, { m: 'noon', c: 'EG' }, { m: 'amazon', c: 'SA' }, { m: 'noon', c: 'SA' }, { m: 'amazon', c: 'AE' }, { m: 'noon', c: 'AE' }
]

export function SetupPage({ onDone }: { onDone: () => Promise<void> }) {
  const { t, lang, storeName } = useI18n()
  const { updateSettings } = useApp()
  const [picked, setPicked] = useState<Set<string>>(new Set(['amazon:EG', 'noon:EG']))
  const [demo, setDemo] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (k: string, on: boolean) => setPicked((p) => { const n = new Set(p); if (on) n.add(k); else n.delete(k); return n })
  const submit = async () => {
    if (!picked.size) return setError(t('setup.needStore'))
    setBusy(true)
    setError(null)
    const res = await api.setup.complete({ stores: [...picked].map((k) => { const [m, c] = k.split(':'); return { marketplace: m as Marketplace, country: c as Country } }), demo, lang })
    if (!res.ok) {
      setBusy(false)
      return setError(t(res.code ?? 'common.unknownError', { detail: res.error }))
    }
    await onDone()
  }

  return (
    <main className="flex min-h-full items-center justify-center p-6">
      <Card className="w-full max-w-xl p-8">
        <div className="mb-6 flex items-center gap-3">
          <Mark className="h-11 w-11" />
          <div>
            <h1 className="text-xl font-bold">{t('setup.title', { app: t('app.name') })}</h1>
            <p className="text-base text-muted">{t('app.tagline')}</p>
          </div>
        </div>
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">{t('setup.language')}</h2>
            <FilterChips label={t('setup.language')} value={lang} onChange={(v: Lang) => void updateSettings({ lang: v })} options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
          </section>
          <section>
            <h2 className="mb-1 text-sm font-semibold">{t('setup.stores')}</h2>
            <p className="mb-3 text-sm text-muted">{t('setup.body')}</p>
            <div className="grid grid-cols-2 gap-2">
              {ALL.map(({ m, c }) => {
                const k = `${m}:${c}`
                const on = picked.has(k)
                return (
                  <label key={k} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors', on ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-2')}>
                    <input type="checkbox" checked={on} onChange={(e) => toggle(k, e.target.checked)} className="h-4 w-4 accent-[rgb(var(--c-accent))]" />
                    <MarketDot marketplace={m} />
                    <span className="text-base font-medium">{storeName(m, c)}</span>
                  </label>
                )
              })}
            </div>
          </section>
          <Checkbox checked={demo} onChange={setDemo} label={t('setup.demo')} hint={t('setup.demoHint')} />
          {error && <Banner tone="danger">{error}</Banner>}
          <Button variant="primary" className="w-full" onClick={submit} loading={busy}>{t('setup.start')}</Button>
        </div>
      </Card>
    </main>
  )
}
