import { describe, expect, it } from 'vitest'
import Anthropic from '@anthropic-ai/sdk'
import { writeListing, translateListing, testKey, mapError, byteLength, AiError } from '../src/main/ai/writer'
import type { ListingFacts } from '../src/shared/types'

const facts: ListingFacts = { marketplace: 'amazon', name: 'Steel bottle 750 ml', brand: 'Demo', category: 'Kitchen', features: 'Double wall\nKeeps cold 24 h', audience: 'Gym goers', keywords: 'water bottle', tone: 'clear' }

function fakeClient(reply: { stop_reason?: string; text?: string; throws?: unknown }, seen: unknown[] = []) {
  return () => ({
    beta: { messages: { create: async (params: unknown) => {
      seen.push(params)
      if (reply.throws) throw reply.throws
      return { model: 'claude-opus-5-5', stop_reason: reply.stop_reason ?? 'end_turn', content: [{ type: 'text', text: reply.text ?? '' }] }
    } } },
    models: { retrieve: async () => { if (reply.throws) throw reply.throws; return {} } }
  }) as unknown as Anthropic
}

describe('listing writer', () => {
  it('sends structured-output and fallback settings and returns one draft per language in order', async () => {
    const seen: Array<Record<string, unknown>> = []
    const text = JSON.stringify({ listings: [
      { lang: 'en', title: 'Demo Steel Bottle 750 ml', bullets: ['Keeps drinks cold for 24 hours', '', 'b', 'c', 'd', 'e', 'f'], description: 'x', keywords: 'flask, gym ,  sport' },
      { lang: 'ar', title: 'زجاجة', bullets: ['تحافظ على البرودة'], description: 'وصف', keywords: 'زجاجة،رياضة' }
    ] })
    const out = await writeListing('k', 'claude-opus-5-5', facts, ['ar', 'en'], fakeClient({ text }, seen))
    expect(out.map((d) => d.lang)).toEqual(['ar', 'en'])
    expect(out[1].bullets).toHaveLength(5) // empty dropped, capped at the marketplace limit
    expect(out[1].keywords).toBe('flask gym sport')
    expect(out[0].keywords).toBe('زجاجة رياضة')
    const p = seen[0]
    expect(p.model).toBe('claude-opus-5-5')
    expect(p.fallbacks).toBe('default')
    expect(p.betas).toEqual(['server-side-fallback-2026-07-01'])
    expect((p.output_config as { format: { type: string } }).format.type).toBe('json_schema')
    expect(String((p.messages as Array<{ content: string }>)[0].content)).toContain('<product>')
  })
  it('does not ask for fallbacks on Haiku', async () => {
    const seen: Array<Record<string, unknown>> = []
    await writeListing('k', 'claude-haiku-5-5', facts, ['en'], fakeClient({ text: JSON.stringify({ listings: [{ lang: 'en', title: 't', bullets: [], description: 'd', keywords: '' }] }) }, seen))
    expect(seen[0].fallbacks).toBeUndefined()
  })
  it('turns refusals, cut-off answers and bad JSON into clear errors', async () => {
    await expect(writeListing('k', 'claude-opus-5-5', facts, ['en'], fakeClient({ stop_reason: 'refusal' }))).rejects.toMatchObject({ code: 'writer.errors.refused' })
    await expect(writeListing('k', 'claude-opus-5-5', facts, ['en'], fakeClient({ stop_reason: 'max_tokens' }))).rejects.toMatchObject({ code: 'writer.errors.truncated' })
    await expect(writeListing('k', 'claude-opus-5-5', facts, ['en'], fakeClient({ text: 'not json' }))).rejects.toMatchObject({ code: 'writer.errors.badOutput' })
    await expect(writeListing('k', 'claude-opus-5-5', { ...facts, features: ' ' }, ['en'], fakeClient({}))).rejects.toMatchObject({ code: 'writer.needFeatures' })
  })
  it('maps SDK errors', async () => {
    const h = new Headers()
    expect(mapError(new Anthropic.AuthenticationError(401, { type: 'error', error: { type: 'authentication_error', message: 'x' } }, 'x', h)).code).toBe('writer.errors.badKey')
    expect(mapError(new Anthropic.RateLimitError(429, undefined, 'x', h)).code).toBe('writer.errors.rateLimited')
    expect(mapError(new Anthropic.APIConnectionError({ message: 'x' })).code).toBe('writer.errors.network')
    expect(mapError(new Anthropic.APIConnectionTimeoutError()).code).toBe('writer.errors.timeout')
    await expect(testKey('bad', 'claude-opus-5-5', fakeClient({ throws: new Anthropic.AuthenticationError(401, undefined, 'x', h) }))).rejects.toBeInstanceOf(AiError)
  })
  it('translates into the requested language', async () => {
    const d = await translateListing('k', 'claude-opus-5-5', { marketplace: 'noon', lang: 'en', title: 'T', bullets: ['a'], description: 'd', keywords: 'k' }, 'ar',
      fakeClient({ text: JSON.stringify({ listings: [{ lang: 'ar', title: 'ع', bullets: ['أ'], description: 'و', keywords: 'ك' }] }) }))
    expect(d).toMatchObject({ lang: 'ar', marketplace: 'noon', title: 'ع' })
  })
  it('counts bytes the way Amazon does', () => {
    expect(byteLength('abc')).toBe(3)
    expect(byteLength('زجاجة')).toBe(10)
  })
})
