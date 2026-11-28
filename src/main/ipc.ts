import { BrowserWindow, Notification, app, dialog, ipcMain, shell } from 'electron'
import { readFile, stat } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { readSheet } from 'read-excel-file/node'
import type { Alert, Country, ImportKind, ImportPreview, Lang, ListingDraft, ListingFacts, Marketplace, PriceProgress, ProductInput, Result, SetupInput } from '@shared/types'
import { formatMoney } from '@shared/money'
import { parseProductUrl } from '@shared/urls'
import { en } from '../renderer/src/i18n/en'
import { ar } from '../renderer/src/i18n/ar'
import type { Db } from './db'
import { tx } from './db'
import { addStore, getSettings, getStore, listFees, listStores, removeFee, saveFee, setSettings, setStoreEnabled } from './repo/core'
import { getProduct, listProducts, productStats, removeProduct, saveProduct } from './repo/products'
import { dashboardSummary, getOrder, listOrders } from './repo/orders'
import { addWatch, listWatchRows, priceHistory, removeWatch, updateWatch } from './repo/watches'
import { evaluateAlerts, listAlerts, listDrafts, markAllRead, markRead, removeDraft, saveDraft } from './repo/alerts'
import { ValidationError, UserError } from './repo/errors'
import { loadDemoData, resetData } from './seed'
import { FIELDS, autoMap, decodeText, detectReport, parseDelimited, tableFromSheet, cellText, type Table } from './imports/parse'
import { applyImport, missingRequired, recentImports } from './imports/apply'
import { PriceQueue, type FetchPage } from './prices/queue'
import { fetchPage } from './prices/net'
import { AI_MODELS, AiError, testKey, translateListing, writeListing } from './ai/writer'
import { clearApiKey, encryptionAvailable, hasApiKey, readApiKey, saveApiKey } from './secrets'

export interface AppContext {
  db: Db
  dataPath: string
  backup: (dest: string) => void
  restore: (src: string) => Promise<void>
}

const MAX_IMPORT_BYTES = 50 * 1024 * 1024
const pendingImports = new Map<string, { table: Table; fileName: string; at: number }>()

const ok = <T>(data: T): Result<T> => ({ ok: true, data })
function fail(e: unknown): Result<never> {
  if (e instanceof ValidationError) return { ok: false, error: 'validation', fields: e.fields }
  if (e instanceof UserError) return { ok: false, error: e.code, code: e.code }
  if (e instanceof AiError) return { ok: false, error: e.message, code: e.code }
  const msg = e instanceof Error ? e.message : String(e)
  if (/^[a-z]+\.[a-zA-Z.]+$/.test(msg)) return { ok: false, error: msg, code: msg }
  console.error(e)
  return { ok: false, error: msg.slice(0, 300) }
}

function t(lang: Lang, key: string, params: Record<string, string | number> = {}): string {
  let cur: unknown = lang === 'ar' ? ar : en
  for (const part of key.split('.')) cur = cur && typeof cur === 'object' ? (cur as Record<string, unknown>)[part] : undefined
  const raw = typeof cur === 'string' ? cur : key
  return raw.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m))
}

const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.slice(0, max) : '')
const isKind = (k: unknown): k is ImportKind => k === 'orders' || k === 'inventory'
const isLang = (l: unknown): l is Lang => l === 'ar' || l === 'en'

/** Allow opening only https pages on the marketplaces, Anthropic's console, and this app's docs. */
function safeExternal(url: string): boolean {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    return !!parseProductUrl(url) || ['console.anthropic.com', 'platform.claude.com', 'sellercentral.amazon.eg', 'sellercentral.amazon.sa', 'sellercentral.amazon.ae'].includes(u.hostname)
  } catch {
    return false
  }
}

export function registerIpc(ctx: AppContext, getWindow: () => BrowserWindow | null) {
  const send = (channel: string, payload: unknown) => getWindow()?.webContents.send(channel, payload)

  const notify = (alerts: Alert[]) => {
    const settings = getSettings(ctx.db)
    if (!alerts.length) return
    send('alerts:new', alerts)
    if (!settings.notifications || !Notification.isSupported()) return
    for (const a of alerts.slice(0, 3)) {
      const p = a.params as Record<string, string | number>
      const store = p.marketplace ? t(settings.lang, 'storeName', { marketplace: t(settings.lang, `marketplace.${p.marketplace}`), country: t(settings.lang, `country.${p.country}`) }) : ''
      const money = (m: unknown) => (typeof m === 'number' ? formatMoney(m, String(p.currency || 'EGP'), settings.lang) : '')
      const body = t(settings.lang, `alerts.${a.kind}`, { ...p, store, price: money(p.priceMinor), own: money(p.ownMinor), from: money(p.fromMinor), to: money(p.toMinor) })
      new Notification({ title: t(settings.lang, 'app.name'), body }).show()
    }
  }
  const alertsAfterChange = () => {
    notify(evaluateAlerts(ctx.db))
    send('data:changed', null)
  }

  // End-to-end tests only: serve product pages from fixture files and skip the polite delay.
  const fixtureDir = process.env.SELLER_DESK_E2E_FETCH_DIR
  const fetcher: FetchPage = fixtureDir
    ? async (url) => {
        const id = url.split('/').filter(Boolean).pop()!.replace(/[^\w-]/g, '')
        const file = join(fixtureDir, `${id}.html`)
        const statusFile = join(fixtureDir, `${id}.status`)
        const status = existsSync(statusFile) ? Number(readFileSync(statusFile, 'utf8').trim()) : existsSync(file) ? 200 : 404
        return { status, finalUrl: url, body: existsSync(file) ? readFileSync(file, 'utf8') : '' }
      }
    : fetchPage
  const queueOpts = process.env.SELLER_DESK_E2E_FAST ? { minGapMs: 0, jitterMs: 0 } : {}
  const queue = new PriceQueue(ctx.db, fetcher, {
    progress: (p: PriceProgress) => send('prices:progress', p),
    done: (alerts) => {
      notify(alerts)
      send('prices:done', null)
      send('data:changed', null)
    }
  }, queueOpts)
  const timer = setInterval(() => queue.tick(), 5 * 60 * 1000)
  app.on('before-quit', () => clearInterval(timer))
  setTimeout(() => queue.tick(), 30 * 1000)

  const h = (channel: string, fn: (...args: any[]) => unknown) => ipcMain.handle(channel, (_e, ...args) => fn(...args)) // eslint-disable-line @typescript-eslint/no-explicit-any

  // app
  h('app:info', () => ({ version: app.getVersion(), dataPath: ctx.dataPath, platform: process.platform }))
  h('app:openExternal', async (url: unknown) => {
    if (typeof url === 'string' && safeExternal(url)) await shell.openExternal(url)
  })

  // settings / setup / stores
  h('settings:get', () => getSettings(ctx.db))
  h('settings:set', (patch: unknown) => {
    const s = setSettings(ctx.db, (patch && typeof patch === 'object' ? patch : {}) as Record<string, never>)
    if (!AI_MODELS.includes(s.aiModel)) return setSettings(ctx.db, { aiModel: AI_MODELS[0] })
    return s
  })
  h('setup:complete', (input: SetupInput) => {
    try {
      const stores = (input?.stores ?? []).filter((s) => (s.marketplace === 'amazon' || s.marketplace === 'noon') && ['EG', 'SA', 'AE'].includes(s.country))
      if (!stores.length) throw new UserError('setup.needStore')
      tx(ctx.db, () => {
        const created = stores.map((s) => addStore(ctx.db, s.marketplace, s.country))
        if (input.demo) loadDemoData(ctx.db, created)
        setSettings(ctx.db, { setupDone: true, lang: isLang(input.lang) ? input.lang : 'ar' })
      })
      evaluateAlerts(ctx.db)
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
  h('stores:list', () => listStores(ctx.db))
  h('stores:setEnabled', (id: string, enabled: boolean) => {
    setStoreEnabled(ctx.db, str(id, 64), !!enabled)
    alertsAfterChange()
    return listStores(ctx.db)
  })
  h('stores:add', (m: Marketplace, c: Country) => {
    try {
      if (!(m === 'amazon' || m === 'noon') || !['EG', 'SA', 'AE'].includes(c)) throw new UserError('common.unknownError')
      addStore(ctx.db, m, c)
      return ok(listStores(ctx.db))
    } catch (e) {
      return fail(e)
    }
  })

  // dashboard, products, orders
  h('dashboard:summary', (range: { from: string; to: string }, storeIds: string[]) => {
    const iso = /^\d{4}-\d{2}-\d{2}$/
    if (!range || !iso.test(range.from) || !iso.test(range.to)) throw new Error('bad range')
    return dashboardSummary(ctx.db, range.from <= range.to ? range : { from: range.to, to: range.from }, Array.isArray(storeIds) ? storeIds.map((s) => str(s, 64)) : [])
  })
  h('products:list', (q: Record<string, unknown>) => listProducts(ctx.db, q ?? {}))
  h('products:stats', (storeId?: string) => productStats(ctx.db, storeId ? str(storeId, 64) : undefined))
  h('products:get', (id: string) => getProduct(ctx.db, str(id, 64)))
  h('products:save', (input: ProductInput) => {
    try {
      const p = saveProduct(ctx.db, input)
      alertsAfterChange()
      return ok(p)
    } catch (e) {
      return fail(e)
    }
  })
  h('products:remove', (id: string) => {
    try {
      removeProduct(ctx.db, str(id, 64))
      alertsAfterChange()
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
  h('orders:list', (q: Record<string, unknown>) => listOrders(ctx.db, q ?? {}))
  h('orders:get', (id: string) => getOrder(ctx.db, str(id, 64)))

  // imports
  h('imports:pick', async (storeId: string, kind: ImportKind): Promise<Result<ImportPreview> | null> => {
    try {
      const store = getStore(ctx.db, str(storeId, 64))
      if (!store || !isKind(kind)) throw new UserError('common.unknownError')
      const win = getWindow()
      const opts = { properties: ['openFile' as const], filters: [{ name: 'Reports', extensions: ['csv', 'txt', 'tsv', 'xlsx'] }] }
      const res = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
      if (res.canceled || !res.filePaths[0]) return null
      const path = res.filePaths[0]
      if ((await stat(path)).size > MAX_IMPORT_BYTES) throw new UserError('common.unknownError', 'file larger than 50 MB')
      const buf = await readFile(path)
      const table = extname(path).toLowerCase() === '.xlsx' ? tableFromSheet((await readSheet(buf)) as never) : parseDelimited(decodeText(buf))
      if (!table.headers.length) throw new UserError('common.unknownError', 'the file is empty')
      const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      for (const [k, v] of pendingImports) if (Date.now() - v.at > 15 * 60 * 1000) pendingImports.delete(k)
      pendingImports.set(token, { table, fileName: basename(path), at: Date.now() })
      return ok({
        token,
        fileName: basename(path),
        headers: table.headers,
        sample: table.rows.slice(0, 5).map((r) => r.map((c) => cellText(c).slice(0, 120))),
        rowCount: table.rows.length,
        mapping: autoMap(table.headers, kind, store.marketplace),
        fields: FIELDS[kind],
        detected: detectReport(table.headers)
      })
    } catch (e) {
      return fail(e)
    }
  })
  h('imports:run', (token: string, storeId: string, kind: ImportKind, mapping: Record<string, string>) => {
    try {
      const pending = pendingImports.get(str(token, 100))
      const store = getStore(ctx.db, str(storeId, 64))
      if (!pending || !store || !isKind(kind)) throw new UserError('common.unknownError', 'choose the file again')
      const clean = Object.fromEntries(Object.entries(mapping ?? {}).filter(([k, v]) => typeof v === 'string' && FIELDS[kind].some((f) => f.key === k) && pending.table.headers.includes(v)))
      if (missingRequired(kind, clean, pending.table.headers).length) throw new UserError('import.requiredMissing')
      const result = applyImport(ctx.db, store, kind, pending.table, clean, pending.fileName)
      pendingImports.delete(token)
      alertsAfterChange()
      return ok(result)
    } catch (e) {
      return fail(e)
    }
  })
  h('imports:recent', () => recentImports(ctx.db))

  // prices
  h('prices:watches', (productId?: string) => listWatchRows(ctx.db, productId ? str(productId, 64) : undefined))
  h('prices:addWatch', (input: { productId: string; url: string; kind: 'own' | 'competitor'; label: string; storeId?: string }) => {
    try {
      const w = addWatch(ctx.db, { productId: str(input?.productId, 64), url: str(input?.url, 2000), kind: input?.kind === 'own' ? 'own' : 'competitor', label: str(input?.label, 80), storeId: input?.storeId ? str(input.storeId, 64) : undefined })
      send('data:changed', null)
      return ok(w)
    } catch (e) {
      return fail(e)
    }
  })
  h('prices:updateWatch', (id: string, patch: { label?: string; enabled?: boolean }) => {
    try {
      return ok(updateWatch(ctx.db, str(id, 64), { label: patch?.label !== undefined ? str(patch.label, 80) : undefined, enabled: patch?.enabled }))
    } catch (e) {
      return fail(e)
    }
  })
  h('prices:removeWatch', (id: string) => {
    removeWatch(ctx.db, str(id, 64))
    alertsAfterChange()
    return ok(true as const)
  })
  h('prices:check', (watchId?: string) => ok({ queued: queue.enqueue(watchId ? str(watchId, 64) : undefined) }))
  h('prices:history', (watchId: string, days: number) => priceHistory(ctx.db, str(watchId, 64), Math.min(365, Math.max(1, Number(days) || 30))))
  h('prices:progress', () => queue.progress())
  h('prices:testUrl', async (url: string) => {
    try {
      return ok(await queue.testUrl(str(url, 2000)))
    } catch (e) {
      return fail(e)
    }
  })

  // fees
  h('fees:list', () => listFees(ctx.db))
  h('fees:save', (p: Parameters<typeof saveFee>[1]) => {
    try {
      return ok(saveFee(ctx.db, p))
    } catch (e) {
      return fail(e)
    }
  })
  h('fees:remove', (id: string) => {
    try {
      removeFee(ctx.db, str(id, 64))
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })

  // AI writer
  const aiStatus = () => ({ hasKey: hasApiKey(ctx.db), encryptionAvailable: encryptionAvailable(), model: getSettings(ctx.db).aiModel })
  const requireKey = () => {
    const k = readApiKey(ctx.db)
    if (!k) throw new AiError('writer.errors.noKey')
    return k
  }
  h('ai:status', aiStatus)
  h('ai:setKey', (key: string) => {
    try {
      const k = str(key, 400).trim()
      if (!/^sk-ant-[\w-]{10,}$/.test(k)) throw new AiError('writer.errors.badKey')
      saveApiKey(ctx.db, k)
      return ok(aiStatus())
    } catch (e) {
      return fail(e)
    }
  })
  h('ai:clearKey', () => {
    clearApiKey(ctx.db)
    return aiStatus()
  })
  h('ai:testKey', async () => {
    try {
      await testKey(requireKey(), getSettings(ctx.db).aiModel)
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
  h('ai:write', async (facts: ListingFacts, langs: Lang[]) => {
    try {
      const clean: ListingFacts = {
        productId: facts?.productId ? str(facts.productId, 64) : undefined,
        marketplace: facts?.marketplace === 'noon' ? 'noon' : 'amazon',
        name: str(facts?.name, 300), brand: str(facts?.brand, 120), category: str(facts?.category, 120),
        features: str(facts?.features, 4000), audience: str(facts?.audience, 300), keywords: str(facts?.keywords, 500),
        tone: facts?.tone === 'premium' || facts?.tone === 'friendly' ? facts.tone : 'clear'
      }
      return ok(await writeListing(requireKey(), getSettings(ctx.db).aiModel, clean, (Array.isArray(langs) ? langs : []).filter(isLang)))
    } catch (e) {
      return fail(e)
    }
  })
  h('ai:translate', async (draft: ListingDraft, to: Lang) => {
    try {
      if (!isLang(to)) throw new AiError('writer.errors.badRequest')
      return ok(await translateListing(requireKey(), getSettings(ctx.db).aiModel, draft, to))
    } catch (e) {
      return fail(e)
    }
  })
  h('drafts:list', (productId?: string) => listDrafts(ctx.db, productId ? str(productId, 64) : undefined))
  h('drafts:save', (d: ListingDraft) => {
    try {
      return ok(saveDraft(ctx.db, d))
    } catch (e) {
      return fail(e)
    }
  })
  h('drafts:remove', (id: string) => {
    removeDraft(ctx.db, str(id, 64))
    return ok(true as const)
  })

  // alerts
  h('alerts:list', (unreadOnly?: boolean) => listAlerts(ctx.db, !!unreadOnly))
  h('alerts:markRead', (id: string) => markRead(ctx.db, str(id, 64)))
  h('alerts:markAllRead', () => markAllRead(ctx.db))

  // data
  h('data:backup', async () => {
    try {
      const win = getWindow()
      const name = `seller-desk-backup-${new Date().toISOString().slice(0, 10)}.sqlite`
      const opts = { defaultPath: name, filters: [{ name: 'Backup', extensions: ['sqlite'] }] }
      const res = win ? await dialog.showSaveDialog(win, opts) : await dialog.showSaveDialog(opts)
      if (res.canceled || !res.filePath) return null
      ctx.backup(res.filePath)
      return ok(res.filePath)
    } catch (e) {
      return fail(e)
    }
  })
  h('data:restore', async () => {
    try {
      const win = getWindow()
      const opts = { properties: ['openFile' as const], filters: [{ name: 'Backup', extensions: ['sqlite'] }] }
      const res = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
      if (res.canceled || !res.filePaths[0]) return null
      await ctx.restore(res.filePaths[0])
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
  h('data:loadDemo', () => {
    try {
      loadDemoData(ctx.db)
      alertsAfterChange()
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
  h('data:reset', () => {
    try {
      resetData(ctx.db)
      alertsAfterChange()
      return ok(true as const)
    } catch (e) {
      return fail(e)
    }
  })
}
