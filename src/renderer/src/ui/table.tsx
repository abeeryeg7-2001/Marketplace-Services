import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton, cn } from './core'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  numeric?: boolean
  className?: string
}

export function DataTable<T>({ columns, rows, rowKey, caption, onRowClick, loading, empty, rowLabel }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; caption: string; onRowClick?: (r: T) => void; loading?: boolean; empty?: ReactNode; rowLabel?: (r: T) => string }) {
  if (!loading && rows.length === 0 && empty) return <>{empty}</>
  return (
    <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-60')} aria-busy={loading || undefined}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('whitespace-nowrap px-3.5 py-3.5 text-start text-xs font-semibold text-muted', c.numeric && 'text-end', c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(r) } } : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              aria-label={onRowClick && rowLabel ? rowLabel(r) : undefined}
              // hairline rows; the hovered or focused row lights up with a gold bar at the reading start
              className={cn('border-b border-line transition-colors duration-fast last:border-b-0', onRowClick && 'cursor-pointer hover:bg-highlight/[0.06] focus-visible:bg-highlight/[0.08] focus-visible:outline-none focus-visible:shadow-[inset_3px_0_0_rgb(var(--c-gold))] rtl:focus-visible:shadow-[inset_-3px_0_0_rgb(var(--c-gold))]')}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-3.5 py-3 align-middle', c.numeric && 'text-end tabular-nums', c.className)}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ page, pages, onPage, label, prevLabel, nextLabel }: { page: number; pages: number; onPage: (p: number) => void; label: string; prevLabel: string; nextLabel: string }) {
  if (pages <= 1) return null
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-end gap-2">
      <IconButton label={prevLabel} size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} icon={<ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />} />
      <span className="text-sm text-muted">{label}</span>
      <IconButton label={nextLabel} size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)} icon={<ChevronRight className="h-4 w-4 rtl:-scale-x-100" />} />
    </nav>
  )
}
