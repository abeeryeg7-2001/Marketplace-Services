import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Bell, Calculator, CheckCheck, Languages, LayoutDashboard, Moon, Package, PenLine, Settings as SettingsIcon, ShoppingCart, Sun, TrendingDown, Upload } from 'lucide-react'
import type { Alert } from '@shared/types'
import { formatMoney } from '@shared/money'
import { timeAgo } from '@shared/dates'
import { useI18n } from '@/i18n'
import { api, useLoad } from '@/lib/api'
import { match, navigate, useRoute } from '@/lib/router'
import { useApp } from '@/state'
import { Button, Spinner, cn, focusRing } from '@/ui/core'
import { Dialog } from '@/ui/overlay'
import { ConstellationField } from '@/components/ui/constellation-field'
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

interface NavItem { to: string; key: string; matchPrefix: string; icon: ReactNode }

export function Shell() {
  const { t, lang } = useI18n()
  const { settings, updateSettings } = useApp()
  const route = useRoute()
  const [alertsOpen, setAlertsOpen] = useState(false)
  const unread = useLoad(() => api.alerts.list(true), [])
  useEffect(() => api.on('alerts:new', () => unread.reload()), [unread.reload])
  const still = useReducedMotion()

  const icon = (I: typeof Bell) => <I className="h-[18px] w-[18px]" />
  const groups: Array<{ label: string; items: NavItem[] }> = [
    { label: t('nav.overview'), items: [
      { to: '/', key: 'nav.dashboard', matchPrefix: '/', icon: icon(LayoutDashboard) },
      { to: '/products', key: 'nav.products', matchPrefix: '/products', icon: icon(Package) },
      { to: '/orders', key: 'nav.orders', matchPrefix: '/orders', icon: icon(ShoppingCart) },
      { to: '/import', key: 'nav.import', matchPrefix: '/import', icon: icon(Upload) }
    ] },
    { label: t('nav.tools'), items: [
      { to: '/prices', key: 'nav.prices', matchPrefix: '/prices', icon: icon(TrendingDown) },
      { to: '/calculator', key: 'nav.calculator', matchPrefix: '/calculator', icon: icon(Calculator) },
      { to: '/writer', key: 'nav.writer', matchPrefix: '/writer', icon: icon(PenLine) }
    ] }
  ]
  const isActive = (item: NavItem) => (item.matchPrefix === '/' ? route.path === '/' : route.path.startsWith(item.matchPrefix))
  const unreadCount = unread.data?.length ?? 0
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const navLink = (item: NavItem) => {
    const active = isActive(item)
    return (
      <a
        key={item.to}
        href={`#${item.to}`}
        aria-current={active ? 'page' : undefined}
        className={cn('group relative flex min-h-[42px] items-center gap-3 rounded-md px-3 text-base transition-colors duration-fast', focusRing,
          active ? 'font-semibold text-on-slab' : 'text-on-slab-muted hover:bg-on-slab/[0.06] hover:text-on-slab')}
      >
        {/* the lit plate slides from the old page to the new one */}
        {active && (
          <motion.span
            layoutId="nav-plate"
            transition={still ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
            aria-hidden
            className="absolute inset-0 rounded-md bg-highlight/[0.14] ring-1 ring-inset ring-highlight/30"
          >
            <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-highlight shadow-[0_0_12px_rgb(var(--c-highlight))]" />
          </motion.span>
        )}
        <span aria-hidden className={cn('relative transition-colors', active ? 'text-highlight' : 'text-on-slab-muted group-hover:text-on-slab')}>{item.icon}</span>
        <span className="relative">{t(item.key)}</span>
      </a>
    )
  }

  return (
    <div className="relative flex h-full">
      {/* the night sky behind everything: two slow lights and a live constellation (21st.dev Constellation Field) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 end-[-10%] h-[38rem] w-[38rem] animate-drift rounded-full bg-highlight/[0.07] blur-3xl" />
        <div className="absolute -bottom-48 start-[20%] h-[34rem] w-[34rem] animate-drift rounded-full bg-accent/[0.06] blur-3xl [animation-delay:-11s]" />
        <ConstellationField density={0.7} opacity={0.55} />
      </div>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <aside className="on-slab lit-edge relative z-10 my-3 ms-3 flex w-sidebar shrink-0 flex-col overflow-hidden rounded-xl border border-on-slab/10 bg-slab/[0.94] text-on-slab shadow-pop backdrop-blur-xl">
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <Mark className="h-11 w-11 drop-shadow-[0_0_14px_rgb(230_200_121/0.45)]" />
          <div className="min-w-0">
            <span className="block font-display text-[30px] leading-none text-on-slab">{t('app.name')}</span>
            <span className="label-caps mt-1 block text-on-slab-muted">{t('app.short')}</span>
          </div>
        </div>
        <nav aria-label={t('nav.main')} className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="label-caps mb-2 px-3 text-on-slab-muted">{g.label}</p>
              <div className="space-y-1">{g.items.map(navLink)}</div>
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-on-slab/10 px-3 pb-4 pt-3">
          <button type="button" onClick={() => setAlertsOpen(true)} className={cn('group flex min-h-[42px] w-full items-center gap-3 rounded-md px-3 text-base text-on-slab-muted transition-colors hover:bg-on-slab/[0.06] hover:text-on-slab', focusRing)}>
            <Bell className="h-[18px] w-[18px]" aria-hidden />
            <span className="flex-1 text-start">{t('nav.alerts')}</span>
            {unreadCount > 0 && <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-bold text-on-highlight shadow-glow" aria-label={`${unreadCount}`}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          {navLink({ to: '/settings', key: 'nav.settings', matchPrefix: '/settings', icon: icon(SettingsIcon) })}
          <div className="flex gap-2 pt-3">
            <button type="button" onClick={() => void updateSettings({ lang: lang === 'ar' ? 'en' : 'ar' })} className={cn('flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-on-slab/20 text-sm font-semibold text-on-slab transition-colors hover:border-highlight/60', focusRing)} lang={lang === 'ar' ? 'en' : 'ar'}>
              <Languages className="h-4 w-4" aria-hidden />
              {t('nav.language')}
            </button>
            <button type="button" onClick={() => void updateSettings({ theme: dark ? 'light' : 'dark' })} aria-label={t('nav.theme')} title={t('nav.theme')} className={cn('flex h-10 w-10 items-center justify-center rounded-full border border-on-slab/20 text-on-slab transition-colors hover:border-highlight/60 hover:text-highlight', focusRing)}>
              {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="relative z-10 min-w-0 flex-1 overflow-y-auto focus:outline-none">
        <div className="mx-auto max-w-content px-8 pb-14 pt-10">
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
              className={cn('flex w-full items-start gap-3 rounded-md border border-border bg-surface-2/40 p-3 text-start transition-colors hover:border-highlight/40 hover:bg-surface-2', focusRing, a.readAt && 'opacity-70')}
            >
              <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', a.readAt ? 'border-[1.5px] border-muted' : cn(tone(a.kind), 'shadow-glow'))} aria-hidden />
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
