import { useState } from 'react'
import { Boxes, PackageX, Plus, RefreshCw, ShoppingBag, Trash2, Wallet } from 'lucide-react'
import type { Lang } from '@shared/types'
import { formatMoney } from '@shared/money'
import { I18nProvider, useI18n } from '@/i18n'
import { Banner, Button, Card, CardTitle, EmptyState, IconButton, Kpi, MarketDot, PageHeader, ProgressBar, StatTile, StatusPill } from '@/ui/core'
import { CharCounter, Checkbox, Field, Input, SearchBar, Select, Textarea, Toggle } from '@/ui/form'
import { FilterChips, TabPanel, Tabs } from '@/ui/nav'
import { DataTable } from '@/ui/table'
import { LineChartCard } from '@/ui/chart'
import { Dialog } from '@/ui/overlay'

/** The design-system check: every primitive in isolation. Open with #/design. */
export function DesignPage() {
  const [lang, setLang] = useState<Lang>('ar')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  document.documentElement.dataset.theme = theme
  return (
    <I18nProvider lang={lang}>
      <div className="mx-auto max-w-content p-6">
        <div className="mb-4 flex gap-2">
          <Button size="sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'العربية'}</Button>
          <Button size="sm" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme}</Button>
        </div>
        <Showcase />
      </div>
    </I18nProvider>
  )
}

function Showcase() {
  const { t, lang } = useI18n()
  const [chip, setChip] = useState('all')
  const [tab, setTab] = useState<'details' | 'stores' | 'prices'>('details')
  const [on, setOn] = useState(true)
  const [q, setQ] = useState('')
  const [dialog, setDialog] = useState(false)
  const days = Array.from({ length: 14 }, (_, i) => `2026-11-${String(i + 10).padStart(2, '0')}`)
  const data = days.map((d, i) => ({ date: d, a: 120000 + Math.round(Math.sin(i / 2) * 40000 + i * 3000), n: 60000 + Math.round(Math.cos(i / 3) * 20000 + i * 1500) }))
  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} actions={<><Button icon={<RefreshCw className="h-4 w-4" />}>{t('common.refresh')}</Button><Button variant="primary" icon={<Plus className="h-4 w-4" />}>{t('products.new')}</Button></>} />
      <div className="grid grid-cols-4 gap-4">
        <StatTile label={t('dashboard.sales')} value={formatMoney(2456200, 'EGP', lang)} hint={t('dashboard.vsPrevious', { change: '+12%' })} icon={<Wallet className="h-4 w-4" />} tone="accent" />
        <StatTile label={t('dashboard.orders')} value="201" icon={<ShoppingBag className="h-4 w-4" />} tone="success" />
        <StatTile label={t('products.stats.issues')} value="8" icon={<Boxes className="h-4 w-4" />} tone="warning" />
        <StatTile label={t('products.stats.out')} value="2" icon={<PackageX className="h-4 w-4" />} tone="danger" />
      </div>
      <Card>
        <CardTitle>Buttons · Pills · Chips</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">{t('common.save')}</Button>
          <Button variant="accent">{t('prices.checkAll')}</Button>
          <Button>{t('common.cancel')}</Button>
          <Button variant="ghost">{t('common.edit')}</Button>
          <Button variant="danger" icon={<Trash2 className="h-4 w-4" />}>{t('common.delete')}</Button>
          <Button variant="primary" loading>{t('common.saving')}</Button>
          <Button disabled>{t('common.add')}</Button>
          <IconButton label={t('common.refresh')} icon={<RefreshCw className="h-4 w-4" />} variant="outline" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <StatusPill tone="success" icon>{t('orderStatus.shipped')}</StatusPill>
          <StatusPill tone="warning" icon>{t('orderStatus.pending')}</StatusPill>
          <StatusPill tone="danger" icon>{t('orderStatus.cancelled')}</StatusPill>
          <StatusPill tone="neutral">{t('listingStatus.inactive')}</StatusPill>
          <StatusPill tone="accent">{t('prices.kind.own')}</StatusPill>
        </div>
        <div className="mt-4">
          <FilterChips label={t('dashboard.storeFilter')} value={chip} onChange={setChip} options={[{ value: 'all', label: t('dashboard.allStores') }, { value: 'a', label: t('marketplace.amazon'), dot: <MarketDot marketplace="amazon" /> }, { value: 'n', label: t('marketplace.noon'), dot: <MarketDot marketplace="noon" /> }]} />
        </div>
      </Card>
      <Card>
        <Tabs idBase="demo" label="tabs" value={tab} onChange={setTab} tabs={[{ value: 'details', label: t('editor.tabs.details') }, { value: 'stores', label: t('editor.tabs.stores') }, { value: 'prices', label: t('editor.tabs.prices') }]} />
        <TabPanel idBase="demo" value={tab}>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('editor.nameAr')} hint={t('editor.nameHint')}><Input defaultValue="سماعة لاسلكية" /></Field>
            <Field label={t('editor.sku')} error={t('editor.errors.skuTaken')}><Input defaultValue="SKU-001" dir="ltr" /></Field>
            <Field label={t('editor.fulfilment')}><Select><option>FBA</option><option>FBM</option></Select></Field>
            <Field label={t('editor.price')} optionalLabel={t('common.optional')}><Input inputMode="decimal" dir="ltr" placeholder="299.00" /></Field>
            <Field label={t('editor.notes')} className="col-span-2"><Textarea rows={2} /></Field>
            <div className="col-span-2"><CharCounter count={182} limit={200} text={t('writer.chars', { n: 182, limit: 200 })} /></div>
            <Toggle checked={on} onChange={setOn} label={t('editor.watchOwn')} hint={t('editor.watchOwnHint')} />
            <Checkbox checked={on} onChange={setOn} label={t('setup.demo')} hint={t('setup.demoHint')} />
          </div>
        </TabPanel>
      </Card>
      <div className="flex gap-3"><SearchBar value={q} onChange={setQ} label={t('products.searchLabel')} placeholder={t('products.searchPlaceholder')} clearLabel={t('common.clear')} /><Button onClick={() => setDialog(true)}>Dialog</Button></div>
      <Banner tone="warning" title={t('prices.title')}>{t('prices.politeNote')}</Banner>
      <Banner tone="danger">{t('settings.ai.noEncryption')}</Banner>
      <ProgressBar value={3} max={8} label={t('prices.checking', { done: 3, total: 8 })} />
      <LineChartCard title={t('dashboard.chartTitle')} caption={t('dashboard.chartCaption')} xKey="date" data={data} series={[{ key: 'a', name: t('marketplace.amazon'), slot: 1 }, { key: 'n', name: t('marketplace.noon'), slot: 2 }]} formatX={(x) => x.slice(5)} formatValue={(v) => formatMoney(v, 'EGP', lang)} emptyText={t('dashboard.chartEmpty')} labels={{ chart: t('common.chart'), table: t('common.table'), legend: t('chart.legend'), date: t('chart.date') }} />
      <Card>
        <dl className="grid grid-cols-4 gap-4"><Kpi label={t('dashboard.storeCard.orders')} value="178" /><Kpi label={t('dashboard.storeCard.sales')} value={formatMoney(2333400, 'EGP', lang)} /><Kpi label={t('dashboard.storeCard.aov')} value={formatMoney(13100, 'EGP', lang)} /><Kpi label={t('dashboard.storeCard.products')} value="1,855" /></dl>
      </Card>
      <Card>
        <DataTable caption="demo" rowKey={(r) => r.id} rows={[{ id: '1', name: 'Wireless earbuds', sku: 'EB-01', qty: 20 }, { id: '2', name: 'حافظة هاتف', sku: 'PC-07', qty: 0 }]} columns={[{ key: 'n', header: t('products.col.product'), cell: (r) => <span dir="auto">{r.name}</span> }, { key: 's', header: 'SKU', cell: (r) => <span dir="ltr">{r.sku}</span> }, { key: 'q', header: t('products.col.stock'), numeric: true, cell: (r) => r.qty }]} />
      </Card>
      <Card><EmptyState icon={<Boxes className="h-6 w-6" />} title={t('products.emptyTitle')} body={t('products.emptyBody')} action={<Button variant="primary">{t('products.new')}</Button>} /></Card>
      <Dialog open={dialog} onClose={() => setDialog(false)} title={t('prices.addTitle')} closeLabel={t('common.close')} footer={<><Button onClick={() => setDialog(false)}>{t('common.cancel')}</Button><Button variant="primary">{t('common.save')}</Button></>}>
        <Field label={t('prices.url')} hint={t('prices.urlHint')}><Input dir="ltr" placeholder="https://www.amazon.eg/dp/…" /></Field>
      </Dialog>
    </div>
  )
}
