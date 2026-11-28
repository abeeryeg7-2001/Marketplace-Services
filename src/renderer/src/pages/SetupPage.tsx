import { useState } from 'react'
import type { Country, Lang, Marketplace } from '@shared/types'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useApp } from '@/state'
import { Banner, Button, Card, MarketDot, cn } from '@/ui/core'
import { Checkbox } from '@/ui/form'
import { FilterChips } from '@/ui/nav'
import { Mark } from '@/shell/Mark'
import { ConstellationField } from '@/components/ui/constellation-field'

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
    <main className="relative flex min-h-full items-center justify-center overflow-hidden p-6">
      {/* first light: the constellation fills the window behind the welcome card */}
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 start-1/2 h-[40rem] w-[40rem] -translate-x-1/2 animate-drift rounded-full bg-highlight/[0.08] blur-3xl" />
        <ConstellationField density={1} opacity={0.7} />
      </div>
      <Card glow className="lit-edge relative w-full max-w-xl animate-fade-up p-9">
        <div className="mb-8 flex flex-col items-center text-center">
          <Mark className="h-16 w-16 drop-shadow-[0_0_22px_rgb(230_200_121/0.5)]" />
          <h1 className="mt-4 text-display">{t('setup.title', { app: t('app.name') })}</h1>
          <p className="mt-2 max-w-sm text-base text-muted">{t('app.tagline')}</p>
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
                  <label key={k} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-all', on ? 'border-highlight/60 bg-highlight/10 shadow-glow' : 'border-border bg-surface/50 hover:border-highlight/40')}>
                    <input type="checkbox" checked={on} onChange={(e) => toggle(k, e.target.checked)} className="h-4 w-4 accent-[rgb(var(--c-gold))]" />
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
