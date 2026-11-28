import { lazy, Suspense, useEffect, useState } from 'react'
import { Bell, Languages, Moon, Sun, CheckCheck } from 'lucide-react'
import type { Alert } from '@shared/types'
import { formatMoney } from '@shared/money'
import { timeAgo } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { match, navigate, useRoute } from '@/lib/router'
import { useApp } from '@/state'
import { Button, Spinner, cn, focusRing } from '@/ui/core'
import { Dialog } from '@/ui/overlay'
import { Mark, TileStar } from './Mark'
import { ErrorBoundary } from './ErrorBoundary'

const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const ProductsPage = lazy(() => import('@/pages/ProductsPage').then((m) => ({ default: m.ProductsPage })))
const ProductEditorPage = lazy(() => import('@/pages/ProductEditorPage').then((m) => ({ default: m.ProductEditorPage })))
const OrdersPage = lazy(() => import('@/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })))
const ImportPage = lazy(() => import('@/pages/ImportPage').then((m) => ({ default: m.ImportPage })))
const PricesPage = lazy(() => import('@/pages/PricesPage').then((m) => ({ default: m.PricesPage })))
const CalculatorPage = lazy(() => import('@/pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })))
const WriterPage = lazy(() => import('@/pages/WriterPage').then((m) => ({ default: m.WriterPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))

interface NavItem { to: string; key: string; matchPrefix: string }

export function Shell() {
  const { t, lang } = useI18n()
  const { settings, updateSettings } = useApp()
  const route = useRoute()
  const [alertsOpen, setAlertsOpen] = useState(false)
  const unread = useLoad(() => api.alerts.list(true), [])
  useEffect(() => api.on('alerts:new', () => unread.reload()), [unread.reload])

  const groups: Array<{ label: string; items: NavItem[] }> = [
    { label: t('nav.overview'), items: [
      { to: '/', key: 'nav.dashboard', matchPrefix: '/' },
      { to: '/products', key: 'nav.products', matchPrefix: '/products' },
      { to: '/orders', key: 'nav.orders', matchPrefix: '/orders' },
      { to: '/import', key: 'nav.import', matchPrefix: '/import' }
    ] },
    { label: t('nav.tools'), items: [
      { to: '/prices', key: 'nav.prices', matchPrefix: '/prices' },
      { to: '/calculator', key: 'nav.calculator', matchPrefix: '/calculator' },
      { to: '/writer', key: 'nav.writer', matchPrefix: '/writer' }
    ] }
  ]
  const isActive = (item: NavItem) => (item.matchPrefix === '/' ? route.path === '/' : route.path.startsWith(item.matchPrefix))
  const unreadCount = unread.data?.length ?? 0
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const NavLink = ({ item }: { item: NavItem }) => {
    const active = isActive(item)
    return (
      <a
        href={`#${item.to}`}
        aria-current={active ? 'page' : undefined}
        className={cn('flex min-h-[44px] items-center gap-3 border px-3 text-base transition-colors duration-fast', focusRing,
          active ? 'border-on-highlight bg-highlight font-semibold text-on-highlight' : 'border-transparent text-on-slab hover:bg-on-slab/10')}
      >
        {/* tile marker: a filled diamond for the current page, an outlined one otherwise */}
        <span aria-hidden className={cn('shrink-0 rotate-45', active ? 'h-2.5 w-2.5 bg-on-highlight' : 'h-2 w-2 border-[1.5px] border-on-slab')} />
        {t(item.key)}
      </a>
    )
  }

  return (
    <div className="flex h-full">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:border focus:border-border focus:bg-surface focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <aside className="on-slab relative flex w-sidebar shrink-0 flex-col overflow-hidden bg-slab text-on-slab">
        <TileStar className="tile-star -bottom-[60px] -end-[60px]" />
        <div className="relative flex items-center gap-2.5 px-5 pb-4 pt-6">
          <Mark className="h-9 w-9" />
          <span className="font-display text-xl font-extrabold leading-none">{t('app.name')}</span>
        </div>
        <nav aria-label={t('nav.main')} className="relative flex-1 space-y-5 overflow-y-auto px-4 py-2">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 px-3 text-xs font-semibold text-on-slab-muted">{g.label}</p>
              <div className="space-y-1">{g.items.map((i) => <NavLink key={i.to} item={i} />)}</div>
            </div>
          ))}
        </nav>
        <div className="relative space-y-1 border-t border-on-slab/40 px-4 pb-4 pt-3">
          <button type="button" onClick={() => setAlertsOpen(true)} className={cn('flex min-h-[44px] w-full items-center gap-3 px-3 text-base text-on-slab hover:bg-on-slab/10', focusRing)}>
            <Bell className="h-[18px] w-[18px]" aria-hidden />
            <span className="flex-1 text-start">{t('nav.alerts')}</span>
            {unreadCount > 0 && <span className="inline-flex h-7 min-w-[28px] items-center justify-center bg-highlight px-1.5 text-xs font-extrabold text-on-highlight" aria-label={`${unreadCount}`}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          <NavLink item={{ to: '/settings', key: 'nav.settings', matchPrefix: '/settings' }} />
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => void updateSettings({ lang: lang === 'ar' ? 'en' : 'ar' })} className={cn('flex h-11 flex-1 items-center justify-center gap-2 border border-on-slab text-sm font-semibold text-on-slab hover:bg-on-slab/10', focusRing)} lang={lang === 'ar' ? 'en' : 'ar'}>
              <Languages className="h-4 w-4" aria-hidden />
              {t('nav.language')}
            </button>
            <button type="button" onClick={() => void updateSettings({ theme: dark ? 'light' : 'dark' })} aria-label={t('nav.theme')} title={t('nav.theme')} className={cn('flex h-11 w-11 items-center justify-center border border-on-slab text-on-slab hover:bg-on-slab/10', focusRing)}>
              {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
        <div className="mx-auto max-w-content px-10 pb-12 pt-8">
          <Suspense fallback={<div className="py-20 text-center"><Spinner label={t('common.loading')} /></div>}>
            <ErrorBoundary resetKey={route.path} title={t('common.unknownError', { detail: '' })} retry={t('common.retry')}>
              <Routes path={route.path} />
            </ErrorBoundary>
          </Suspense>
        </div>
      </main>
      <AlertsDrawer open={alertsOpen} onClose={() => { setAlertsOpen(false); unread.reload() }} />
    </div>
  )
}

function Routes({ path }: { path: string }) {
  if (path === '/' || path === '') return <DashboardPage />
  if (path === '/products') return <ProductsPage />
  if (path === '/products/new') return <ProductEditorPage id={null} />
  const p = match('/products/:id', path)
  if (p) return <ProductEditorPage id={p.id} />
  if (path === '/orders') return <OrdersPage />
  if (path === '/import') return <ImportPage />
  if (path === '/prices') return <PricesPage />
  if (path === '/calculator') return <CalculatorPage />
  if (path === '/writer') return <WriterPage />
  if (path === '/settings') return <SettingsPage />
  navigate('/')
  return null
}

export function useAlertText() {
  const { t, lang, storeName } = useI18n()
  return (a: Alert) => {
    const p = a.params as Record<string, string | number>
    const money = (m: unknown) => (typeof m === 'number' ? formatMoney(m, String(p.currency || 'EGP'), lang) : '')
    const store = p.marketplace ? storeName(p.marketplace as 'amazon' | 'noon', p.country as 'EG' | 'SA' | 'AE') : ''
    return t(`alerts.${a.kind}`, { ...p, store, price: money(p.priceMinor), own: money(p.ownMinor), from: money(p.fromMinor), to: money(p.toMinor) })
  }
}

function AlertsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useI18n()
  const all = useLoad(() => (open ? api.alerts.list(false) : Promise.resolve([] as Alert[])), [open])
  const text = useAlertText()
  const tone = (k: Alert['kind']) => (k === 'out_of_stock' || k === 'undercut' || k === 'blocked' ? 'bg-danger' : k === 'low_stock' ? 'bg-highlight' : 'bg-accent')
  return (
    <Dialog open={open} onClose={onClose} title={t('alerts.title')} closeLabel={t('common.close')} drawer
      footer={all.data?.some((a) => !a.readAt) ? <Button size="sm" icon={<CheckCheck className="h-4 w-4" />} onClick={async () => { await api.alerts.markAllRead(); all.reload() }}>{t('alerts.markAll')}</Button> : undefined}>
      {all.data && all.data.length === 0 && <p className="py-10 text-center text-muted">{t('alerts.empty')}</p>}
      <ul className="space-y-2">
        {all.data?.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={async () => {
                await api.alerts.markRead(a.id)
                onClose()
                if (a.productId) navigate(`/products/${a.productId}`)
                else navigate('/prices')
              }}
              className={cn('flex w-full items-start gap-3 border border-border bg-surface p-3 text-start hover:bg-surface-2', focusRing, a.readAt && 'opacity-70')}
            >
              <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45', a.readAt ? 'border-[1.5px] border-muted' : tone(a.kind))} aria-hidden />
              <span className="flex-1">
                <span className="block text-base text-text" dir="auto">{text(a)}</span>
                <span className="mt-0.5 block text-xs text-muted">{timeAgo(a.createdAt, lang)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
