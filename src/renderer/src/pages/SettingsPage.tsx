import { useEffect, useState, type ReactNode } from 'react'
import { Database, Download, FlaskConical, KeyRound, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import type { Country, FeeProfile, Lang, Marketplace, Theme } from '@shared/types'
import { AI_MODELS } from '@shared/types'
import { parseMoneyInput } from '@shared/money'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { useRoute } from '@/lib/router'
import { useApp, useStores } from '@/state'
import { Banner, Button, Card, CardTitle, IconButton, MarketDot, PageHeader, StatusPill } from '@/ui/core'
import { Field, Input, Select, Toggle } from '@/ui/form'
import { FilterChips, TabPanel, Tabs } from '@/ui/nav'
import { ConfirmDialog, useToast } from '@/ui/overlay'

type Tab = 'general' | 'stores' | 'fees' | 'prices' | 'ai' | 'data'
const ALL: Array<{ m: Marketplace; c: Country }> = [
  { m: 'amazon', c: 'EG' }, { m: 'noon', c: 'EG' }, { m: 'amazon', c: 'SA' }, { m: 'noon', c: 'SA' }, { m: 'amazon', c: 'AE' }, { m: 'noon', c: 'AE' }
]

export function SettingsPage() {
  const { t } = useI18n()
  const route = useRoute()
  const [tab, setTab] = useState<Tab>((route.query.get('tab') as Tab) || 'general')
  const tabs: Tab[] = ['general', 'stores', 'fees', 'prices', 'ai', 'data']
  return (
    <div>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <Card>
        <Tabs idBase="settings" label={t('settings.title')} value={tab} onChange={setTab} tabs={tabs.map((x) => ({ value: x, label: t(`settings.tabs.${x}`) }))} />
        <TabPanel idBase="settings" value={tab}>
          {tab === 'general' && <General />}
          {tab === 'stores' && <Stores />}
          {tab === 'fees' && <Fees />}
          {tab === 'prices' && <Prices />}
          {tab === 'ai' && <Ai />}
          {tab === 'data' && <Data />}
        </TabPanel>
      </Card>
    </div>
  )
}

function General() {
  const { t } = useI18n()
  const { settings, updateSettings } = useApp()
  const [low, setLow] = useState(String(settings.defaultLowStock))
  return (
    <div className="max-w-xl space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold">{t('settings.language')}</p>
        <FilterChips label={t('settings.language')} value={settings.lang} onChange={(v: Lang) => void updateSettings({ lang: v })} options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
      </div>
      <Field label={t('settings.theme')}>
        <Select value={settings.theme} onChange={(e) => void updateSettings({ theme: e.target.value as Theme })}>
          {(['system', 'light', 'dark'] as const).map((x) => <option key={x} value={x}>{t(`settings.themes.${x}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('settings.lowStock')} hint={t('settings.lowStockHint')}>
        <Input dir="ltr" inputMode="numeric" value={low} onChange={(e) => setLow(e.target.value.replace(/\D/g, ''))} onBlur={() => void updateSettings({ defaultLowStock: Number(low || 0) })} className="w-32" />
      </Field>
      <Toggle checked={settings.notifications} onChange={(v) => void updateSettings({ notifications: v })} label={t('settings.notifications')} hint={t('settings.notificationsHint')} />
      <Toggle checked={settings.undercutAlerts} onChange={(v) => void updateSettings({ undercutAlerts: v })} label={t('settings.undercut')} />
    </div>
  )
}

function Stores() {
  const { t } = useI18n()
  const { stores, reloadStores } = useApp()
  const { storeName } = useI18n()
  const toast = useToast()
  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-base text-muted">{t('settings.storesHint')}</p>
      <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
        {ALL.map(({ m, c }) => {
          const s = stores.find((x) => x.marketplace === m && x.country === c)
          return (
            <li key={`${m}${c}`} className="flex items-center gap-3 px-4 py-3">
              <MarketDot marketplace={m} />
              <span className="flex-1 font-medium">{storeName(m, c)}</span>
              {s ? (
                <div className="w-40"><Toggle checked={s.enabled} onChange={async (v) => { await api.stores.setEnabled(s.id, v); await reloadStores() }} label={s.enabled ? t('common.on') : t('common.off')} /></div>
              ) : (
                <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={async () => { const r = await api.stores.add(m, c); if (r.ok) { await reloadStores(); toast(t('common.saved')) } else toast(t('common.unknownError', { detail: r.error }), 'error') }}>{t('settings.addStore')}</Button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const pctText = (bp: number) => String(bp / 100)
const moneyText = (m: number) => (m / 100).toFixed(2).replace(/\.00$/, '')

function Fees() {
  const { t } = useI18n()
  const { enabled, label } = useStores()
  const fees = useLoad(() => api.fees.list(), [])
  return (
    <div className="space-y-6">
      <Banner tone="warning">{t('settings.fees.example')}</Banner>
      {enabled.map((s) => (
        <section key={s.id} aria-labelledby={`fees-${s.id}`}>
          <h3 id={`fees-${s.id}`} className="mb-3 flex items-center gap-2 text-md font-semibold"><MarketDot marketplace={s.marketplace} />{label(s.id)} <span className="text-xs font-normal text-muted">{s.currency}</span></h3>
          <div className="space-y-3">
            {(fees.data ?? []).filter((f) => f.storeId === s.id).map((f) => <FeeRow key={f.id} fee={f} onChanged={fees.reload} canDelete={(fees.data ?? []).filter((x) => x.storeId === s.id).length > 1} />)}
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={async () => {
              const base = (fees.data ?? []).find((f) => f.storeId === s.id && f.isDefault)
              await api.fees.save({ id: '', storeId: s.id, name: t('settings.fees.add'), referralBp: base?.referralBp ?? 1000, minReferralMinor: 0, fixedFeeMinor: 0, fulfilmentFeeMinor: 0, vatOnFeesBp: base?.vatOnFeesBp ?? 1400, isDefault: false })
              fees.reload()
            }}>{t('settings.fees.add')}</Button>
          </div>
        </section>
      ))}
    </div>
  )
}

function FeeRow({ fee, onChanged, canDelete }: { fee: FeeProfile; onChanged: () => void; canDelete: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const [v, setV] = useState({ name: fee.name, referral: pctText(fee.referralBp), min: moneyText(fee.minReferralMinor), fixed: moneyText(fee.fixedFeeMinor), fulfilment: moneyText(fee.fulfilmentFeeMinor), vat: pctText(fee.vatOnFeesBp), isDefault: fee.isDefault })
  useEffect(() => setV({ name: fee.name, referral: pctText(fee.referralBp), min: moneyText(fee.minReferralMinor), fixed: moneyText(fee.fixedFeeMinor), fulfilment: moneyText(fee.fulfilmentFeeMinor), vat: pctText(fee.vatOnFeesBp), isDefault: fee.isDefault }), [fee])
  const pct = (s: string) => { const n = parseMoneyInput(s); return n === null ? null : n } // percent * 100 = basis points
  const save = async () => {
    const referralBp = pct(v.referral), vatBp = pct(v.vat), min = parseMoneyInput(v.min || '0'), fixed = parseMoneyInput(v.fixed || '0'), ful = parseMoneyInput(v.fulfilment || '0')
    if ([referralBp, vatBp, min, fixed, ful].some((x) => x === null || x < 0) || (referralBp ?? 0) > 10000 || (vatBp ?? 0) > 10000) return toast(t('editor.errors.price'), 'error')
    const r = await api.fees.save({ ...fee, name: v.name, referralBp: referralBp!, vatOnFeesBp: vatBp!, minReferralMinor: min!, fixedFeeMinor: fixed!, fulfilmentFeeMinor: ful!, isDefault: v.isDefault })
    if (r.ok) { toast(t('common.saved')); onChanged() } else toast(t('common.unknownError', { detail: r.error }), 'error')
  }
  return (
    <div className="grid grid-cols-2 items-end gap-3 rounded-lg border border-border bg-surface/50 p-4 md:grid-cols-4 xl:grid-cols-8">
      <Field label={t('settings.fees.name')} className="col-span-2"><Input dir="auto" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
      <Field label={t('settings.fees.referral')}><Input dir="ltr" inputMode="decimal" value={v.referral} onChange={(e) => setV({ ...v, referral: e.target.value })} /></Field>
      <Field label={t('settings.fees.minReferral')}><Input dir="ltr" inputMode="decimal" value={v.min} onChange={(e) => setV({ ...v, min: e.target.value })} /></Field>
      <Field label={t('settings.fees.fixed')}><Input dir="ltr" inputMode="decimal" value={v.fixed} onChange={(e) => setV({ ...v, fixed: e.target.value })} /></Field>
      <Field label={t('settings.fees.fulfilment')}><Input dir="ltr" inputMode="decimal" value={v.fulfilment} onChange={(e) => setV({ ...v, fulfilment: e.target.value })} /></Field>
      <Field label={t('settings.fees.vat')}><Input dir="ltr" inputMode="decimal" value={v.vat} onChange={(e) => setV({ ...v, vat: e.target.value })} /></Field>
      <div className="flex items-center gap-1 pb-1">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={v.isDefault} onChange={(e) => setV({ ...v, isDefault: e.target.checked })} className="accent-[rgb(var(--c-accent))]" />{t('settings.fees.default')}</label>
      </div>
      <div className="col-span-2 flex gap-2 md:col-span-4 xl:col-span-8">
        <Button size="sm" variant="primary" icon={<Save className="h-4 w-4" />} onClick={save}>{t('common.save')}</Button>
        {canDelete && <IconButton size="sm" label={t('common.delete')} icon={<Trash2 className="h-4 w-4" />} onClick={async () => { const r = await api.fees.remove(fee.id); if (!r.ok) toast(t('common.unknownError', { detail: r.error }), 'error'); onChanged() }} />}
      </div>
    </div>
  )
}

function Prices() {
  const { t } = useI18n()
  const { settings, updateSettings } = useApp()
  return (
    <div className="max-w-2xl space-y-4">
      <Field label={t('settings.priceSchedule')} hint={t('settings.priceHint')}>
        <Select value={settings.priceCheckHours} onChange={(e) => void updateSettings({ priceCheckHours: Number(e.target.value) as 0 | 6 | 12 | 24 })} className="w-60">
          <option value={0}>{t('prices.scheduleOff')}</option>
          {[6, 12, 24].map((h) => <option key={h} value={h}>{t('prices.scheduleEvery', { n: h })}</option>)}
        </Select>
      </Field>
      <Banner tone="info">{t('prices.politeNote')}</Banner>
      <Banner tone="warning">{t('prices.tosNote')}</Banner>
    </div>
  )
}

function Ai() {
  const { t } = useI18n()
  const { settings, updateSettings } = useApp()
  const toast = useToast()
  const status = useLoad(() => api.ai.status(), [], { live: false })
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ tone: 'info' | 'danger'; text: string } | null>(null)
  const s = status.data
  return (
    <div className="max-w-2xl space-y-5">
      {s && !s.encryptionAvailable && <Banner tone="danger">{t('settings.ai.noEncryption')}</Banner>}
      <div className="flex items-center gap-2">
        <KeyRound className="h-5 w-5 text-muted" aria-hidden />
        <span className="font-semibold">{t('settings.ai.key')}</span>
        {s && <StatusPill tone={s.hasKey ? 'success' : 'neutral'} icon={s.hasKey}>{s.hasKey ? t('settings.ai.has') : t('settings.ai.none')}</StatusPill>}
      </div>
      <Field label={s?.hasKey ? t('settings.ai.replace') : t('settings.ai.set')} hint={t('settings.ai.keyHint')}>
        <Input type="password" dir="ltr" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value.trim())} placeholder="sk-ant-…" disabled={!!s && !s.encryptionAvailable} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon={<Save className="h-4 w-4" />} disabled={!key} loading={busy === 'save'} onClick={async () => {
          setBusy('save'); setMsg(null)
          const r = await api.ai.setKey(key)
          setBusy(null)
          if (r.ok) { setKey(''); status.reload(); toast(t('common.saved')) } else setMsg({ tone: 'danger', text: t(r.code ?? 'common.unknownError', { detail: r.error }) })
        }}>{t('settings.ai.set')}</Button>
        <Button icon={<FlaskConical className="h-4 w-4" />} disabled={!s?.hasKey} loading={busy === 'test'} onClick={async () => {
          setBusy('test'); setMsg(null)
          const r = await api.ai.testKey()
          setBusy(null)
          setMsg(r.ok ? { tone: 'info', text: t('settings.ai.ok') } : { tone: 'danger', text: t(r.code ?? 'common.unknownError', { detail: r.error }) })
        }}>{t('settings.ai.test')}</Button>
        {s?.hasKey && <Button variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { await api.ai.clearKey(); status.reload() }}>{t('settings.ai.clear')}</Button>}
        <Button variant="ghost" onClick={() => void api.app.openExternal('https://console.anthropic.com/')}>console.anthropic.com</Button>
      </div>
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}
      <Field label={t('settings.ai.model')} hint={t('writer.fallbackNote')}>
        <Select value={settings.aiModel} onChange={(e) => void updateSettings({ aiModel: e.target.value })} className="w-72">
          {AI_MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </Select>
      </Field>
    </div>
  )
}

function Data() {
  const { t } = useI18n()
  const toast = useToast()
  const info = useLoad(() => api.app.info(), [], { live: false })
  const [confirm, setConfirm] = useState<'reset' | 'restore' | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface/50 p-4">
        <Database className="mt-0.5 h-5 w-5 text-muted" aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold">{t('settings.data.folder')}</p>
          <p className="break-all text-sm text-muted" dir="ltr">{info.data?.dataPath}</p>
        </div>
      </div>
      <Row icon={<Download className="h-4 w-4" />} title={t('settings.data.backup')} hint={t('settings.data.backupHint')} action={<Button loading={busy === 'backup'} onClick={async () => { setBusy('backup'); const r = await api.data.backup(); setBusy(null); if (r?.ok) toast(t('settings.data.backedUp', { path: r.data })); else if (r) toast(t('common.unknownError', { detail: r.error }), 'error') }}>{t('settings.data.backup')}</Button>} />
      <Row icon={<Upload className="h-4 w-4" />} title={t('settings.data.restore')} hint={t('settings.data.restoreHint')} action={<Button onClick={() => setConfirm('restore')}>{t('settings.data.restore')}</Button>} />
      <Row icon={<Plus className="h-4 w-4" />} title={t('settings.data.demo')} hint={t('settings.data.demoHint')} action={<Button loading={busy === 'demo'} onClick={async () => { setBusy('demo'); const r = await api.data.loadDemo(); setBusy(null); toast(r.ok ? t('common.done') : t('common.unknownError', { detail: r.error }), r.ok ? 'success' : 'error') }}>{t('settings.data.demo')}</Button>} />
      <Row icon={<RotateCcw className="h-4 w-4" />} title={t('settings.data.reset')} hint={t('settings.data.resetHint')} action={<Button variant="danger" onClick={() => setConfirm('reset')}>{t('settings.data.reset')}</Button>} />
      <p className="text-xs text-muted">{t('settings.data.version', { v: info.data?.version ?? '' })} · {info.data?.platform}</p>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'reset' ? t('settings.data.reset') : t('settings.data.restore')}
        body={confirm === 'reset' ? t('settings.data.resetConfirm') : t('settings.data.restoreConfirm')}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        busy={busy === 'confirm'}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          setBusy('confirm')
          const r = confirm === 'reset' ? await api.data.reset() : await api.data.restore()
          setBusy(null)
          setConfirm(null)
          if (r && !r.ok) toast(t('common.unknownError', { detail: r.error }), 'error')
          else if (r) toast(t('common.done'))
        }}
      />
    </div>
  )
}

function Row({ icon, title, hint, action }: { icon: ReactNode; title: string; hint: string; action: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-border pb-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-highlight/10 text-gold ring-1 ring-highlight/40" aria-hidden>{icon}</span>
      <div className="min-w-[240px] flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {action}
    </div>
  )
}
