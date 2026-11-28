import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react'
import type { Marketplace } from '@shared/types'

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary/90',
  accent: 'bg-accent text-on-accent hover:bg-accent/90',
  outline: 'bg-surface text-text border border-border hover:bg-surface-2',
  ghost: 'bg-transparent text-text hover:bg-surface-2',
  danger: 'bg-danger text-on-danger hover:bg-danger/90'
}
const SIZE: Record<Size, string> = { sm: 'h-8 px-3 text-sm gap-1.5', md: 'h-10 px-4 text-base gap-2' }

export const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'outline', size = 'md', loading = false, icon, className, children, disabled, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-semibold transition-colors duration-fast',
        'disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        VARIANT[variant],
        SIZE[size],
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
})

export function IconButton({ label, icon, size = 'md', variant = 'ghost', className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: ReactNode; size?: Size; variant?: Variant }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex items-center justify-center rounded-md transition-colors duration-fast disabled:opacity-50', focusRing, VARIANT[variant], size === 'sm' ? 'h-8 w-8' : 'h-10 w-10', className)}
      {...rest}
    >
      {icon}
    </button>
  )
}

export function Card({ children, className, as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' } & Record<string, unknown>) {
  return (
    <As className={cn('rounded-lg border border-border bg-surface p-5 shadow-card', className)} {...rest}>
      {children}
    </As>
  )
}

export function CardTitle({ children, action, id }: { children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id={id} className="text-md font-semibold text-text">{children}</h2>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-text">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function StatTile({ label, value, hint, icon, tone = 'neutral', loading }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent'; loading?: boolean }) {
  const chip = { neutral: 'bg-surface-2 text-text', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', danger: 'bg-danger-soft text-danger', accent: 'bg-accent-soft text-accent' }[tone]
  return (
    <div className={cn('rounded-lg border border-border bg-surface p-5 shadow-card transition-opacity', loading && 'opacity-60')} aria-busy={loading || undefined}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted">{label}</p>
        {icon && <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-md', chip)} aria-hidden>{icon}</span>}
      </div>
      <p className="mt-2 text-display font-bold text-text" dir="ltr" style={{ textAlign: 'start' }}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent'
export function StatusPill({ tone, children, icon }: { tone: PillTone; children: ReactNode; icon?: boolean }) {
  const cls = { success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', danger: 'bg-danger-soft text-danger', neutral: 'bg-surface-2 text-muted', accent: 'bg-accent-soft text-accent' }[tone]
  const Icon = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, neutral: null, accent: Info }[tone]
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', cls)}>
      {icon && Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  )
}

export function Banner({ tone = 'info', title, children, action }: { tone?: 'info' | 'warning' | 'danger'; title?: string; children: ReactNode; action?: ReactNode }) {
  const cls = { info: 'bg-accent-soft text-text border-accent/30', warning: 'bg-warning-soft text-text border-warning/30', danger: 'bg-danger-soft text-text border-danger/30' }[tone]
  const Icon = { info: Info, warning: AlertTriangle, danger: XCircle }[tone]
  const iconCls = { info: 'text-accent', warning: 'text-warning', danger: 'text-danger' }[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'note'} className={cn('flex items-start gap-3 rounded-md border px-4 py-3 text-base', cls)}>
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconCls)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={cn(title && 'mt-0.5', 'text-sm leading-relaxed')}>{children}</div>
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted" aria-hidden>{icon}</div>}
      <p className="text-md font-semibold text-text">{title}</p>
      {body && <p className="mt-1 max-w-md text-base text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="text-sm">{label}</span>
    </span>
  )
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <div className="mb-1 text-sm text-muted">{label}</div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="h-full rounded-full bg-accent transition-[width] duration-base" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Marketplaces are named in text with a fixed colour dot. No logos. */
export function MarketDot({ marketplace }: { marketplace: Marketplace }) {
  return <span aria-hidden className={cn('inline-block h-2.5 w-2.5 shrink-0 rounded-full', marketplace === 'amazon' ? 'bg-series-1' : 'bg-series-2')} />
}

export function Kpi({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-md font-semibold text-text" dir="ltr" style={{ textAlign: 'start' }}>{value}</dd>
    </div>
  )
}
