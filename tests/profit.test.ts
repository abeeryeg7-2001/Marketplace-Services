import { describe, expect, it } from 'vitest'
import { computeProfit } from '../src/shared/profit'
import type { FeeProfile } from '../src/shared/types'

const fee: FeeProfile = { id: 'f', storeId: 's', name: 'x', referralBp: 1000, minReferralMinor: 0, fixedFeeMinor: 500, fulfilmentFeeMinor: 2000, vatOnFeesBp: 1400, isDefault: true }

describe('profit', () => {
  it('works out fees, VAT on fees and profit', () => {
    const r = computeProfit({ priceMinor: 30000, costMinor: 12000, shippingMinor: 1000, adsMinor: 1500, otherMinor: 0 }, fee)
    expect(r.referralMinor).toBe(3000)
    expect(r.vatOnFeesMinor).toBe(770) // 14% of 3000 + 500 + 2000
    expect(r.feesMinor).toBe(6270)
    expect(r.netMinor).toBe(30000 - 6270 - 14500)
    expect(r.margin).toBeCloseTo(9230 / 30000)
    expect(r.roi).toBeCloseTo(9230 / 12000)
  })
  it('finds the break-even price', () => {
    const r = computeProfit({ priceMinor: 10000, costMinor: 12000, shippingMinor: 0, adsMinor: 0, otherMinor: 0 }, fee)
    expect(r.netMinor).toBeLessThan(0)
    const be = r.breakEvenMinor!
    expect(computeProfit({ priceMinor: be, costMinor: 12000, shippingMinor: 0, adsMinor: 0, otherMinor: 0 }, fee).netMinor).toBeGreaterThanOrEqual(0)
    expect(computeProfit({ priceMinor: be - 1, costMinor: 12000, shippingMinor: 0, adsMinor: 0, otherMinor: 0 }, fee).netMinor).toBeLessThan(0)
  })
  it('applies the minimum referral fee', () => {
    expect(computeProfit({ priceMinor: 1000, costMinor: 0, shippingMinor: 0, adsMinor: 0, otherMinor: 0 }, { ...fee, minReferralMinor: 500 }).referralMinor).toBe(500)
  })
})
