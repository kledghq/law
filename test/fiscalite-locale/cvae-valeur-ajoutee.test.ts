import { describe, expect, it } from 'vitest'
import { cvaeValueAdded } from '../../src/index.js'

describe('cvaeValueAdded (CGI art. 1586 sexies, I, 1, 4 and 7)', () => {
  it('sums turnover and value added, above 2^31 cents, with destocking deducted', () => {
    const r = cvaeValueAdded({
      year: 2026, salesCents: 5_000_000_000, reinvoicedCostsCents: 10_000_000, otherOperatingIncomeCents: 5_000_000, operatingGrantsCents: 25_000_000,
      stockChangeCents: -20_000_000, purchasesCents: 3_000_000_000, externalServicesCents: 500_000_000, turnoverTaxesCents: 10_000_000, otherOperatingChargesCents: 10_000_000,
    })
    expect(r).toMatchObject({ applicable: true, turnoverCents: 5_010_000_000, valueAddedCents: 1_500_000_000, capped: false, valueAddedKeptCents: 1_500_000_000 })
  })
  it('caps a services company at 80 % of turnover', () => {
    expect(cvaeValueAdded({ year: 2026, salesCents: 100_000_000, externalServicesCents: 10_000_000 })).toMatchObject({ valueAddedCents: 90_000_000, capped: true, valueAddedKeptCents: 80_000_000 })
  })
  it('has no rule before 2014', () => {
    expect(cvaeValueAdded({ year: 2013, salesCents: 1 }).applicable).toBe(false)
  })
})
