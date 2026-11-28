import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, Info, Loader2, Minus, XCircle } from 'lucide-react'
import type { Marketplace } from '@shared/types'
import { GlowingEffect } from '@/components/ui/glowing-effect'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Sparkline } from '@/components/ui/sparkline'

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

// Thuraya: pill buttons. Primary is metal (gold on night, ink-and-gold on ivory) with a sheen and a soft glow.
const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary bg-gradient-to-b from-white/25 to-white/0 text-on-primary shadow-glow hover:brightness-110',
  accent: 'bg-accent text-on-accent hover:brightness-110',
  outline: 'border border-border bg-surface/60 text-text backdrop-blur hover:border-highlight/60 hover:bg-surface-2',
  ghost: 'text-text hover:bg-surface-2/80',
  danger: 'bg-danger text-on-danger hover:brightness-110'
}
const SIZE: Record<Size, string> = { sm: 'h-9 px-4 text-sm gap-1.5', md: 'h-11 px-5 text-base gap-2' }

/** Focus is a 2px gold outline set globally in index.css. This keeps it on for custom controls. */
export const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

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
        'group relative inline-flex shrink-0 items-center justify-center overflow-hidden whitespace-nowrap rounded-full font-semibold transition-all duration-base ease-out',
        'disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        VARIANT[variant],
        SIZE[size],
        className
      )}
      {...rest}
    >
      {/* a band of light crosses the metal on hover */}
      {variant === 'primary' && (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 start-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-0 group-hover:animate-shimmer group-hover:opacity-100" />
      )}
      {loading ? <Loader2 className="relative h-4 w-4 animate-spin" aria-hidden /> : icon && <span className="relative inline-flex" aria-hidden>{icon}</span>}
      {children !== undefined && children !== null && <span className="relative">{children}</span>}
    </button>
  )
})

export function IconButton({ label, icon, size = 'md', variant = 'ghost', className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: ReactNode; size?: Size; variant?: Variant }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full transition-all duration-base disabled:opacity-50', focusRing, VARIANT[variant], size === 'sm' ? 'h-9 w-9' : 'h-11 w-11', className)}
      {...rest}
    >
      {icon}
    </button>
  )
}

/** Frosted panel. `glow` adds the pointer-following gold rim (21st.dev Glowing Effect). */
export function Card({ children, className, as: As = 'section', glow = false, ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article'; glow?: boolean } & Record<string, unknown>) {
  return (
    <As className={cn('glass relative rounded-lg p-5', className)} {...rest}>
      {glow && <GlowingEffect spread={36} proximity={64} inactiveZone={0.05} borderWidth={1.5} glow />}
      {children}
    </As>
  )
}

/** A card's heading row. `slab` marks the one panel that needs attention with a live gold beacon. */
export function CardTitle({ children, action, id, tone = 'sand', icon }: { children: ReactNode; action?: ReactNode; id?: string; tone?: 'sand' | 'slab'; icon?: ReactNode }) {
  return (
    <div className="mb-4 flex min-h-[36px] items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2.5 text-md font-semibold text-text">
        {tone === 'slab' && <span aria-hidden className="h-2 w-2 animate-pulse-ring rounded-full bg-highlight" />}
        {icon && <span aria-hidden className="text-gold">{icon}</span>}
        {children}
      </h2>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex animate-fade-up flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-hero text-text">{title}</h1>
        {subtitle && <p className="mt-2 text-md text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** Tile tones colour only the icon medallion and its glow; numbers always stay in text colours. */
export type TileTone = 'gold' | 'sky' | 'emerald' | 'violet' | 'rose' | 'neutral'
const MEDALLION: Record<TileTone, string> = {
  gold: 'bg-highlight/10 text-gold ring-highlight/40',
  sky: 'bg-accent/10 text-accent ring-accent/40',
  emerald: 'bg-success/10 text-success ring-success/40',
  violet: 'bg-series-4/10 text-series-4 ring-series-4/40',
  rose: 'bg-danger/10 text-danger ring-danger/40',
  neutral: 'bg-surface-2 text-muted ring-border'
}

export interface Delta { text: string; direction: 'up' | 'down' | 'flat'; good: boolean }

export function DeltaChip({ delta }: { delta: Delta }) {
  const Icon = delta.direction === 'up' ? ArrowUpRight : delta.direction === 'down' ? ArrowDownRight : Minus
  const tone = delta.direction === 'flat' ? 'bg-surface-2 text-muted' : delta.good ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', tone)}>
      <Icon className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
      <bdi>{delta.text}</bdi>
    </span>
  )
}

/**
 * Stat tile. `count` animates the figure up to its value (the exact value is always in the DOM);
 * `trend` draws a sparkline; `hero` is the one big figure a page leads with.
 */
export function StatTile({ label, value, count, hint, delta, icon, tone = 'gold', loading, trend, hero = false, className }: {
  label: string
  value?: ReactNode
  count?: { value: number; format: (n: number) => string }
  hint?: ReactNode
  delta?: Delta
  icon?: ReactNode
  tone?: TileTone
  loading?: boolean
  trend?: number[]
  hero?: boolean
  className?: string
}) {
  return (
    <div className={cn('glass relative flex flex-col rounded-lg p-5 transition-opacity [container-type:inline-size]', hero && 'lit-edge', loading && 'opacity-60', className)} aria-busy={loading || undefined}>
      <GlowingEffect spread={36} proximity={64} inactiveZone={0.05} borderWidth={1.5} glow />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {icon && <span className={cn('inline-flex h-9 w-9 items-center justify-center rounded-full ring-1', MEDALLION[tone])} aria-hidden>{icon}</span>}
      </div>
      {/* the figure shrinks with its tile instead of being cut off; <bdi> keeps money in its own direction */}
      <p
        className={cn('mt-3 whitespace-nowrap text-start font-semibold leading-tight', hero ? 'gold-text' : 'text-text')}
        style={{ fontSize: hero ? 'clamp(34px, 9cqi, 56px)' : 'clamp(22px, 10cqi, 32px)' }}
      >
        <bdi>{count ? <NumberTicker value={count.value} format={count.format} /> : value}</bdi>
      </p>
      {(delta || hint) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
          {delta && <DeltaChip delta={delta} />}
          {hint && <span>{hint}</span>}
        </div>
      )}
      {trend && trend.length > 1 && <Sparkline values={trend} className={cn('mt-auto pt-4', hero ? 'h-28' : 'h-12')} />}
    </div>
  )
}

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent'
export function StatusPill({ tone, children, icon }: { tone: PillTone; children: ReactNode; icon?: boolean }) {
  const cls = {
    success: 'bg-success-soft text-success ring-success/25',
    warning: 'bg-warning-soft text-warning ring-warning/25',
    danger: 'bg-danger-soft text-danger ring-danger/25',
    neutral: 'bg-surface-2 text-muted ring-border',
    accent: 'bg-accent-soft text-accent ring-accent/25'
  }[tone]
  const Icon = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, neutral: null, accent: Info }[tone]
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', cls)}>
      {icon && Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  )
}

export function Banner({ tone = 'info', title, children, action }: { tone?: 'info' | 'warning' | 'danger'; title?: string; children: ReactNode; action?: ReactNode }) {
  const cls = { info: 'bg-accent-soft border-accent/25', warning: 'bg-warning-soft border-warning/25', danger: 'bg-danger-soft border-danger/25' }[tone]
  const Icon = { info: Info, warning: AlertTriangle, danger: XCircle }[tone]
  const iconCls = { info: 'text-accent', warning: 'text-warning', danger: 'text-danger' }[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'note'} className={cn('flex items-start gap-3 rounded-md border px-4 py-3 text-base text-text', cls)}>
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
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && (
        <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-highlight/10 text-gold ring-1 ring-highlight/40" aria-hidden>
          <span className="absolute inset-0 animate-pulse-ring rounded-full" />
          {icon}
        </div>
      )}
      <p className="text-lg font-semibold text-text">{title}</p>
      {body && <p className="mt-1.5 max-w-md text-base text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden />
      <span className="text-sm">{label}</span>
    </span>
  )
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <div className="mb-1.5 text-sm text-muted">{label}</div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="h-full rounded-full bg-highlight shadow-glow transition-[width] duration-base" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Marketplaces are named in text beside a small lit dot in their fixed series colour. No logos. */
export function MarketDot({ marketplace }: { marketplace: Marketplace }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block h-2.5 w-2.5 shrink-0 rounded-full', marketplace === 'amazon' ? 'bg-series-1 shadow-[0_0_10px_rgb(var(--c-series-1)/0.8)]' : 'bg-series-2 shadow-[0_0_10px_rgb(var(--c-series-2)/0.8)]')}
    />
  )
}

/** One term/value pair. Must sit directly in a <dl>; pass layout classes here rather than wrapping it. */
export function Kpi({ label, value, className, big = false }: { label: string; value: ReactNode; className?: string; big?: boolean }) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={cn('mt-1 text-start font-semibold text-text', big ? 'text-xl' : 'text-md')}><bdi>{value}</bdi></dd>
    </div>
  )
}
