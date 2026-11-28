import { useRef, type KeyboardEvent, type ReactNode } from 'react'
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
  return (
    <div role="tablist" aria-label={label} className="flex gap-1.5 overflow-x-auto overflow-y-hidden border-b border-border" onKeyDown={onKeyDown}>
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
              // tabs are tiles standing on the rule; the selected one is filled and wears a saffron cap
              '-mb-[2px] inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap border border-b-0 px-4 text-base transition-colors duration-fast',
              focusRing,
              active ? 'border-border border-t-6 border-t-highlight bg-surface font-semibold text-text' : 'border-transparent text-muted hover:border-border hover:text-text'
            )}
          >
            {t.icon}
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ idBase, value, children }: { idBase: string; value: string; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${value}`} className="pt-5">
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
              'inline-flex min-h-[44px] items-center gap-2 border border-border px-4 text-base transition-colors duration-fast',
              focusRing,
              selected ? 'bg-primary font-semibold text-on-primary' : 'bg-surface text-text hover:bg-surface-2'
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
