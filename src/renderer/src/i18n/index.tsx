import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import type { Country, Lang, Marketplace } from '@shared/types'
import { en, type Dict } from './en'
import { ar } from './ar'

const DICTS: Record<Lang, Dict> = { en, ar }

type Params = Record<string, string | number>

export interface I18n {
  lang: Lang
  dir: 'rtl' | 'ltr'
  t: (key: string, params?: Params) => string
  dict: Dict
  storeName: (m: Marketplace, c: Country) => string
}

function lookup(dict: Dict, key: string): string | undefined {
  let cur: unknown = dict
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as object)) cur = (cur as Record<string, unknown>)[part]
    else return undefined
  }
  return typeof cur === 'string' ? cur : undefined
}

export function translate(lang: Lang, key: string, params?: Params): string {
  const raw = lookup(DICTS[lang], key) ?? lookup(en, key) ?? key
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m))
}

const Ctx = createContext<I18n | null>(null)

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])
  const t = useCallback((key: string, params?: Params) => translate(lang, key, params), [lang])
  const storeName = useCallback(
    (m: Marketplace, c: Country) => translate(lang, 'storeName', { marketplace: translate(lang, `marketplace.${m}`), country: translate(lang, `country.${c}`) }),
    [lang]
  )
  const value = useMemo(() => ({ lang, dir, t, dict: DICTS[lang], storeName }) as I18n, [lang, dir, t, storeName])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): I18n {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n outside I18nProvider')
  return v
}
