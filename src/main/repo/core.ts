import type { Country, FeeProfile, Marketplace, Settings, Store } from '@shared/types'
import { COUNTRY_CURRENCY } from '@shared/types'
import { all, b2i, bool, get, nowIso, run, tx, uuid, type Db } from '../db'

// ---------- settings ----------

export const DEFAULT_SETTINGS: Settings = {
  lang: 'ar',
  theme: 'system',
  setupDone: false,
  defaultLowStock: 5,
  priceCheckHours: 0,
  aiModel: 'claude-opus-5-5',
  undercutAlerts: true,
  notifications: true
}

export function getSettings(db: Db): Settings {
  const rows = all<{ key: string; value: string }>(db, 'select key, value from settings')
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS }
  for (const r of rows) {
    if (r.key in DEFAULT_SETTINGS) {
      try {
        out[r.key] = JSON.parse(r.value)
      } catch {
        /* keep default */
      }
    }
  }
  return out as unknown as Settings
}

export function setSettings(db: Db, patch: Partial<Settings>): Settings {
  const clean: Partial<Settings> = {}
  for (const [k, v] of Object.entries(patch)) if (k in DEFAULT_SETTINGS && v !== undefined) (clean as Record<string, unknown>)[k] = v
  if (clean.defaultLowStock !== undefined) clean.defaultLowStock = Math.max(0, Math.floor(Number(clean.defaultLowStock) || 0))
  if (clean.priceCheckHours !== undefined && ![0, 6, 12, 24].includes(clean.priceCheckHours)) clean.priceCheckHours = 0
  if (clean.lang !== undefined && !['ar', 'en'].includes(clean.lang)) delete clean.lang
  if (clean.theme !== undefined && !['system', 'light', 'dark'].includes(clean.theme)) delete clean.theme
  tx(db, () => {
    for (const [k, v] of Object.entries(clean)) {
      run(db, 'insert into settings (key, value, updated_at) values (?, ?, ?) on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at', [k, JSON.stringify(v), nowIso()])
    }
  })
  return getSettings(db)
}

/** Secrets live in settings too, but under keys outside DEFAULT_SETTINGS so they are never returned by getSettings. */
export function getSecret(db: Db, key: string): string | null {
  return get<{ value: string }>(db, 'select value from settings where key = ?', [`secret:${key}`])?.value ?? null
}
export function setSecret(db: Db, key: string, value: string | null) {
  if (value === null) run(db, 'delete from settings where key = ?', [`secret:${key}`])
  else run(db, 'insert into settings (key, value, updated_at) values (?, ?, ?) on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at', [`secret:${key}`, value, nowIso()])
}

// ---------- stores ----------

interface StoreRow { id: string; marketplace: Marketplace; country: Country; currency: Store['currency']; enabled: number }
const toStore = (r: StoreRow): Store => ({ id: r.id, marketplace: r.marketplace, country: r.country, currency: r.currency, enabled: bool(r.enabled) })

export function listStores(db: Db): Store[] {
  return all<StoreRow>(db, "select * from stores order by case marketplace when 'amazon' then 0 else 1 end, case country when 'EG' then 0 when 'SA' then 1 else 2 end").map(toStore)
}

export function getStore(db: Db, id: string): Store | undefined {
  const r = get<StoreRow>(db, 'select * from stores where id = ?', [id])
  return r ? toStore(r) : undefined
}

export function addStore(db: Db, marketplace: Marketplace, country: Country): Store {
  const existing = get<StoreRow>(db, 'select * from stores where marketplace = ? and country = ?', [marketplace, country])
  if (existing) {
    run(db, 'update stores set enabled = 1, updated_at = ? where id = ?', [nowIso(), existing.id])
    return toStore({ ...existing, enabled: 1 })
  }
  const id = uuid()
  const t = nowIso()
  tx(db, () => {
    run(db, 'insert into stores (id, marketplace, country, currency, enabled, created_at, updated_at) values (?, ?, ?, ?, 1, ?, ?)', [id, marketplace, country, COUNTRY_CURRENCY[country], t, t])
    seedFeeProfile(db, id, marketplace, country)
  })
  return getStore(db, id)!
}

export function setStoreEnabled(db: Db, id: string, enabled: boolean) {
  run(db, 'update stores set enabled = ?, updated_at = ? where id = ?', [b2i(enabled), nowIso(), id])
}

// ---------- fee profiles ----------

/** Statutory VAT rates (Egypt 14%, Saudi Arabia 15%, UAE 5%). Fee rates are placeholders the user must replace. */
const VAT_BP: Record<Country, number> = { EG: 1400, SA: 1500, AE: 500 }

function seedFeeProfile(db: Db, storeId: string, marketplace: Marketplace, country: Country) {
  const t = nowIso()
  run(
    db,
    `insert into fee_profiles (id, store_id, name, referral_bp, min_referral_minor, fixed_fee_minor, fulfilment_fee_minor, vat_on_fees_bp, is_default, created_at, updated_at)
     values (?, ?, ?, 1000, 0, 0, 0, ?, 1, ?, ?)`,
    [uuid(), storeId, marketplace === 'amazon' ? 'Standard' : 'Standard', VAT_BP[country], t, t]
  )
}

interface FeeRow { id: string; store_id: string; name: string; referral_bp: number; min_referral_minor: number; fixed_fee_minor: number; fulfilment_fee_minor: number; vat_on_fees_bp: number; is_default: number }
const toFee = (r: FeeRow): FeeProfile => ({
  id: r.id, storeId: r.store_id, name: r.name, referralBp: r.referral_bp, minReferralMinor: r.min_referral_minor,
  fixedFeeMinor: r.fixed_fee_minor, fulfilmentFeeMinor: r.fulfilment_fee_minor, vatOnFeesBp: r.vat_on_fees_bp, isDefault: bool(r.is_default)
})

export function listFees(db: Db): FeeProfile[] {
  return all<FeeRow>(db, 'select * from fee_profiles order by store_id, is_default desc, name').map(toFee)
}

const clampInt = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || 0)))

export function saveFee(db: Db, p: FeeProfile): FeeProfile {
  if (!getStore(db, p.storeId)) throw new Error('Unknown store')
  const name = (p.name || '').trim().slice(0, 80) || 'Profile'
  const vals = [
    name, clampInt(p.referralBp, 0, 10000), clampInt(p.minReferralMinor, 0, 1e9), clampInt(p.fixedFeeMinor, 0, 1e9),
    clampInt(p.fulfilmentFeeMinor, 0, 1e9), clampInt(p.vatOnFeesBp, 0, 10000), b2i(p.isDefault), nowIso()
  ] as const
  const id = p.id && get(db, 'select id from fee_profiles where id = ?', [p.id]) ? p.id : uuid()
  tx(db, () => {
    if (p.isDefault) run(db, 'update fee_profiles set is_default = 0 where store_id = ?', [p.storeId])
    if (id === p.id) {
      run(db, 'update fee_profiles set name = ?, referral_bp = ?, min_referral_minor = ?, fixed_fee_minor = ?, fulfilment_fee_minor = ?, vat_on_fees_bp = ?, is_default = ?, updated_at = ? where id = ?', [...vals, id])
    } else {
      run(db, 'insert into fee_profiles (name, referral_bp, min_referral_minor, fixed_fee_minor, fulfilment_fee_minor, vat_on_fees_bp, is_default, updated_at, id, store_id, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...vals, id, p.storeId, nowIso()])
    }
    // every store keeps exactly one default
    const hasDefault = get(db, 'select 1 from fee_profiles where store_id = ? and is_default = 1', [p.storeId])
    if (!hasDefault) run(db, 'update fee_profiles set is_default = 1 where id = ?', [id])
  })
  return toFee(get<FeeRow>(db, 'select * from fee_profiles where id = ?', [id])!)
}

export function removeFee(db: Db, id: string) {
  const row = get<FeeRow>(db, 'select * from fee_profiles where id = ?', [id])
  if (!row) return
  const count = get<{ n: number }>(db, 'select count(*) n from fee_profiles where store_id = ?', [row.store_id])!.n
  if (count <= 1) throw new Error('A store needs at least one fee profile')
  tx(db, () => {
    run(db, 'delete from fee_profiles where id = ?', [id])
    if (row.is_default) run(db, 'update fee_profiles set is_default = 1 where id = (select id from fee_profiles where store_id = ? order by created_at limit 1)', [row.store_id])
  })
}
