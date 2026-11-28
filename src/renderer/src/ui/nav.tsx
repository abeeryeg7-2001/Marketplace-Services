import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn, focusRing } from './core'

/** Arrow-key handling shared by tabs and chips. In RTL, Left moves forward. */
function useRovingKeys<T extends string>(values: T[], current: T, onChange: (v: T) => void) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const onKeyDown = (e: KeyboardEvent) => {
    const rtl = document.documentElement.dir === 'rtl'
    const i = values.indexOf(current)
    let next = -1
    if (e.key === 'ArrowRight') next = rtl ? i - 1 : i + 1
    else if (e.key === 'ArrowLeft') next = rtl ? i + 1 : i - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = values.length - 1
    else return
    e.preventDefault()
    next = (next + values.length) % values.length
    onChange(values[next])
    refs.current[next]?.focus()
  }
  return { refs, onKeyDown }
}

export function Tabs<T extends string>({ tabs, value, onChange, label, idBase }: { tabs: Array<{ value: T; label: string; icon?: ReactNode }>; value: T; onChange: (v: T) => void; label: string; idBase: string }) {
  const { refs, onKeyDown } = useRovingKeys(tabs.map((t) => t.value), value, onChange)
  const pillId = useId()
  const still = useReducedMotion()
  return (
    // a segmented track; the selected tab's gold-lit pill slides to it
    <div role="tablist" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface/60 p-1 backdrop-blur" onKeyDown={onKeyDown}>
      {tabs.map((t, i) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            id={`${idBase}-tab-${t.value}`}
            aria-selected={active}
            aria-controls={`${idBase}-panel`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={cn(
              'relative inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-base transition-colors duration-fast',
              focusRing,
              active ? 'font-semibold text-on-primary' : 'text-muted hover:text-text'
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                transition={still ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                aria-hidden
                className="absolute inset-0 rounded-full bg-primary bg-gradient-to-b from-white/25 to-white/0 shadow-glow"
              />
            )}
            <span className="relative inline-flex items-center gap-2">
              {t.icon}
              {t.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ idBase, value, children }: { idBase: string; value: string; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${value}`} className="pt-6">
      {children}
    </div>
  )
}

export function FilterChips<T extends string>({ options, value, onChange, label }: { options: Array<{ value: T; label: string; dot?: ReactNode }>; value: T; onChange: (v: T) => void; label: string }) {
  const { refs, onKeyDown } = useRovingKeys(options.map((o) => o.value), value, onChange)
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2" onKeyDown={onKeyDown}>
      {options.map((o, i) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-base transition-all duration-fast',
              focusRing,
              selected ? 'border-highlight/60 bg-highlight/15 font-semibold text-text shadow-glow' : 'border-border bg-surface/60 text-muted backdrop-blur hover:border-highlight/40 hover:text-text'
            )}
          >
            {o.dot}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
