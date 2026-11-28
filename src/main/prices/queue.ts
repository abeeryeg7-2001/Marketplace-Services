import type { Alert, Lang, PriceCheckResult, PriceProgress } from '@shared/types'
import { parseProductUrl } from '@shared/urls'
import { get, run, type Db } from '../db'
import { evaluateAlerts, raise } from '../repo/alerts'
import { enabledWatches, getWatch, recordCheck } from '../repo/watches'
import { getSettings } from '../repo/core'
import { extractPrice, type PageResponse } from './extract'

export type FetchPage = (url: string, lang: Lang) => Promise<PageResponse>

export interface QueueOptions {
  minGapMs: number // between two requests to the same site
  jitterMs: number
  baseBackoffMs: number // first pause after a block
  maxBackoffMs: number
  now: () => number
  sleep: (ms: number) => Promise<void>
}

export const DEFAULT_QUEUE_OPTIONS: QueueOptions = {
  minGapMs: 15000,
  jitterMs: 10000,
  baseBackoffMs: 2 * 3600 * 1000,
  maxBackoffMs: 24 * 3600 * 1000,
  now: () => Date.now(),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms))
}

interface Pause { until: number; level: number }

export class PriceQueue {
  private queue: string[] = []
  private running: string | null = null
  private total = 0
  private done = 0
  private lastRequest = new Map<string, number>()
  private busy = false
  private opts: QueueOptions

  constructor(
    private db: Db,
    private fetchPage: FetchPage,
    private events: { progress: (p: PriceProgress) => void; done: (alerts: Alert[]) => void },
    opts: Partial<QueueOptions> = {}
  ) {
    this.opts = { ...DEFAULT_QUEUE_OPTIONS, ...opts }
  }

  // ---- site pauses (persisted so a restart does not reset a block) ----
  private getPause(host: string): Pause | null {
    const r = get<{ value: string }>(this.db, 'select value from meta where key = ?', [`pause:${host}`])
    if (!r) return null
    try {
      return JSON.parse(r.value) as Pause
    } catch {
      return null
    }
  }
  private setPause(host: string, p: Pause | null) {
    if (p) run(this.db, "insert into meta (key, value) values (?, ?) on conflict(key) do update set value = excluded.value", [`pause:${host}`, JSON.stringify(p)])
    else run(this.db, "update meta set value = json_set(value, '$.until', 0) where key = ?", [`pause:${host}`])
  }
  isPaused(host: string): number | null {
    const p = this.getPause(host)
    return p && p.until > this.opts.now() ? p.until : null
  }

  progress(): PriceProgress {
    const pausedHosts: PriceProgress['pausedHosts'] = []
    for (const host of ['www.amazon.eg', 'www.amazon.sa', 'www.amazon.ae', 'www.noon.com']) {
      const until = this.isPaused(host)
      if (until) pausedHosts.push({ host, until: new Date(until).toISOString() })
    }
    return { queued: this.total, done: this.done, running: this.running, pausedHosts }
  }

  /** Queue one watch, or every enabled watch. Returns how many were added. */
  enqueue(watchId?: string): number {
    const ids = watchId ? [watchId] : enabledWatches(this.db).map((w) => w.id)
    let added = 0
    for (const id of ids) {
      if (this.queue.includes(id) || this.running === id) continue
      this.queue.push(id)
      added++
    }
    if (!this.busy) {
      this.total = this.queue.length
      this.done = 0
    } else this.total += added
    this.events.progress(this.progress())
    void this.drain()
    return added
  }

  /** Waits for the site's polite gap, then fetches once. */
  private async politeFetch(url: string, host: string, lang: Lang, minGap = this.opts.minGapMs): Promise<PageResponse> {
    const last = this.lastRequest.get(host) ?? 0
    const wait = last + minGap + Math.random() * this.opts.jitterMs - this.opts.now()
    if (wait > 0) await this.opts.sleep(wait)
    this.lastRequest.set(host, this.opts.now())
    return this.fetchPage(url, lang)
  }

  private async drain() {
    if (this.busy) return
    this.busy = true
    const created: Alert[] = []
    try {
      while (this.queue.length) {
        const id = this.queue.shift()!
        const w = getWatch(this.db, id)
        if (!w) {
          this.done++
          continue
        }
        const parsed = parseProductUrl(w.url)
        const host = parsed?.host ?? 'unknown'
        if (this.isPaused(host)) {
          this.done++ // skipped: the site asked us to stop
          this.events.progress(this.progress())
          continue
        }
        this.running = id
        this.events.progress(this.progress())
        const res = await this.checkOne(w.url, host)
        const prevOk = w.lastStatus === 'ok' ? w.lastPriceMinor : null
        recordCheck(this.db, id, res)
        if (res.status === 'ok' && w.kind === 'own' && prevOk !== null && res.priceMinor !== null && res.priceMinor !== prevOk) {
          const p = get<{ name: string }>(this.db, "select coalesce(nullif(name_en, ''), name_ar) name from products where id = ?", [w.productId])
          const a = raise(this.db, 'price_change', `pc:${id}:${res.priceMinor}`, { productId: w.productId, watchId: id }, { name: p?.name ?? '', fromMinor: prevOk, toMinor: res.priceMinor, currency: res.currency ?? '' })
          if (a) created.push(a)
        }
        if (res.status === 'blocked') {
          const prev = this.getPause(host)
          const level = prev && prev.until > this.opts.now() - this.opts.maxBackoffMs ? Math.min(prev.level + 1, 8) : 1
          const until = this.opts.now() + Math.min(this.opts.maxBackoffMs, this.opts.baseBackoffMs * 2 ** (level - 1))
          this.setPause(host, { until, level })
          const day = new Date(this.opts.now()).toISOString().slice(0, 10)
          const a = raise(this.db, 'blocked', `blocked:${host}:${day}`, { watchId: id }, { host, until: new Date(until).toISOString() })
          if (a) created.push(a)
        } else if (res.status === 'ok') {
          const prev = this.getPause(host)
          if (prev && prev.level > 0) this.setPause(host, { until: 0, level: 0 })
        }
        this.done++
        this.running = null
        this.events.progress(this.progress())
      }
      created.push(...evaluateAlerts(this.db))
    } finally {
      this.busy = false
      this.running = null
      this.events.progress(this.progress())
      this.events.done(created)
    }
  }

  private async checkOne(url: string, host: string): Promise<PriceCheckResult> {
    const settings = getSettings(this.db)
    try {
      const page = await this.politeFetch(url, host, settings.lang)
      return extractPrice(url, page)
    } catch (e) {
      return { status: 'error', priceMinor: null, currency: null, inStock: null, title: '', source: '', error: e instanceof Error ? e.message.slice(0, 200) : 'network error' }
    }
  }

  /** One-off check of a link the user is about to add. Respects pauses; shorter gap because a person is waiting. */
  async testUrl(url: string): Promise<PriceCheckResult> {
    const parsed = parseProductUrl(url)
    if (!parsed) return { status: 'error', priceMinor: null, currency: null, inStock: null, title: '', source: '', error: 'unsupported link' }
    const paused = this.isPaused(parsed.host)
    if (paused) return { status: 'blocked', priceMinor: null, currency: null, inStock: null, title: '', source: '', error: `paused until ${new Date(paused).toISOString()}` }
    try {
      const page = await this.politeFetch(parsed.url, parsed.host, getSettings(this.db).lang, 5000)
      return extractPrice(parsed.url, page)
    } catch (e) {
      return { status: 'error', priceMinor: null, currency: null, inStock: null, title: '', source: '', error: e instanceof Error ? e.message.slice(0, 200) : 'network error' }
    }
  }

  /** Automatic checks: queue watches not checked within the chosen interval. Called every few minutes. */
  tick(): number {
    const hours = getSettings(this.db).priceCheckHours
    if (!hours || this.busy) return 0
    const cutoff = new Date(this.opts.now() - hours * 3600 * 1000).toISOString()
    let n = 0
    for (const w of enabledWatches(this.db)) {
      if (!w.lastCheckedAt || w.lastCheckedAt < cutoff) n += this.enqueue(w.id)
    }
    return n
  }
}
