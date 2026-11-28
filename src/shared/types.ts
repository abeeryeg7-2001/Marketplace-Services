// The contract between the main process and the renderer. Both sides import these types.

export type Marketplace = 'amazon' | 'noon'
export type Country = 'EG' | 'SA' | 'AE'
export type Currency = 'EGP' | 'SAR' | 'AED'
export type Lang = 'ar' | 'en'
export type Theme = 'system' | 'light' | 'dark'
export type Fulfilment = 'marketplace' | 'merchant'
export type ListingStatus = 'active' | 'inactive' | 'issue'
export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled' | 'returned'
export type WatchKind = 'own' | 'competitor'
export type CheckStatus = 'ok' | 'no_price' | 'unavailable' | 'blocked' | 'error'
export type AlertKind = 'low_stock' | 'out_of_stock' | 'undercut' | 'price_change' | 'blocked'
export type ImportKind = 'orders' | 'inventory'

export const COUNTRY_CURRENCY: Record<Country, Currency> = { EG: 'EGP', SA: 'SAR', AE: 'AED' }
export const COUNTRY_TZ: Record<Country, string> = { EG: 'Africa/Cairo', SA: 'Asia/Riyadh', AE: 'Asia/Dubai' }

export interface Store {
  id: string
  marketplace: Marketplace
  country: Country
  currency: Currency
  enabled: boolean
}

export interface Settings {
  lang: Lang
  theme: Theme
  setupDone: boolean
  defaultLowStock: number
  priceCheckHours: 0 | 6 | 12 | 24
  aiModel: string
  undercutAlerts: boolean
  notifications: boolean
}

export interface Listing {
  id: string
  productId: string
  storeId: string
  externalId: string
  sellerSku: string
  url: string
  priceMinor: number | null
  currency: Currency
  quantity: number
  fulfilment: Fulfilment
  status: ListingStatus
  issueNote: string
}

export interface Product {
  id: string
  sku: string
  nameAr: string
  nameEn: string
  brand: string
  category: string
  costMinor: number
  costCurrency: Currency
  lowStockThreshold: number | null
  notes: string
  createdAt: string
  updatedAt: string
}

export interface ProductRow extends Product {
  listings: Listing[]
  totalQty: number
  lowStock: boolean
  outOfStock: boolean
  hasIssue: boolean
  watchCount: number
  bestCompetitor: { priceMinor: number; currency: Currency } | null
}

export interface ProductDetail extends Product {
  listings: Listing[]
  watches: Watch[]
}

export interface ProductInput {
  id?: string
  sku: string
  nameAr: string
  nameEn: string
  brand: string
  category: string
  costMinor: number
  costCurrency: Currency
  lowStockThreshold: number | null
  notes: string
  listings: Array<Omit<Listing, 'id' | 'productId'> & { id?: string; watchOwn?: boolean }>
}

/** A field-level validation failure: `code` is an i18n key, `field` names the input. */
export interface FieldErrorInfo {
  field: string
  code: string
  params?: Record<string, string>
}

export interface ProductQuery {
  q?: string
  storeId?: string
  status?: 'all' | 'active' | 'issue' | 'inactive'
  stock?: 'all' | 'low' | 'out'
  sort?: 'name' | 'sku' | 'qty' | 'updated'
  page?: number
  pageSize?: number
}

export interface ProductStats {
  total: number
  active: number
  withIssues: number
  outOfStock: number
  lowStock: number
}

export interface OrderRow {
  id: string
  storeId: string
  externalOrderId: string
  orderedAt: string
  status: OrderStatus
  fulfilment: Fulfilment
  totalMinor: number
  currency: Currency
  itemCount: number
}

export interface OrderItem {
  id: string
  productId: string | null
  sellerSku: string
  externalId: string
  title: string
  quantity: number
  unitPriceMinor: number
  currency: Currency
}

export interface OrderDetail extends OrderRow {
  items: OrderItem[]
}

export interface OrderQuery {
  storeId?: string
  status?: OrderStatus | 'all'
  fulfilment?: Fulfilment | 'all'
  from?: string
  to?: string
  q?: string
  page?: number
  pageSize?: number
}

export interface DateRange {
  from: string // inclusive, ISO date (YYYY-MM-DD) in local time
  to: string // inclusive
}

export interface StoreSummary {
  storeId: string
  orders: number
  salesMinor: number
  currency: Currency
  aovMinor: number
  activeProducts: number
  status: Record<OrderStatus, number>
}

export interface DashboardSummary {
  range: DateRange
  currency: Currency | 'MIXED'
  totals: { salesMinor: number; orders: number; aovMinor: number; products: number; units: number }
  previous: { salesMinor: number; orders: number }
  stores: StoreSummary[]
  daily: Array<{ date: string } & Record<string, number>> // keys: storeId -> sales minor, `${storeId}#n` -> orders counted
  lowStock: Array<{ productId: string; sku: string; name: string; storeId: string; quantity: number; threshold: number }>
  topProducts: Array<{ productId: string | null; title: string; units: number; salesMinor: number; currency: Currency }>
}

export interface Watch {
  id: string
  productId: string
  storeId: string
  listingId: string | null
  kind: WatchKind
  label: string
  url: string
  enabled: boolean
  lastPriceMinor: number | null
  lastCurrency: Currency | null
  lastStatus: CheckStatus | null
  lastError: string
  lastCheckedAt: string | null
  failCount: number
}

export interface WatchRow extends Watch {
  productName: string
  productSku: string
  ownPriceMinor: number | null
  previousPriceMinor: number | null
}

export interface PricePoint {
  checkedAt: string
  status: CheckStatus
  priceMinor: number | null
  currency: Currency | null
}

export interface PriceCheckResult {
  status: CheckStatus
  priceMinor: number | null
  currency: Currency | null
  inStock: boolean | null
  title: string
  source: string // which strategy found the price, for debugging
  error?: string
}

export interface PriceProgress {
  queued: number
  done: number
  running: string | null
  pausedHosts: Array<{ host: string; until: string }>
}

export interface FeeProfile {
  id: string
  storeId: string
  name: string
  referralBp: number
  minReferralMinor: number
  fixedFeeMinor: number
  fulfilmentFeeMinor: number
  vatOnFeesBp: number
  isDefault: boolean
}

export interface ListingFacts {
  productId?: string
  marketplace: Marketplace
  name: string
  brand: string
  category: string
  features: string
  audience: string
  keywords: string
  tone: 'clear' | 'premium' | 'friendly'
}

export interface ListingDraft {
  id?: string
  productId?: string | null
  marketplace: Marketplace
  lang: Lang
  title: string
  bullets: string[]
  description: string
  keywords: string
  model?: string
  createdAt?: string
}

export interface AiStatus {
  hasKey: boolean
  encryptionAvailable: boolean
  model: string
}

export interface Alert {
  id: string
  kind: AlertKind
  productId: string | null
  listingId: string | null
  watchId: string | null
  params: Record<string, string | number>
  createdAt: string
  readAt: string | null
}

export interface ImportField {
  key: string
  required: boolean
}

export interface ImportPreview {
  token: string
  fileName: string
  headers: string[]
  sample: string[][]
  rowCount: number
  mapping: Record<string, string> // our field -> their header
  fields: ImportField[]
  detected: string | null // which known report it looks like
}

export interface ImportResult {
  rowsTotal: number
  imported: number
  updated: number
  skipped: number
  errors: Array<{ row: number; message: string }>
  productsCreated: number
}

export interface ImportRecord {
  id: string
  storeId: string
  kind: ImportKind
  fileName: string
  rowsTotal: number
  rowsImported: number
  rowsSkipped: number
  createdAt: string
}

export interface AppInfo {
  version: string
  dataPath: string
  platform: string
}

export interface SetupInput {
  stores: Array<{ marketplace: Marketplace; country: Country }>
  demo: boolean
  lang: Lang
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string; code?: string; fields?: FieldErrorInfo[] }

// Everything the renderer can call. Implemented in src/main/ipc.ts, exposed by src/preload/index.ts.
export interface Api {
  app: { info(): Promise<AppInfo>; openExternal(url: string): Promise<void> }
  settings: { get(): Promise<Settings>; set(patch: Partial<Settings>): Promise<Settings> }
  setup: { complete(input: SetupInput): Promise<Result<true>> }
  stores: { list(): Promise<Store[]>; setEnabled(id: string, enabled: boolean): Promise<Store[]>; add(m: Marketplace, c: Country): Promise<Result<Store[]>> }
  dashboard: { summary(range: DateRange, storeIds: string[]): Promise<DashboardSummary> }
  products: {
    list(q: ProductQuery): Promise<{ rows: ProductRow[]; total: number }>
    stats(storeId?: string): Promise<ProductStats>
    get(id: string): Promise<ProductDetail | null>
    save(input: ProductInput): Promise<Result<ProductDetail>>
    remove(id: string): Promise<Result<true>>
  }
  orders: {
    list(q: OrderQuery): Promise<{ rows: OrderRow[]; total: number }>
    get(id: string): Promise<OrderDetail | null>
  }
  imports: {
    pick(storeId: string, kind: ImportKind): Promise<Result<ImportPreview> | null>
    run(token: string, storeId: string, kind: ImportKind, mapping: Record<string, string>): Promise<Result<ImportResult>>
    recent(): Promise<ImportRecord[]>
  }
  prices: {
    watches(productId?: string): Promise<WatchRow[]>
    addWatch(input: { productId: string; url: string; kind: WatchKind; label: string; storeId?: string }): Promise<Result<Watch>>
    updateWatch(id: string, patch: { label?: string; enabled?: boolean }): Promise<Result<Watch>>
    removeWatch(id: string): Promise<Result<true>>
    check(watchId?: string): Promise<Result<{ queued: number }>>
    history(watchId: string, days: number): Promise<PricePoint[]>
    progress(): Promise<PriceProgress>
    testUrl(url: string): Promise<Result<PriceCheckResult>>
  }
  fees: { list(): Promise<FeeProfile[]>; save(p: FeeProfile): Promise<Result<FeeProfile>>; remove(id: string): Promise<Result<true>> }
  ai: {
    status(): Promise<AiStatus>
    setKey(key: string): Promise<Result<AiStatus>>
    clearKey(): Promise<AiStatus>
    testKey(): Promise<Result<true>>
    write(facts: ListingFacts, langs: Lang[]): Promise<Result<ListingDraft[]>>
    translate(draft: ListingDraft, to: Lang): Promise<Result<ListingDraft>>
  }
  drafts: { list(productId?: string): Promise<ListingDraft[]>; save(d: ListingDraft): Promise<Result<ListingDraft>>; remove(id: string): Promise<Result<true>> }
  alerts: { list(unreadOnly?: boolean): Promise<Alert[]>; markRead(id: string): Promise<void>; markAllRead(): Promise<void> }
  data: {
    backup(): Promise<Result<string> | null>
    restore(): Promise<Result<true> | null>
    loadDemo(): Promise<Result<true>>
    reset(): Promise<Result<true>>
  }
  on(event: 'prices:progress' | 'prices:done' | 'alerts:new' | 'data:changed', cb: (payload: unknown) => void): () => void
}

// Character limits used by the AI writer's counters. Marketplaces change these;
// they are defaults the user can rely on as a guide, not a guarantee.
export const LISTING_LIMITS: Record<Marketplace, { title: number; bullet: number; bullets: number; description: number; keywordsBytes: number }> = {
  amazon: { title: 200, bullet: 255, bullets: 5, description: 2000, keywordsBytes: 249 },
  noon: { title: 150, bullet: 250, bullets: 5, description: 2000, keywordsBytes: 250 }
}

/** Models offered for the listing writer. Opus 5.5 is the default; the user chooses if they want faster or cheaper. */
export const AI_MODELS = [
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' }
] as const
