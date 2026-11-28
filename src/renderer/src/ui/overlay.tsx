import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { Button, IconButton, cn } from './core'

/** Native <dialog> with showModal: focus trap, Esc to close, focus returns to the opener. */
export function Dialog({ open, onClose, title, children, footer, size = 'md', closeLabel, drawer = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'md' | 'lg'; closeLabel: string; drawer?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      const opener = document.activeElement as HTMLElement | null
      d.showModal()
      return () => opener?.focus?.()
    }
    if (!open && d.open) d.close()
    return undefined
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className={cn(
        // glass sheets lit along the top edge; the drawer floats in from the reading end
        'lit-edge border border-border bg-surface/90 p-0 text-text shadow-pop backdrop-blur-xl',
        drawer
          ? 'm-3 ms-auto h-[calc(100%-24px)] max-h-none w-[480px] max-w-[92vw] rounded-xl'
          : cn('rounded-xl', size === 'lg' ? 'w-[760px] max-w-[94vw]' : 'w-[560px] max-w-[94vw]')
      )}
    >
      {open && (
        <div className={cn('flex flex-col', drawer ? 'h-full' : 'max-h-[86vh]')}>
          <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
            <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
            <IconButton label={closeLabel} icon={<X className="h-5 w-5" />} onClick={onClose} size="sm" />
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel, danger = true, busy }: { open: boolean; title: string; body: string; confirmLabel: string; cancelLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean; busy?: boolean }) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      closeLabel={cancelLabel}
      footer={
        <>
          <Button onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-base text-muted">{body}</p>
    </Dialog>
  )
}

type ToastTone = 'success' | 'error' | 'info'
interface ToastItem { id: number; tone: ToastTone; text: string }
const ToastCtx = createContext<(text: string, tone?: ToastTone) => void>(() => {})

export function ToastProvider({ children, closeLabel }: { children: ReactNode; closeLabel: string }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const remove = useCallback((id: number) => {
    setItems((xs) => xs.filter((x) => x.id !== id))
    const t = timers.current.get(id)
    if (t) clearTimeout(t)
    timers.current.delete(id)
  }, [])
  const schedule = useCallback((id: number) => timers.current.set(id, setTimeout(() => remove(id), 5000)), [remove])
  const push = useCallback(
    (text: string, tone: ToastTone = 'success') => {
      const id = Date.now() + Math.random()
      setItems((xs) => [...xs.slice(-3), { id, tone, text }])
      schedule(id)
    },
    [schedule]
  )
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 end-5 z-50 flex w-[360px] max-w-[90vw] flex-col gap-2">
        {items.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? XCircle : Info
          return (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              onMouseEnter={() => clearTimeout(timers.current.get(t.id))}
              onMouseLeave={() => schedule(t.id)}
              className="lit-edge pointer-events-auto flex animate-fade-up items-start gap-3 rounded-lg border border-border bg-surface/90 px-4 py-3 text-base shadow-pop backdrop-blur-xl"
            >
              <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', t.tone === 'success' ? 'text-success' : t.tone === 'error' ? 'text-danger' : 'text-accent')} aria-hidden />
              <p className="flex-1 text-text">{t.text}</p>
              <button type="button" onClick={() => remove(t.id)} aria-label={closeLabel} className="rounded-full p-0.5 text-muted hover:text-text">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)
