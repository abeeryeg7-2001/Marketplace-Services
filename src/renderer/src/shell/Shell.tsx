import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Bell, Calculator, LayoutDashboard, Languages, Moon, Package, PenLine, Settings as SettingsIcon, ShoppingCart, Sun, TrendingDown, Upload, CheckCheck } from 'lucide-react'
import type { Alert } from '@shared/types'
import { formatMoney } from '@shared/money'
import { timeAgo } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { match, navigate, useRoute } from '@/lib/router'
import { useApp } from '@/state'
import { Button, Spinner, cn, focusRing } from '@/ui/core'
import { Dialog } from '@/ui/overlay'
import { Mark } from './Mark'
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

interface NavItem { to: string; key: string; icon: ReactNode; matchPrefix: string }

export function Shell() {
  const { t, lang } = useI18n()
  const { settings, updateSettings } = useApp()
  const route = useRoute()
  const [alertsOpen, setAlertsOpen] = useState(false)
  const unread = useLoad(() => api.alerts.list(true), [])
  useEffect(() => api.on('alerts:new', () => unread.reload()), [unread.reload])

  const groups: Array<{ label: string; items: NavItem[] }> = [
    { label: t('nav.overview'), items: [
      { to: '/', key: 'nav.dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" />, matchPrefix: '/' },
      { to: '/products', key: 'nav.products', icon: <Package className="h-[18px] w-[18px]" />, matchPrefix: '/products' },
      { to: '/orders', key: 'nav.orders', icon: <ShoppingCart className="h-[18px] w-[18px]" />, matchPrefix: '/orders' },
      { to: '/import', key: 'nav.import', icon: <Upload className="h-[18px] w-[18px]" />, matchPrefix: '/import' }
    ] },
    { label: t('nav.tools'), items: [
      { to: '/prices', key: 'nav.prices', icon: <TrendingDown className="h-[18px] w-[18px]" />, matchPrefix: '/prices' },
      { to: '/calculator', key: 'nav.calculator', icon: <Calculator className="h-[18px] w-[18px]" />, matchPrefix: '/calculator' },
      { to: '/writer', key: 'nav.writer', icon: <PenLine className="h-[18px] w-[18px]" />, matchPrefix: '/writer' }
    ] }
  ]
  const isActive = (item: NavItem) => (item.matchPrefix === '/' ? route.path === '/' : route.path.startsWith(item.matchPrefix))
  const unreadCount = unread.data?.length ?? 0
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const NavLink = ({ item }: { item: NavItem }) => (
    <a
      href={`#${item.to}`}
      aria-current={isActive(item) ? 'page' : undefined}
      className={cn('flex h-10 items-center gap-3 rounded-md px-3 text-base font-medium transition-colors duration-fast', focusRing,
        isActive(item) ? 'bg-primary text-on-primary' : 'text-text hover:bg-surface-2')}
    >
      <span aria-hidden>{item.icon}</span>
      {t(item.key)}
    </a>
  )

  return (
    <div className="flex h-full">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <aside className="flex w-sidebar shrink-0 flex-col border-e border-border bg-surface">
        <div className="flex h-header items-center gap-2.5 px-5">
          <Mark className="h-8 w-8" />
          <span className="text-md font-bold text-text">{t('app.name')}</span>
        </div>
        <nav aria-label={t('nav.main')} className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 px-3 text-xs font-semibold text-muted">{g.label}</p>
              <div className="space-y-1">{g.items.map((i) => <NavLink key={i.to} item={i} />)}</div>
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-border p-3">
          <button type="button" onClick={() => setAlertsOpen(true)} className={cn('flex h-10 w-full items-center gap-3 rounded-md px-3 text-base font-medium text-text hover:bg-surface-2', focusRing)}>
            <Bell className="h-[18px] w-[18px]" aria-hidden />
            <span className="flex-1 text-start">{t('nav.alerts')}</span>
            {unreadCount > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-on-danger" aria-label={`${unreadCount}`}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          <NavLink item={{ to: '/settings', key: 'nav.settings', icon: <SettingsIcon className="h-[18px] w-[18px]" />, matchPrefix: '/settings' }} />
          <div className="flex gap-1 pt-1">
            <button type="button" onClick={() => void updateSettings({ lang: lang === 'ar' ? 'en' : 'ar' })} className={cn('flex h-9 flex-1 items-center justify-center gap-2 rounded-md border border-border text-sm font-semibold hover:bg-surface-2', focusRing)} lang={lang === 'ar' ? 'en' : 'ar'}>
              <Languages className="h-4 w-4" aria-hidden />
              {t('nav.language')}
            </button>
            <button type="button" onClick={() => void updateSettings({ theme: dark ? 'light' : 'dark' })} aria-label={t('nav.theme')} title={t('nav.theme')} className={cn('flex h-9 w-9 items-center justify-center rounded-md border border-border hover:bg-surface-2', focusRing)}>
              {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
        <div className="mx-auto max-w-content px-6 py-6">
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
  const tone = (k: Alert['kind']) => (k === 'out_of_stock' || k === 'undercut' || k === 'blocked' ? 'bg-danger' : k === 'low_stock' ? 'bg-warning' : 'bg-accent')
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
              className={cn('flex w-full items-start gap-3 rounded-md border border-border p-3 text-start hover:bg-surface-2', focusRing, a.readAt && 'opacity-70')}
            >
              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', a.readAt ? 'bg-border' : tone(a.kind))} aria-hidden />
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
