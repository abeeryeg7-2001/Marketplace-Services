import { createContext, useCallback, useContext, type ReactNode } from 'react'
import type { Settings, Store } from '@shared/types'
import { useI18n } from '@/i18n'

export interface AppState {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  stores: Store[]
  reloadStores: () => Promise<void>
}

export const AppCtx = createContext<AppState | null>(null)

export function AppProvider({ value, children }: { value: AppState; children: ReactNode }) {
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp(): AppState {
  const v = useContext(AppCtx)
  if (!v) throw new Error('useApp outside AppProvider')
  return v
}

/** Store helpers that need both the store list and the language. */
export function useStores() {
  const { stores } = useApp()
  const { storeName } = useI18n()
  const label = useCallback(
    (id: string | null | undefined) => {
      const s = stores.find((x) => x.id === id)
      return s ? storeName(s.marketplace, s.country) : '—'
    },
    [stores, storeName]
  )
  const byId = useCallback((id: string | null | undefined) => stores.find((x) => x.id === id), [stores])
  return { stores, enabled: stores.filter((s) => s.enabled), label, byId }
}
