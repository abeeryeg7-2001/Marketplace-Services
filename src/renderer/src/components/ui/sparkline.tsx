/**
 * Sparkline: the trend under a stat tile. A 2px line, a faint wash below it and a ringed dot on the latest
 * value. Decorative; the tile's label and value carry the meaning, so it is hidden from screen readers.
 */
import { useId } from 'react'
import { cn } from '@/lib/utils'

export function Sparkline({ values, className, color = 'rgb(var(--c-gold))' }: { values: number[]; className?: string; color?: string }) {
  const id = useId().replace(/:/g, '')
  if (values.length < 2) return null
  const max = Math.max(...values)
  const min = Math.min(0, ...values)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 30 - ((v - min) / span) * 26] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
  const area = `${line} L100 32 L0 32 Z`
  const [lx, ly] = pts[pts.length - 1]
  return (
    <div className={cn('relative', className)} aria-hidden>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#spark-${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {/* the end marker lives outside the stretched SVG so it stays round */}
      <span className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style={{ left: `${lx}%`, top: `${(ly / 32) * 100}%`, background: color }} />
    </div>
  )
}
