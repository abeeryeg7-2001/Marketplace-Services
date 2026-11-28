import { cloneElement, forwardRef, isValidElement, useId, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Search, X } from 'lucide-react'
import { cn, focusRing } from './core'

/** Full width unless the caller gives a width. */
const widthOf = (className?: string) => (/(^|\s)(w-|min-w-|flex-1)/.test(className ?? '') ? '' : 'w-full')

const control =
  'rounded-md border bg-surface px-3 text-base text-text placeholder:text-muted/80 transition-colors duration-fast hover:border-text/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70'

/** Label + control + hint/error. Wires id, aria-describedby and aria-invalid onto the single child control. */
export function Field({ label, hint, error, required, optionalLabel, children, className }: { label: string; hint?: ReactNode; error?: string | null; required?: boolean; optionalLabel?: string; children: ReactElement; className?: string }) {
  const id = useId()
  const hintId = `${id}-hint`
  const errId = `${id}-err`
  const describedBy = [hint ? hintId : null, error ? errId : null].filter(Boolean).join(' ') || undefined
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })
    : children
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-text">
        {label}
        {optionalLabel && <span className="ms-1 font-normal text-muted">({optionalLabel})</span>}
      </label>
      {child}
      {hint && !error && <p id={hintId} className="text-xs text-muted">{hint}</p>}
      {error && (
        <p id={errId} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input({ className, ...rest }, ref) {
  const invalid = rest['aria-invalid']
  return <input ref={ref} className={cn(control, widthOf(className), 'h-10 read-only:bg-surface-2', invalid ? 'border-danger' : 'border-border-input', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, rows = 4, ...rest }, ref) {
  const invalid = rest['aria-invalid']
  return <textarea ref={ref} rows={rows} className={cn(control, widthOf(className), 'py-2 leading-relaxed', invalid ? 'border-danger' : 'border-border-input', className)} {...rest} />
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cn(control, widthOf(className), 'h-10 cursor-pointer pe-8', 'border-border-input', className)} {...rest}>
      {children}
    </select>
  )
})

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-base font-medium text-text">{label}</label>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-fast disabled:opacity-50', focusRing, checked ? 'border-accent bg-accent' : 'border-border-input bg-surface-2')}
      >
        <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow-card transition-transform duration-fast', checked ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1')} />
      </button>
    </div>
  )
}

export function Checkbox({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: string }) {
  const id = useId()
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className={cn('mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[rgb(var(--c-accent))]', focusRing)} />
      <div>
        <label htmlFor={id} className="cursor-pointer text-base text-text">{label}</label>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  )
}

export function SearchBar({ value, onChange, label, placeholder, clearLabel }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; clearLabel: string }) {
  return (
    <div className="relative min-w-[220px] flex-1">
      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(control, 'w-full h-10 border-border-input ps-9 pe-9 [&::-webkit-search-cancel-button]:hidden')}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label={clearLabel} className={cn('absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-text', focusRing)}>
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  )
}

export function CharCounter({ count, limit, text }: { count: number; limit: number; text: string }) {
  const tone = count > limit ? 'text-danger font-semibold' : count >= limit * 0.9 ? 'text-warning' : 'text-muted'
  return (
    <p className={cn('text-xs', tone)} aria-live="polite" dir="ltr" style={{ textAlign: 'end' }}>
      {text}
    </p>
  )
}
