import type { Country, Marketplace } from './types'

export const AMAZON_HOSTS: Record<Country, string> = { EG: 'amazon.eg', SA: 'amazon.sa', AE: 'amazon.ae' }
export const NOON_HOST = 'noon.com'
const NOON_PATH: Record<Country, RegExp> = { EG: /^\/egypt-(en|ar)\//i, SA: /^\/saudi-(en|ar)\//i, AE: /^\/uae-(en|ar)\//i }

export interface ParsedProductUrl {
  marketplace: Marketplace
  country: Country | null
  host: string
  url: string // normalized: https, no tracking params
  id: string | null // ASIN or Noon SKU when visible in the path
}

const stripWww = (h: string) => h.replace(/^www\./i, '').toLowerCase()

/** Accepts only Amazon (.eg/.sa/.ae) and Noon product pages. Returns null for anything else. */
export function parseProductUrl(input: string): ParsedProductUrl | null {
  let u: URL
  try {
    u = new URL(input.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  if (u.username || u.password || u.port) return null
  const host = stripWww(u.hostname)
  const amazonCountry = (Object.entries(AMAZON_HOSTS) as Array<[Country, string]>).find(([, h]) => h === host)?.[0]
  if (amazonCountry) {
    const m = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/i)
    const asin = m ? m[1].toUpperCase() : null
    const url = asin ? `https://www.${host}/dp/${asin}` : `https://www.${host}${u.pathname}`
    return { marketplace: 'amazon', country: amazonCountry, host: `www.${host}`, url, id: asin }
  }
  if (host === NOON_HOST) {
    const country = (Object.entries(NOON_PATH) as Array<[Country, RegExp]>).find(([, re]) => re.test(u.pathname))?.[0] ?? null
    // noon product paths look like /egypt-en/<slug>/<SKU>/p/
    const m = u.pathname.match(/\/([A-Z0-9]{8,})\/p\/?$/i)
    const url = `https://www.noon.com${u.pathname}`
    return { marketplace: 'noon', country, host: 'www.noon.com', url, id: m ? m[1].toUpperCase() : null }
  }
  return null
}

export function expectedHost(marketplace: Marketplace, country: Country): string {
  return marketplace === 'amazon' ? `www.${AMAZON_HOSTS[country]}` : 'www.noon.com'
}

/** Does this URL belong to the given store? */
export function urlMatchesStore(input: string, marketplace: Marketplace, country: Country): boolean {
  const p = parseProductUrl(input)
  if (!p || p.marketplace !== marketplace) return false
  return p.country === null || p.country === country
}
