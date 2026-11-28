import type { FeeProfile } from './types'

export interface ProfitInput {
  priceMinor: number // selling price, VAT-inclusive as shown to the shopper
  costMinor: number
  shippingMinor: number
  adsMinor: number
  otherMinor: number
}

export interface ProfitResult {
  referralMinor: number
  fixedMinor: number
  fulfilmentMinor: number
  vatOnFeesMinor: number
  feesMinor: number
  costsMinor: number
  netMinor: number
  margin: number | null // of the selling price
  roi: number | null // of product cost
  breakEvenMinor: number | null
}

const r = Math.round

function feesAt(price: number, f: FeeProfile) {
  const referral = Math.max(r((price * f.referralBp) / 10000), f.minReferralMinor)
  const before = referral + f.fixedFeeMinor + f.fulfilmentFeeMinor
  const vat = r((before * f.vatOnFeesBp) / 10000)
  return { referral, fixed: f.fixedFeeMinor, fulfilment: f.fulfilmentFeeMinor, vat, total: before + vat }
}

/** Profit per unit after marketplace fees (with VAT on those fees) and the seller's own costs. */
export function computeProfit(input: ProfitInput, fee: FeeProfile): ProfitResult {
  const price = Math.max(0, r(input.priceMinor))
  const f = feesAt(price, fee)
  const costs = Math.max(0, input.costMinor) + Math.max(0, input.shippingMinor) + Math.max(0, input.adsMinor) + Math.max(0, input.otherMinor)
  const net = price - f.total - costs
  // Break-even: smallest price where profit >= 0. Fees grow with price, so search.
  let breakEven: number | null = null
  const profitAt = (p: number) => p - feesAt(p, fee).total - costs
  if (fee.referralBp * (1 + fee.vatOnFeesBp / 10000) < 10000) {
    let lo = 0
    let hi = Math.max(100, costs * 4 + fee.fixedFeeMinor * 4 + fee.fulfilmentFeeMinor * 4 + fee.minReferralMinor * 4)
    while (profitAt(hi) < 0 && hi < 1e12) hi *= 2
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (profitAt(mid) >= 0) hi = mid
      else lo = mid
    }
    breakEven = hi
  }
  return {
    referralMinor: f.referral,
    fixedMinor: f.fixed,
    fulfilmentMinor: f.fulfilment,
    vatOnFeesMinor: f.vat,
    feesMinor: f.total,
    costsMinor: costs,
    netMinor: net,
    margin: price > 0 ? net / price : null,
    roi: input.costMinor > 0 ? net / input.costMinor : null,
    breakEvenMinor: breakEven
  }
}
