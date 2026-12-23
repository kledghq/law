import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  annex3310A,
  printedAdvertisingTaxLine,
  ca12Totals,
  ca3CadreA,
  ca3ReverseChargeFine,
  cfeDeclaration1447,
  cvaeInstalment1329Ac,
  cvaeLiquidation1329Def,
  cvaeReference1330,
  form2039,
  isBalance2572,
  isInstalment2571,
  payrollTax2502,
  VAT_INSTALMENT_3514_MILLESIME,
  VAT_REFUND_3519_MILLESIME,
  vatInstalment3514,
  vatRefund3519,
} from '../../src/api/formulaires/tva-is.js'

const TWO_POW_31 = 2 ** 31
const E = 100 // one euro in cents

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe('ca3CadreA and annex3310A', () => {
  it('hold the 2025 and 2026 forms only', () => {
    expect(ca3CadreA({ millesime: 2024 })).toEqual({ available: false, millesime: 2024 })
    expect(annex3310A({ millesime: 2027 })).toEqual({ available: false, millesime: 2027 })
    expect(held(annex3310A({ millesime: 2026 })).sources[0].url).toContain('3310-a-sd_5392.pdf')
  })

  it('rounds each base of cadre A and flags a negative adjustment', () => {
    const r = held(ca3CadreA({ millesime: 2026, taxedCents: [1_000_049, 250_050, 2 * TWO_POW_31 + 50], lineB5Cents: 12_050, untaxedCents: [99_949] }))
    expect(r).toMatchObject({ taxed: [10_000, 2_501, 42_949_673], lineB5: 121, untaxed: [999], lineF8: 0, negativeAdjustment: false })
    expect(held(ca3CadreA({ millesime: 2026, lineF8Cents: -1_000 })).negativeAdjustment).toBe(true)
  })

  it('gives the 5 % fine on undeclared reverse-charged VAT', () => {
    expect(held(ca3ReverseChargeFine({ millesime: 2026, undeclaredDeductibleCents: 40_000_000 * E })).fineCents).toBe(2_000_000 * E)
    expect(held(ca3ReverseChargeFine({ millesime: 2026, undeclaredDeductibleCents: 20_000 * E, selfSupply: true, untaxedCostsCents: 25_000 * E, baseCents: 100_000 * E })).fineCents).toBe(250 * E)
  })

  it('totals the annex and computes lines 47 and 90A', () => {
    const r = held(annex3310A({ millesime: 2026, taxesCents: [12_050, 3_049, 25_000_000 * E], printedAdvertisingBaseCents: 3_000_000_050 * E, plantProtectionBaseACents: 100_000 * E, plantProtectionBaseBCents: 50_500 * E }))
    // The total holds lines 47 and 90A computed from their bases (since 0.40) and the other lines of taxesCents.
    expect(r).toMatchObject({ totalLines47To133: 55_001_103, line47: 30_000_001, line90A: 951 })
    // Without a base, the total is that of taxesCents, as before.
    expect(held(annex3310A({ millesime: 2026, taxesCents: [12_050, 3_049, 25_000_000 * E] })).totalLines47To133).toBe(25_000_151)
  })

  it('gives the line and code of the tax on printed advertising on the 3310-A and the CA12', () => {
    expect(held(printedAdvertisingTaxLine({ form: '3310-A', millesime: 2026 }))).toMatchObject({ line: '47', code: 4213 })
    expect(held(printedAdvertisingTaxLine({ form: '3517-S', millesime: 2025 }))).toMatchObject({ line: '47', code: 4213 })
    expect(held(printedAdvertisingTaxLine({ form: '3517-S', millesime: 2026 })).sources[0]!.url).toContain('3517')
    expect(printedAdvertisingTaxLine({ form: '3517-S', millesime: 2027 }).available).toBe(false)
  })
})

describe('ca12Totals', () => {
  it('chains the cadres of a return with tax to pay', () => {
    const r = held(
      ca12Totals({
        millesime: 2026,
        taxDueCents: [2_000_040, 100_050, 3_000_000_050],
        line11Cents: 100_050,
        provisionalRefundsCents: 500 * E,
        vatToRepayCents: 9_950,
        amountsToAddCents: 49,
        invoiceDeductionsCents: 600_049,
        flatDeductionsCents: 1_050,
        fixedAssetsVatCents: 30_000,
        instalmentsPaidCents: 950_050,
        exciseCreditCents: 450 * E,
        exciseDueCents: 80 * E,
        assimilatedTaxesCents: 12_050,
      }),
    )
    expect(r).toMatchObject({ line16: 30_021_002, line19: 30_021_602, line22: 6_011, line26: 6_311, line28: 30_015_291, line29: 0, line30: 9_501, line33: 30_005_790, line34: 0 })
    expect(r).toMatchObject({ lineX4: 450, lineZ4: 80, lineX5: 450, lineY5: 0, line54: 30_005_340, line55: 121, lineZ5: 80, line56: 30_005_541 })
    // 30 021 002 − (1 001 + 0 + 6 011) = 30 013 990; 55 % and 40 %.
    expect(r).toMatchObject({ line57: 30_013_990, julyInstalment: 16_507_695, decemberInstalment: 12_005_596 })
  })

  it('splits a credit between refund, next instalments and carry-over', () => {
    const r = held(ca12Totals({ millesime: 2026, taxDueCents: [4_000 * E], invoiceDeductionsCents: 6_000 * E, instalmentsPaidCents: 1_500 * E, refundRequestedCents: 2_000 * E, creditOnNextInstalmentsCents: 1_000 * E }))
    expect(r).toMatchObject({ line29: 2_000, line34: 1_500, line35: 3_500, boxA: 2_000, boxB: 1_500, boxC: 3_500, boxD: 2_000, boxE: 1_500 })
    expect(r).toMatchObject({ line49: 3_500, line50: 2_000, line52: 1_000, line51: 500, line56: 0, line57: 0 })
  })

  it('refunds a credit under 150 € only on a transfer, a death or an entry into a group', () => {
    const base = { millesime: 2026, taxDueCents: [1_000 * E], invoiceDeductionsCents: 1_149 * E, refundRequestedCents: 149 * E }
    expect(held(ca12Totals(base))).toMatchObject({ line29: 149, boxA: 0, boxD: 0, nonRefundableCredit: 149, line50: 0, line51: 149 })
    expect(held(ca12Totals({ ...base, transferDeathOrGroupEntry: true }))).toMatchObject({ boxA: 149, boxD: 149, line50: 149, line51: 0 })
  })

  it('rejects amounts that are not whole cents', () => {
    expect(() => ca12Totals({ millesime: 2026, taxDueCents: [10.5] })).toThrow(RangeError)
  })
})

describe('vatInstalment3514 and vatRefund3519', () => {
  it('exports the millésimes held', () => {
    expect(VAT_INSTALMENT_3514_MILLESIME).toBe(2015)
    expect(VAT_REFUND_3519_MILLESIME).toBe(2017)
    expect(vatInstalment3514({ millesime: VAT_INSTALMENT_3514_MILLESIME, previousYearVatCents: 0, instalmentCents: 0 }).available).toBe(true)
  })
  it('holds the 2015 notice and the 2017 request', () => {
    expect(vatInstalment3514({ millesime: 2026, previousYearVatCents: 0, instalmentCents: 0 }).available).toBe(false)
    expect(vatRefund3519({ millesime: 2026, filing: 'interim', refundRequestedCents: 0, creditCents: 0 }).available).toBe(false)
  })

  it('exempts under 1 000 € and carries a credit above the instalment', () => {
    expect(held(vatInstalment3514({ millesime: 2015, previousYearVatCents: 999 * E, instalmentCents: 549 * E }))).toMatchObject({ exempt: true, line03: 0 })
    expect(held(vatInstalment3514({ millesime: 2015, previousYearVatCents: 1_000 * E, instalmentCents: 550 * E, creditToDeductCents: 800 * E }))).toMatchObject({ exempt: false, line03: 0, creditCarriedForward: 250 })
    expect(held(vatInstalment3514({ millesime: 2015, previousYearVatCents: 54_570_900 * E, instalmentCents: 30_013_995 * E, creditToDeductCents: 1_399_540 }))).toMatchObject({ line03: 30_000_000, latePenalty: 1_500_000 })
  })

  it('admits a refund on investments above 760 € only', () => {
    const base = { millesime: 2015, previousYearVatCents: 20_000 * E, instalmentCents: 11_000 * E, collectedVatCents: 9_000 * E }
    expect(held(vatInstalment3514({ ...base, deductibleVatCents: 10_500 * E, refundRequestedCents: 1_500 * E }))).toMatchObject({ line07: 1_500, refundAdmissible: true, line03: 0 })
    expect(held(vatInstalment3514({ ...base, deductibleVatCents: 9_760 * E, refundRequestedCents: 760 * E }))).toMatchObject({ refundAdmissible: false, line03: 11_000 })
  })

  it('applies the thresholds of the 3519', () => {
    const q = (filing: 'interim' | 'yearEnd' | 'simplified', refundRequestedCents: number, creditCents: number) => held(vatRefund3519({ millesime: 2017, filing, refundRequestedCents, creditCents }))
    expect(q('interim', 759 * E, 2_000 * E)).toMatchObject({ threshold: 760, admissible: false })
    expect(q('interim', 75_950, 2_000 * E)).toMatchObject({ boxR: 760, admissible: true, notarisedMandateRequired: false })
    expect(q('yearEnd', 150 * E, 150 * E)).toMatchObject({ threshold: 150, admissible: true })
    expect(q('simplified', 500 * E, 900 * E).admissible).toBe(false)
    expect(q('interim', 3_000 * E, 2_000 * E).admissible).toBe(false)
    expect(q('interim', 25_000_000 * E, 30_000_000 * E)).toMatchObject({ admissible: true, notarisedMandateRequired: true })
  })
})

describe('isBalance2572 and isInstalment2571', () => {
  it('computes the balance of a small company', () => {
    const r = held(isBalance2572({ millesime: 2026, normalRateBaseCents: 15_750_040, reducedRateBaseCents: 42_500 * E, carriedCreditsCents: [2_000 * E], isPaidCents: 30_000 * E }))
    expect(r).toMatchObject({ lineIA01: 39_375, lineIA02: 6_375, lineIA05: 45_750, lineIIB23: 43_750, lineIIC25: 43_750, box01: 13_750, box06: 0, box11: 13_750, box12: 0 })
    expect(r.sources[0].url).toContain('2572-sd_5285.pdf')
  })

  it('sets credits off within the tax and turns instalments into a surplus', () => {
    const r = held(
      isBalance2572({
        millesime: 2026,
        normalRateBaseCents: 100_000 * E,
        nonCarriedCreditsCents: [5_000 * E],
        carriedCreditsCents: [15_000 * E, 100_050],
        refundableCreditsCents: [9_000 * E],
        isPaidCents: 12_000 * E,
        rentalIncomeCents: 40_000 * E,
        surplusOnFirstInstalmentCents: 4_000 * E,
        surplusOnOtherTaxCents: 1_000 * E,
      }),
    )
    expect(r).toMatchObject({ lineIIA06: 20_000, lineIIB22: 16_001, lineIIB23: 3_999, lineIIC25: 0, box06: 12_000, lineIVA02: 1_000, box04: 1_000 })
    expect(r).toMatchObject({ box05: 1_000, box10: 12_000, box11: 0, box12: 11_000, box13: 4_000, box14: 6_000 })
  })

  it('computes the contributions of a large company, above 2^31 cents', () => {
    const r = held(
      isBalance2572({
        millesime: 2026,
        normalRateBaseCents: 400_000_000 * E,
        isPaidCents: 98_000_000 * E,
        socialContributionBaseCents: 99_237_000 * E,
        socialContributionForeignCreditsCents: 4_821 * E,
        socialContributionPaidCents: 3_300_000 * E,
        exceptionalBaseCents: 100_000_000 * E,
        exceptionalRatePercent: 20.6,
        exceptionalPaidCents: 20_188_000 * E,
        shippingBaseCents: 10_000_000 * E,
        shippingPaidCents: 1_176_000 * E,
      }),
    )
    expect(r).toMatchObject({ lineIA05: 100_000_000, box01: 2_000_000, lineIIIA01: 3_274_821, lineIIIA03: 3_270_000, box08: 30_000 })
    expect(r).toMatchObject({ lineVA04: 20_600_000, boxA0: 412_000, lineVIA04: 1_200_000, boxA2: 24_000, box05: 2_436_000, box10: 30_000, box11: 2_406_000 })
    expect(() => isBalance2572({ millesime: 2026, exceptionalRatePercent: 120 })).toThrow(RangeError)
  })

  it('computes an instalment line by line', () => {
    const r = held(isInstalment2571({ millesime: 2026, normalRateProfitCents: 157_506 * E, reducedRateProfitCents: 42_500 * E, creditsCents: [500 * E], rentalIncomeCents: 4_000 * E }))
    expect(r).toMatchObject({ lineA01: 9_844, lineA02: 1_594, lineA04: 11_438, lineA17: 500, lineA18: 10_938, lineB01: 100, rentalContributionPayable: 0, lineC03: 10_938 })
    const big = held(
      isInstalment2571({ millesime: 2026, normalRateProfitCents: 400_000_000 * E, socialContributionReferenceTaxCents: 99_237_000 * E, socialContributionAdjustmentCents: 100 * E, exceptionalContributionCents: 20_600_000 * E, shippingBaseCents: 10_000_000 * E }),
    )
    expect(big).toMatchObject({ lineA01: 25_000_000, lineB03: 818_705, lineB05: 818_805, lineB08: 20_188_000, lineB10: 1_200_000, lineB11: 1_176_000, lineC01: 47_182_805 })
  })

  it('takes an overpaid first instalment off the second', () => {
    const r = held(isInstalment2571({ millesime: 2026, normalRateProfitCents: 100_000 * E, patentIncomeCents: 40_000 * E, firstInstalmentAdjustmentCents: -3_000 * E, creditsCents: [4_000 * E, 1_000 * E], rentalIncomeCents: 4_040 * E, siicGainCents: 25_050 }))
    expect(r).toMatchObject({ lineA03: 1_000, lineA06: 4_250, lineA18: 0, rentalContributionPayable: 101, lineC01: 101, lineC03: 352 })
  })
})

describe('CVAE forms', () => {
  it('brings the reference turnover to a full year', () => {
    expect(held(cvaeReference1330({ millesime: 2026, turnoverCents: 15_250_040 }))).toMatchObject({ boxA3: 152_500, declarationRequired: false })
    expect(held(cvaeReference1330({ millesime: 2026, turnoverCents: 114_376 * E, months: 9 }))).toMatchObject({ boxA3: 152_501, declarationRequired: true })
    expect(() => cvaeReference1330({ millesime: 2026, turnoverCents: 0, months: 1.5 })).toThrow(RangeError)
  })

  it('computes the 2026 instalment', () => {
    const big = held(cvaeInstalment1329Ac({ millesime: 2026, turnoverCents: 20_000_000_000 * E, addedValueCents: 16_000_000_000 * E }))
    expect(big).toMatchObject({ boxB: 0.28, boxD: 17_000_000_000, boxE: 44_800_000, boxF: 22_400_000, boxM: 2_067_520, boxP: 24_467_520, exempt: false, line19: 24_467_520 })
    const small = held(cvaeInstalment1329Ac({ millesime: 2026, turnoverCents: 1_900_000 * E, addedValueCents: 1_700_000 * E }))
    expect(small).toMatchObject({ boxB: 0.05, boxE: 760, boxF: 286, boxM: 26, boxP: 312, exempt: true, line19: 0 })
    const group = held(
      cvaeInstalment1329Ac({ millesime: 2026, turnoverCents: 1_000_000 * E, actualTurnoverCents: 750_000 * E, groupTurnoverCents: 8_000_000 * E, addedValueCents: 500_000 * E, exemptionsCents: 31 * E, increaseCents: 1_000 * E, exemptFromAdditionalTax: true }),
    )
    expect(group).toMatchObject({ boxB: 0.21, boxD: 600_000, boxE: 1_050, boxF: 431, boxI: 400, boxL: 1_400, boxM: 0, line19: 1_400 })
    expect(group.boxO).toBe(0)
    expect(cvaeInstalment1329Ac({ millesime: 2024, turnoverCents: 0, addedValueCents: 0 }).available).toBe(false)
  })

  it('computes the 2025 instalments, with the complementary contribution in September', () => {
    const base = { millesime: 2025, turnoverCents: 20_000_000_000 * E, addedValueCents: 16_000_000_000 * E }
    const september = held(cvaeInstalment1329Ac({ ...base, period: 'september' }))
    expect(september).toMatchObject({ boxB: 0.19, boxD: 17_000_000_000, boxE: 30_400_000, boxF: 15_200_000, boxL: 15_200_000, boxM: 2_103_680, boxO: 14_409_600, boxP: 31_713_280, line19: 31_713_280 })
    expect(september.sources.map((s) => s.url).join(' ')).toContain('1329-ac-sd_5113.pdf')
    // June: no complementary contribution (also the default period).
    expect(held(cvaeInstalment1329Ac({ ...base, period: 'june' }))).toMatchObject({ boxO: 0, boxP: 17_303_680 })
    expect(held(cvaeInstalment1329Ac(base)).boxO).toBe(0)
    // 125 € relief: F = (608 - 125) x 50 % = 241,50, rounded to 242; O = 229; P = 504 <= 750 €, no payment.
    const small = held(cvaeInstalment1329Ac({ millesime: 2025, period: 'september', turnoverCents: 1_900_000 * E, addedValueCents: 1_700_000 * E }))
    expect(small).toMatchObject({ boxB: 0.04, boxE: 608, boxF: 242, boxM: 33, boxO: 229, boxP: 504, exempt: true, line19: 0 })
    // 750 € dispense at the edge.
    const edge = { millesime: 2025, turnoverCents: 5_000_000 * E, exemptFromAdditionalTax: true }
    expect(held(cvaeInstalment1329Ac({ ...edge, addedValueCents: 1_500_000 * E }))).toMatchObject({ boxP: 750, exempt: true, line19: 0 })
    expect(held(cvaeInstalment1329Ac({ ...edge, addedValueCents: 1_502_000 * E }))).toMatchObject({ boxP: 751, exempt: false, line19: 751 })
  })

  it('liquidates the 2025 CVAE', () => {
    const big = held(
      cvaeLiquidation1329Def({ millesime: 2025, turnoverCents: 20_000_000_000 * E, addedValueCents: 16_000_000_000 * E, cvaeInstalmentsCents: 30_000_000 * E, additionalTaxInstalmentsCents: 4_000_000 * E, complementaryContributionInstalmentCents: 15_000_000 * E }),
    )
    expect(big).toMatchObject({ boxB: 0.19, boxE: 30_400_000, boxI1: 30_400_000, boxI3: 400_000, boxJ1: 4_207_360, boxJ3: 207_360, boxL1: 14_409_600, boxL4: 590_400 })
    expect(big).toMatchObject({ boxM: 49_000_000, boxN: 607_360, boxO: 590_400, line27: 16_960, line28: 0 })
    // 63 € is not due, 64 € is.
    expect(held(cvaeLiquidation1329Def({ millesime: 2025, turnoverCents: 1_500_000 * E, addedValueCents: 626_000 * E, cvaeInstalmentsCents: 40 * E }))).toMatchObject({ boxF: 63, boxI1: 0, line27: 0, line28: 40 })
    expect(held(cvaeLiquidation1329Def({ millesime: 2025, turnoverCents: 1_500_000 * E, addedValueCents: 630_000 * E }))).toMatchObject({ boxI1: 64, boxJ1: 9, boxL1: 30, line27: 103 })
    expect(cvaeLiquidation1329Def({ millesime: 2026, turnoverCents: 0, addedValueCents: 0 }).available).toBe(false)
  })
})

describe('form2039', () => {
  it('holds the 2027 millésime only', () => {
    expect(form2039({ millesime: 2026, closingDate: '2026-12-31', normal: {}, deficitCents: 0 })).toEqual({ available: false, millesime: 2026 })
    const r = held(form2039({ millesime: 2027, closingDate: '2026-12-31', normal: { profitCents: 600_000 * E, distributionsCents: 100_000 * E }, reduced: { profitCents: 42_500 * E }, deficitCents: 300_000 * E }))
    expect(r.sources[0].url).toContain('2039-sd_5623.pdf')
    expect(r.normal).toMatchObject({ line11: 100_000, line12: 500_000, line13: 300_000, line14: 75_000 })
    expect(r).toMatchObject({ line15: 300_000, line17: 300_000, line18: 0, line19: 75_000 })
  })

  it('sets the deficit against the 25 % profit first, then the 15 % profit', () => {
    const r = held(form2039({ millesime: 2027, closingDate: '2026-12-31', normal: { profitCents: 900_000 * E }, reduced: { profitCents: 42_500 * E }, deficitCents: 2_500_000 * E }))
    expect(r.normal).toMatchObject({ line13: 900_000, line14: 225_000 })
    expect(r.reduced).toMatchObject({ line12: 42_500, line13: 42_500, line14: 6_375 })
    expect(r).toMatchObject({ line15: 942_500, line18: 1_557_500, line19: 231_375 })
  })

  it('excludes the profit taxed with credits (lines 6 to 11)', () => {
    const r = held(
      form2039({
        millesime: 2027,
        closingDate: '2026-12-31',
        normal: { profitCents: 400_000 * E, distributionsCents: 100_000 * E, investmentIncomeCreditsCents: 2_500 * E, otherCreditsCents: 2_500 * E, resCreditCents: 1_000 * E },
        deficitCents: 500_000 * E,
        resCreditYearNCents: 4_000 * E,
      }),
    )
    expect(r.normal).toMatchObject({ line6: 20_000, line7: 15_000, line9: 4_000, line10: 2_850, line11: 117_850, line12: 282_150, line14: 70_538 })
    expect(r).toMatchObject({ line15: 282_150, line18: 217_850, line19: 70_538, line20: 4_000 })
  })

  it('caps at 1 000 000 €, above 2^31 cents, and follows the option and its exclusion', () => {
    const big = { millesime: 2027, closingDate: '2026-12-31', normal: { profitCents: 30_000_000 * E }, deficitCents: 50_000_000 * E }
    expect(50_000_000 * E).toBeGreaterThan(TWO_POW_31)
    expect(held(form2039(big))).toMatchObject({ line15: 1_000_000, line18: 49_000_000, line19: 250_000 })
    expect(held(form2039({ ...big, optionCents: 400_000 * E }))).toMatchObject({ line15: 400_000, line18: 49_600_000, line19: 100_000 })
    expect(held(form2039({ ...big, optionExcluded: true }))).toMatchObject({ line15: 0, line18: 50_000_000, line19: 0 })
    // CGI art. 220 quinquies is held from 2013-06-07: a deficit closed before carries nothing back.
    expect(held(form2039({ ...big, closingDate: '2013-06-06' }))).toMatchObject({ line15: 0, line19: 0 })
    expect(held(form2039({ ...big, closingDate: '2023-01-01' })).line15).toBe(1_000_000)
  })
})

describe('cfeDeclaration1447', () => {
  it('applies the thresholds of both declarations', () => {
    for (const form of ['C', 'M'] as const) {
      expect(held(cfeDeclaration1447({ millesime: 2026, form, receiptsCents: 500_040 }))).toMatchObject({ receiptsOverTwelveMonths: 5_000, exemptFromMinimumContribution: true, bareRentalTaxable: false, seasonal: null, omissionsFine: 0 })
      expect(held(cfeDeclaration1447({ millesime: 2026, form, receiptsCents: 2_501 * E, months: 6 }))).toMatchObject({ receiptsOverTwelveMonths: 5_002, exemptFromMinimumContribution: false })
      expect(held(cfeDeclaration1447({ millesime: 2026, form, receiptsCents: 45_000_000 * E, months: 18, openWeeks: 41, omissions: 1 }))).toMatchObject({ receiptsOverTwelveMonths: 30_000_000, bareRentalTaxable: true, seasonal: true, omissionsFine: 60 })
      expect(held(cfeDeclaration1447({ millesime: 2026, form, receiptsCents: 99_999 * E, openWeeks: 42, omissions: 1_000 }))).toMatchObject({ bareRentalTaxable: false, seasonal: false, omissionsFine: 10_000 })
    }
    expect(held(cfeDeclaration1447({ millesime: 2026, form: 'M', receiptsCents: 0 })).sources[0].url).toContain('1447-m-sd_5427.pdf')
    expect(cfeDeclaration1447({ millesime: 2024, form: 'C', receiptsCents: 0 }).available).toBe(false)
  })
})

describe('payrollTax2502', () => {
  it('liquidates the tax of a large employer', () => {
    const r = held(payrollTax2502({ millesime: 2026, baseACents: 600_000_000 * E, baseA1Cents: 100_000_000 * E, baseA2Cents: 400_000_000 * E, baseBCents: 15_000 * E, baseCCents: 10_000 * E, taxablePercent: 82, instalmentsPaidCents: 50_000_000 * E }))
    expect(r).toMatchObject({ lineA: 600_000_000, lineA1: 100_000_000, lineA2: 400_000_000, lineB: 15_000, lineC: 10_000 })
    expect(r).toMatchObject({ lineD0: 25_500_000, lineD1: 4_250_000, lineD2: 37_400_000, lineE: 443, lineF: 255, lineG: 67_150_698, lineI: 55_063_572, lineM: 55_063_572, lineP: 5_063_572, lineQ: 0, nextYearPeriodicity: 'monthly' })
  })

  it('applies the franchise, the décote and the allowance', () => {
    expect(held(payrollTax2502({ millesime: 2026, baseACents: 2_823_529, instalmentsPaidCents: 300 * E }))).toMatchObject({ lineA: 28_235, lineI: 1_200, lineJ: 1_200, lineM: 0, lineQ: 300, nextYearPeriodicity: 'annual' })
    expect(held(payrollTax2502({ millesime: 2026, baseACents: 40_000 * E }))).toMatchObject({ lineJ: 0, lineK: 255, lineM: 1_445 })
    expect(held(payrollTax2502({ millesime: 2026, baseACents: 48_000 * E }))).toMatchObject({ lineI: 2_040, lineK: 0, lineM: 2_040 })
    expect(held(payrollTax2502({ millesime: 2026, baseACents: 705_882 * E, article1679AEmployer: true, instalmentsPaidCents: 4_000 * E, balanceAlreadyPaidCents: 1_000 * E, refundAlreadyRequestedCents: 200 * E }))).toMatchObject({
      lineI: 30_000,
      lineL: 24_256,
      lineM: 5_744,
      lineP: 944,
      nextYearPeriodicity: 'quarterly',
    })
    expect(held(payrollTax2502({ millesime: 2026, baseACents: 40_000 * E, article1679AEmployer: true }))).toMatchObject({ lineK: 255, lineL: 1_445, lineM: 0 })
    expect(payrollTax2502({ millesime: 2024 }).available).toBe(false)
  })
})
