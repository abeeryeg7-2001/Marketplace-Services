import { app, session } from 'electron'
import type { Lang } from '@shared/types'
import type { PageResponse } from './extract'

const MAX_BYTES = 6 * 1024 * 1024
const TIMEOUT_MS = 25000

let configured = false

/**
 * Pages are fetched with Chromium's own network stack in a separate, persistent session,
 * so they arrive the way a normal browser would load them. One fixed browser identity, no rotation.
 */
function pricesSession() {
  const ses = session.fromPartition('persist:prices')
  if (!configured) {
    // The plain Chromium user agent, without the app and Electron tokens
    const ua = app.userAgentFallback.replace(/\s(Electron|seller-desk|Seller Desk)\/[\d.]+/gi, '')
    ses.setUserAgent(ua)
    configured = true
  }
  return ses
}

export async function fetchPage(url: string, lang: Lang): Promise<PageResponse> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await pricesSession().fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': lang === 'ar' ? 'ar,en;q=0.8' : 'en,ar;q=0.6'
      }
    })
    const reader = res.body?.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        total += value.byteLength
        if (total > MAX_BYTES) {
          await reader.cancel()
          break
        }
        chunks.push(value)
      }
    }
    const buf = new Uint8Array(Math.min(total, MAX_BYTES))
    let off = 0
    for (const c of chunks) {
      buf.set(c.subarray(0, buf.length - off), off)
      off += c.byteLength
      if (off >= buf.length) break
    }
    return { status: res.status, finalUrl: res.url || url, body: new TextDecoder('utf-8').decode(buf) }
  } finally {
    clearTimeout(timer)
  }
}
