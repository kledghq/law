import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../src/api/formulaires.js'
import { isInstalment2571, payrollTax2502 } from '../src/index.js'

const E = 100
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('2502-SD: lines 22, 22 bis and 23', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: surplus refunded and carried forward`, () => {
      const r = held(payrollTax2502({ millesime, baseACents: 0, instalmentsPaidCents: 1_000 * E, surplus: { refundCents: 600_40, carryForwardCents: 400 * E } }))
      expect(r.lineQ).toBe(1_000)
      expect(r.surplus).toEqual({ line22: 600, line22bis: 0, line23: 400, fullyAllocated: true })
    })
    it(`millésime ${millesime}: refund and imputation together are refused, amounts above 2^31 cents`, () => {
      const r = held(payrollTax2502({ millesime, baseACents: 0, instalmentsPaidCents: 30_000_001 * E, surplus: { refundCents: 15_000_000 * E, imputationCents: 15_000_001 * E } }))
      expect(r.lineQ).toBe(30_000_001)
      expect(r.surplus).toEqual({ line22: 15_000_000, line22bis: 15_000_001, line23: 0, fullyAllocated: false })
    })
  }
  it('no surplus without the input', () => {
    expect(held(payrollTax2502({ millesime: 2026 })).surplus).toBeUndefined()
  })
})

describe('2571-SD: boxes 01 to 36 of page 1', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: modulation ticked, amounts above 2^31 cents`, () => {
      const r = held(isInstalment2571({
        millesime, normalRateProfitCents: 400_000_000 * E, creditsCents: [1_000_000 * E], rentalIncomeCents: 10_000 * E,
        exceptionalContributionCents: 1_000_000 * E, estimatedCorporateTaxCents: 100_000_000 * E, isInstalmentsAlreadyPaidCents: 75_000_000 * E,
        estimatedSocialContributionCents: 1_000 * E,
      }))
      expect(r.boxes).toEqual({ '01': 1_000_000, '03': 24_000_000, '04': true, '07': 250, '08': 0, '09': false, '35': 980_000, '36': 0 })
    })
    it(`millésime ${millesime}: no estimate, boxes unticked`, () => {
      const r = held(isInstalment2571({ millesime, normalRateProfitCents: 400_000_000 * E, shippingBaseCents: 1_000_000 * E }))
      expect(r.boxes).toEqual({ '01': 0, '03': 25_000_000, '04': false, '07': 0, '08': 0, '09': false, '35': 0, '36': 117_600 })
    })
  }
})
