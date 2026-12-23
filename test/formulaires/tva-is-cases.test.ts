import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import { annex3310APenalties, ca12BoxCodes, ca12InstalmentsDeducted, ca3BoxCodes, isBalance2572, isInstalment2571, payrollTax2502, vatInstalment3514 } from '../../src/index.js'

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

describe('2572-SD: the lines beside the summary', () => {
  const input = {
    normalRateBaseCents: 400_000_000 * E, carriedCreditsCents: [1_000_000 * E], newCarriedCreditCents: 1_000_000 * E,
    isPaidCents: 120_000_000 * E, socialContributionBaseCents: 100_000_000 * E, socialContributionForeignCreditsCents: 10_000_40,
    rentalIncomeCents: 100_000 * E, rentalContributionPaidCents: 3_000 * E, excludedFromInstalmentsCents: 2_500_000_000_50,
  }
  const common = {
    lineIIB21Required: true, newRefundableCreditNameRequired: false, lineIID02: -21_000_000, lineIIE01: 2_500_000_001,
    line36: 3_300_000, line19: 10_000, lineIVA03: 3_000, lineIVA04: -500,
  }
  it('millésime 2025, amounts above 2^31 cents', () => {
    expect(held(isBalance2572({ millesime: 2025, ...input })).lines).toEqual(common)
  })
  it('millésime 2026 with cadres V and VI', () => {
    const r = held(isBalance2572({
      millesime: 2026, ...input, exceptionalPaidCents: 5_000_000 * E, shippingBaseCents: 10_000_000 * E,
      exceptionalTurnoverCents: 3_000_000_000 * E, shippingTurnoverCents: 1_500_000_000 * E,
    }))
    expect(r.lines).toEqual({
      ...common, lineVA01: 3_000_000_000, lineA6: 0, lineA7: 0, lineVA07: 5_000_000, lineVA08: -5_000_000,
      lineVIA01: 1_500_000_000, lineVIA05: 0, lineVIA06: 1_200_000,
    })
  })
  it('a 2025 turnover is refused', () => {
    expect(() => isBalance2572({ millesime: 2025, exceptionalTurnoverCents: 1 })).toThrow(RangeError)
  })
  it('the new refundable credit asks for its name', () => {
    expect(held(isBalance2572({ millesime: 2026, refundableCreditsCents: [500 * E], newRefundableCreditCents: 500 * E })).lines.newRefundableCreditNameRequired).toBe(true)
  })
})

describe('3514-SD 2015: line 04', () => {
  it('a reduced instalment that settles the estimated VAT ticks line 04, amounts above 2^31 cents', () => {
    const r = held(vatInstalment3514({
      millesime: 2015, previousYearVatCents: 40_000_000 * E, instalmentCents: 20_000_000_40,
      suspension: { estimatedYearVatCents: 50_000_000 * E, instalmentsPaidCents: 30_000_000 * E },
    }))
    expect(r.suspension).toEqual({ remainingVat: 20_000_000, line04: true })
  })
  it('an instalment short of the estimated VAT leaves line 04 blank', () => {
    const r = held(vatInstalment3514({ millesime: 2015, previousYearVatCents: 40_000 * E, instalmentCents: 10_000 * E, suspension: { estimatedYearVatCents: 50_000 * E, instalmentsPaidCents: 30_000 * E } }))
    expect(r.suspension).toEqual({ remainingVat: 20_000, line04: false })
  })
  it('no suspension without the input', () => {
    expect(held(vatInstalment3514({ millesime: 2015, previousYearVatCents: 0, instalmentCents: 0 })).suspension).toBeUndefined()
  })
})

describe('3310-CA3-SD: boxes 0061 and 0710', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: F9 is 0061, 24 is 0710`, () => {
      const r = held(ca3BoxCodes(millesime))
      expect(r.codes.F9).toBe(61)
      expect(r.codes['24']).toBe(710)
    })
  }
})

describe('3310-A-SD: boxes 9005, 9007 and 9006', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: 5 % and two rates, amounts above 2^31 cents`, () => {
      const r = held(annex3310APenalties({ millesime, sumCents: 40_000_000_40, rate9007Percent: 10, rate9006Percent: 0.2 }))
      expect([r.box9005, r.box9007, r.box9006]).toEqual([2_000_000, 4_000_000, 80_000])
    })
  }
  it('rates left blank give zero', () => {
    const r = held(annex3310APenalties({ millesime: 2026, sumCents: 1_000 * E }))
    expect([r.box9005, r.box9007, r.box9006]).toEqual([50, 0, 0])
  })
})

describe('3517-S-SD: boxes 0029, 0018, 4322, Z5 and 58', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: codes of 4D (0029) and of the net result (8900, 0705, 0018, 0020)`, () => {
      const r = held(ca12BoxCodes(millesime))
      expect(r.codes['4D']).toBe(29)
      expect([r.codes['28'], r.codes['29'], r.codes['30'], r.codes['35']]).toEqual([8900, 705, 18, 20])
    })
    it(`millésime ${millesime}: line 58, amounts above 2^31 cents`, () => {
      expect(held(ca12InstalmentsDeducted({ millesime, julyYear: 2025, decemberYear: 2025, line30Cents: 30_000_000_50 }))).toMatchObject({ line58July: true, line58December: true, consistent: true })
      expect(held(ca12InstalmentsDeducted({ millesime, line30Cents: 9_500 * E }))).toMatchObject({ line58July: false, line58December: false, consistent: false })
      expect(held(ca12InstalmentsDeducted({ millesime, julyYear: 2025, line30Cents: 0 })).consistent).toBe(false)
    })
  }
})
