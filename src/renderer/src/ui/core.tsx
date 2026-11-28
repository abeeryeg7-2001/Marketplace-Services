import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react'
import type { Marketplace } from '@shared/types'
import { STAR } from './star'

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

// Zellige: every button is a tile with a 2px ink edge; ghost keeps the edge invisible until hover.
const VARIANT: Record<Variant, string> = {
  primary: 'border-primary bg-primary text-on-primary hover:bg-primary/85',
  accent: 'border-border bg-accent text-on-accent hover:bg-accent/90',
  outline: 'border-border bg-surface text-text hover:bg-surface-2',
  ghost: 'border-transparent bg-transparent text-text hover:border-border hover:bg-surface-2',
  danger: 'border-border bg-danger text-on-danger hover:bg-danger/90'
}
const SIZE: Record<Size, string> = { sm: 'h-9 px-3 text-sm gap-1.5', md: 'h-11 px-4 text-base gap-2' }

/** Focus is a 3px outline set globally in index.css (accent; saffron on the green slab). This keeps it on for custom controls. */
export const focusRing = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2'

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
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap border font-semibold transition-colors duration-fast',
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
      className={cn('inline-flex shrink-0 items-center justify-center border transition-colors duration-fast disabled:opacity-50', focusRing, VARIANT[variant], size === 'sm' ? 'h-9 w-9' : 'h-11 w-11', className)}
      {...rest}
    >
      {icon}
    </button>
  )
}

export function Card({ children, className, as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' } & Record<string, unknown>) {
  return (
    <As className={cn('border border-border bg-surface p-5', className)} {...rest}>
      {children}
    </As>
  )
}

/** A card's title sits on a full-width band, like the glazed border row of a tile panel. Use inside a p-5 Card. */
export function CardTitle({ children, action, id, tone = 'sand' }: { children: ReactNode; action?: ReactNode; id?: string; tone?: 'sand' | 'slab' }) {
  return (
    <div className={cn('-mx-5 -mt-5 mb-4 flex min-h-[52px] items-center justify-between gap-3 border-b border-border px-5 py-2', tone === 'slab' ? 'bg-slab text-on-slab' : 'bg-surface-2 text-text')}>
      <h2 id={id} className="text-lg">{children}</h2>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-hero text-text">{title}</h1>
        {subtitle && <p className="mt-1.5 text-md font-normal text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** Solid glazed tiles. Colour is decoration plus grouping; the label always says what the number is. */
export type TileTone = 'saffron' | 'clay' | 'green' | 'sand'
const TILE: Record<TileTone, string> = {
  saffron: 'bg-highlight text-on-highlight',
  clay: 'bg-danger text-on-danger',
  green: 'bg-slab text-on-slab',
  sand: 'bg-surface-2 text-text'
}

export function StatTile({ label, value, hint, icon, tone = 'sand', loading }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: TileTone; loading?: boolean }) {
  return (
    <div className={cn('relative overflow-hidden border border-border px-5 pb-4 pt-4 transition-opacity [container-type:inline-size]', TILE[tone], loading && 'opacity-60')} aria-busy={loading || undefined}>
      <svg aria-hidden focusable="false" viewBox="0 0 100 100" className="pointer-events-none absolute -end-[18px] -top-[18px] h-[74px] w-[74px] opacity-25"><path d={STAR} fill="currentColor" /></svg>
      <div className="relative flex items-center gap-2">
        {icon && <span aria-hidden className="opacity-90">{icon}</span>}
        <p className="font-semibold">{label}</p>
      </div>
      {/* the figure shrinks with its tile (never below 22px) instead of being cut off; <bdi> keeps money in its own direction */}
      <p className="relative mt-1.5 whitespace-nowrap text-start font-extrabold leading-tight" style={{ fontSize: 'clamp(22px, 10.5cqi, 34px)' }}><bdi>{value}</bdi></p>
      {hint && <p className="relative mt-1 text-sm">{hint}</p>}
    </div>
  )
}

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent'
export function StatusPill({ tone, children, icon }: { tone: PillTone; children: ReactNode; icon?: boolean }) {
  const cls = { success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', danger: 'bg-danger-soft text-danger', neutral: 'bg-surface-2 text-muted', accent: 'bg-accent-soft text-accent' }[tone]
  const Icon = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, neutral: null, accent: Info }[tone]
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap border border-current px-2 py-0.5 text-xs font-bold', cls)}>
      {icon && Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  )
}

export function Banner({ tone = 'info', title, children, action }: { tone?: 'info' | 'warning' | 'danger'; title?: string; children: ReactNode; action?: ReactNode }) {
  // ink frame with a thick coloured edge on the reading-start side
  const cls = { info: 'bg-accent-soft border-s-accent', warning: 'bg-warning-soft border-s-highlight', danger: 'bg-danger-soft border-s-danger' }[tone]
  const Icon = { info: Info, warning: AlertTriangle, danger: XCircle }[tone]
  const iconCls = { info: 'text-accent', warning: 'text-warning', danger: 'text-danger' }[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'note'} className={cn('flex items-start gap-3 border border-border border-s-6 px-4 py-3 text-base text-text', cls)}>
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
      {icon && (
        <div className="mb-5 flex h-14 w-14 rotate-45 items-center justify-center border border-border bg-highlight text-on-highlight" aria-hidden>
          <span className="-rotate-45">{icon}</span>
        </div>
      )}
      <p className="font-display text-lg font-extrabold text-text">{title}</p>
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
      <div className="h-4 w-full overflow-hidden border border-border bg-surface" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="h-full bg-accent transition-[width] duration-base" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Marketplaces are named in text with a fixed colour swatch (a small inked tile). No logos. */
export function MarketDot({ marketplace }: { marketplace: Marketplace }) {
  return <span aria-hidden className={cn('inline-block h-3 w-3 shrink-0 border-[1.5px] border-border', marketplace === 'amazon' ? 'bg-series-1' : 'bg-series-2')} />
}

/** One term/value pair. Must sit directly in a <dl>; pass layout classes here rather than wrapping it. */
export function Kpi({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-start text-md font-extrabold text-text"><bdi>{value}</bdi></dd>
    </div>
  )
}
