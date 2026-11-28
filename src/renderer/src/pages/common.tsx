import { useState } from 'react'
import type { DateRange, ListingStatus, OrderStatus, Store } from '@shared/types'
import { presetRange, type RangePreset } from '@shared/dates'
import { useI18n } from '@/i18n'
import { Input, Select } from '@/ui/form'
import { StatusPill, type PillTone } from '@/ui/core'

const PRESETS: RangePreset[] = ['today', '7d', '30d', '90d', 'thisMonth', 'lastMonth', 'custom']

export function useRange(initial: RangePreset = '30d') {
  const [preset, setPreset] = useState<RangePreset>(initial)
  const [custom, setCustom] = useState<DateRange>(presetRange('30d'))
  const range = preset === 'custom' ? custom : presetRange(preset)
  return { preset, setPreset, custom, setCustom, range }
}

export function RangePicker({ state }: { state: ReturnType<typeof useRange> }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select aria-label={t('range.label')} value={state.preset} onChange={(e) => state.setPreset(e.target.value as RangePreset)} className="w-44">
        {PRESETS.map((p) => (
          <option key={p} value={p}>{t(`range.${p}`)}</option>
        ))}
      </Select>
      {state.preset === 'custom' && (
        <>
          <Input type="date" aria-label={t('range.from')} value={state.custom.from} max={state.custom.to} onChange={(e) => e.target.value && state.setCustom({ ...state.custom, from: e.target.value })} className="w-40" dir="ltr" />
          <Input type="date" aria-label={t('range.to')} value={state.custom.to} min={state.custom.from} onChange={(e) => e.target.value && state.setCustom({ ...state.custom, to: e.target.value })} className="w-40" dir="ltr" />
        </>
      )}
    </div>
  )
}

export const ORDER_TONE: Record<OrderStatus, PillTone> = { pending: 'warning', shipped: 'success', delivered: 'success', cancelled: 'danger', returned: 'danger' }
export const LISTING_TONE: Record<ListingStatus, PillTone> = { active: 'success', inactive: 'neutral', issue: 'warning' }

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const { t } = useI18n()
  return <StatusPill tone={ORDER_TONE[status]} icon>{t(`orderStatus.${status}`)}</StatusPill>
}

export function ListingStatusPill({ status }: { status: ListingStatus }) {
  const { t } = useI18n()
  return <StatusPill tone={LISTING_TONE[status]} icon={status !== 'inactive'}>{t(`listingStatus.${status}`)}</StatusPill>
}

/** Chart colour slot per store: fixed by the store's position among all stores, never by rank or filter. */
export function storeSlot(stores: Store[], id: string): 1 | 2 | 3 | 4 | 5 {
  const i = stores.findIndex((s) => s.id === id)
  return (Math.min(Math.max(i, 0), 4) + 1) as 1 | 2 | 3 | 4 | 5
}
