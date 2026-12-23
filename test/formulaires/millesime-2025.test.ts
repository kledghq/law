import { describe, expect, it } from 'vitest'
import { ca3Totals, type FormHeld, type ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  annex3310A,
  ca12Totals,
  ca3CadreA,
  cfeDeclaration1447,
  cvaeLiquidation1329Def,
  cvaeReference1330,
  isBalance2572,
  isInstalment2571,
  payrollTax2502,
} from '../../src/api/formulaires/tva-is.js'
import {
  form2033EValueAdded,
  form2050Assets,
  form2051Liabilities,
  form2052IncomeStatement,
  form2053Result,
  form2056Provisions,
  form2059EValueAdded,
  form2065BisDistributions,
  form2065ExceptionalContribution,
  form2033ABalanceSheet,
} from '../../src/api/formulaires/liasse.js'

// The millésime before the one of the current year, for the returns of the
// previous year: each form answers for 2025 (1329-DEF: the CVAE of 2024) and
// for 2026, with the boxes and rates of its own form.

const TWO_POW_31 = 2 ** 31
const E = 100 // one euro in cents

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe('3310-CA3-SD 2025', () => {
  it('computes cadres A and B as the 2026 form, from its own sources', () => {
    const input = { grossVatCents: [3_000_000_050, 1_049], deductibleVatCents: [100_050], assimilatedTaxesCents: 2 * TWO_POW_31 }
    const r2025 = held(ca3Totals({ millesime: 2025, ...input }))
    const r2026 = held(ca3Totals({ millesime: 2026, ...input }))
    expect(r2025.sources[0].url).toContain('3310-ca3-sd/2025/3310-ca3-sd_4931.pdf')
    expect(r2025.line16).toBe(30_000_011)
    const { sources: _s1, millesime: _m1, ...lines2025 } = r2025
    const { sources: _s2, millesime: _m2, ...lines2026 } = r2026
    expect(lines2025).toEqual(lines2026)
    expect(held(ca3CadreA({ millesime: 2025, taxedCents: [2 * TWO_POW_31 + 50] })).taxed).toEqual([42_949_673])
  })
})

describe('3310-A-SD 2025', () => {
  it('prints the rate of line 51 (8 %) in 2025 only', () => {
    const r = held(annex3310A({ millesime: 2025, capitalReductionBaseCents: 3_000_000_050 * E, printedAdvertisingBaseCents: 3_000_000_050 * E }))
    expect(r).toMatchObject({ line51: 240_000_004, line47: 30_000_001 })
    // Lines 47 and 51 enter the total from their bases.
    expect(r.totalLines47To133).toBe(270_000_005)
    expect(r.sources[0].url).toContain('3310-a-sd_4932.pdf')
    const r2026 = held(annex3310A({ millesime: 2026, printedAdvertisingBaseCents: 3_000_000_050 * E }))
    expect(r2026.line51).toBeUndefined()
    expect(r2026.line47).toBe(30_000_001)
    expect(() => annex3310A({ millesime: 2026, capitalReductionBaseCents: 100 })).toThrow(RangeError)
  })
})

describe('3517-S-SD 2025', () => {
  it('chains the cadres as the 2026 form', () => {
    const input = { taxDueCents: [2_000_040, 3_000_000_050], invoiceDeductionsCents: 1_000_000 * E, instalmentsPaidCents: 100_000 * E }
    const r2025 = held(ca12Totals({ millesime: 2025, ...input }))
    const r2026 = held(ca12Totals({ millesime: 2026, ...input }))
    expect(r2025.sources[0].url).toContain('3517-s-sd_4911.pdf')
    expect(r2025.line16).toBe(30_020_001)
    expect(r2025.line28).toBe(r2026.line28)
    expect(r2025.line33).toBe(r2026.line33)
  })
})

describe('2572-SD 2025', () => {
  it('has no cadre V (CES) or VI (CTM): the 2026 boxes are absent and their inputs refused', () => {
    const input = { normalRateBaseCents: 40_000_000 * E, socialContributionBaseCents: 9_237_000 * E, isPaidCents: 2 * TWO_POW_31 }
    const r2025 = held(isBalance2572({ millesime: 2025, ...input }))
    const r2026 = held(isBalance2572({ millesime: 2026, ...input }))
    expect(r2025).toMatchObject({ lineIA01: 10_000_000, lineIIIA01: 304_821, box01: r2026.box01, box03: r2026.box03 })
    expect(r2025.boxA0).toBeUndefined()
    expect(r2025.lineVA04).toBeUndefined()
    expect(r2026.boxA0).toBe(0)
    expect(() => isBalance2572({ millesime: 2025, exceptionalBaseCents: 1_000 })).toThrow(RangeError)
    expect(() => isBalance2572({ millesime: 2025, shippingBaseCents: 1_000 })).toThrow(RangeError)
  })
})

describe('2571-SD 2025', () => {
  it('computes the instalment at the rates of its notice', () => {
    const r = held(isInstalment2571({ millesime: 2025, normalRateProfitCents: 40_000_000_000 * E, rentalIncomeCents: 3_000 * E }))
    expect(r).toMatchObject({ lineA01: 2_500_000_000, lineB01: 75, rentalContributionPayable: 0 })
    expect(r.sources[0].url).toContain('2571-sd_5223.pdf')
  })
})

describe('1330-CVAE-SD 2025', () => {
  it('relieves the CVAE in full up to 500 000 € in 2025 only', () => {
    expect(held(cvaeReference1330({ millesime: 2025, turnoverCents: 500_000 * E }))).toMatchObject({ boxA3: 500_000, declarationRequired: true, automaticFullRelief: true })
    expect(held(cvaeReference1330({ millesime: 2025, turnoverCents: 500_001 * E })).automaticFullRelief).toBe(false)
    expect(held(cvaeReference1330({ millesime: 2025, turnoverCents: 7_630_000_000_60 }))).toMatchObject({ boxA3: 7_630_000_001, automaticFullRelief: false })
    expect(held(cvaeReference1330({ millesime: 2026, turnoverCents: 500_000 * E })).automaticFullRelief).toBeUndefined()
  })
})

describe('1329-DEF 2024', () => {
  it('liquidates the CVAE of 2024: 0,28 %, additional tax 9,23 %, no complementary contribution', () => {
    const input = { turnoverCents: 20_000_000_000 * E, addedValueCents: 16_000_000_000 * E, cvaeInstalmentsCents: 30_000_000 * E, additionalTaxInstalmentsCents: 4_000_000 * E }
    const r2024 = held(cvaeLiquidation1329Def({ millesime: 2024, ...input }))
    expect(r2024).toMatchObject({ boxB: 0.28, boxE: 44_800_000, boxI1: 44_800_000, boxJ1: 4_135_040, boxL1: 0, boxL4: 0 })
    expect(r2024.sources[0].url).toContain('1329-def_5085.pdf')
    expect(held(cvaeLiquidation1329Def({ millesime: 2025, ...input }))).toMatchObject({ boxB: 0.19, boxE: 30_400_000, boxJ1: 4_207_360 })
  })

  it('relieves 188 € in 2024 (125 € in 2025)', () => {
    // E = 251 €: F = 63 €, not due.
    const r = held(cvaeLiquidation1329Def({ millesime: 2024, turnoverCents: 1_500_000 * E, addedValueCents: 627_500 * E }))
    expect(r).toMatchObject({ boxE: 251, boxF: 63, boxI1: 0 })
  })
})

describe('1447-C-SD and 1447-M-SD 2025', () => {
  it('apply the same thresholds as 2026', () => {
    for (const form of ['C', 'M'] as const) {
      const r = held(cfeDeclaration1447({ millesime: 2025, form, receiptsCents: 30_000_000 * E, months: 9, openWeeks: 12 }))
      expect(r).toMatchObject({ receiptsOverTwelveMonths: 40_000_000, exemptFromMinimumContribution: false, bareRentalTaxable: true, seasonal: true })
    }
    expect(held(cfeDeclaration1447({ millesime: 2025, form: 'C', receiptsCents: 0 })).sources[0].url).toContain('1447-c-sd_5226.pdf')
    expect(held(cfeDeclaration1447({ millesime: 2025, form: 'M', receiptsCents: 0 })).sources[0].url).toContain('1447-m-sd_5066.pdf')
  })
})

describe('2502-SD 2025', () => {
  it('allows 24 041 € (24 256 € in 2026)', () => {
    const input = { baseACents: 570_730 * E, article1679AEmployer: true }
    expect(held(payrollTax2502({ millesime: 2025, ...input }))).toMatchObject({ lineI: 24_256, lineL: 24_041, lineM: 215, nextYearPeriodicity: 'annual' })
    expect(held(payrollTax2502({ millesime: 2026, ...input }))).toMatchObject({ lineI: 24_256, lineL: 24_256, lineM: 0 })
    const big = held(payrollTax2502({ millesime: 2025, baseACents: 570_000_000 * E, article1679AEmployer: true }))
    expect(big).toMatchObject({ lineI: 24_225_000, lineL: 24_041, lineM: 24_200_959, nextYearPeriodicity: 'monthly' })
  })
})

describe('liasse 2025', () => {
  it('2033-A and 2033-E: box 105 and 116 in 2025 only', () => {
    expect(held(form2033ABalanceSheet({ millesime: 2025, boxes: { '010': 2 * TWO_POW_31 } })).sources[0].url).toContain('2033-sd_5015.pdf')
    const r = held(form2033EValueAdded({ millesime: 2025, boxes: { '108': 150_000 * E, '105': 2_600 * E, '116': 1_400_50 } }))
    expect(r).toMatchObject({ lines: { '106': 152_600, '144': 1_401 }, cvaeReturnDue: true })
    expect(() => form2033EValueAdded({ millesime: 2026, boxes: { '105': 100 } })).toThrow(RangeError)
    expect(held(form2033EValueAdded({ millesime: 2026, boxes: { '108': 150_000 * E } })).cvaeReturnDue).toBe(false)
  })

  it('2050: AX and AY in 2025 only', () => {
    const r = held(form2050Assets({ millesime: 2025, boxes: { AV: 25_000_000 * E, AX: 1_000_000_50, AY: 100 * E } }))
    expect(r.lines.BJ).toBe(26_000_001)
    expect(r.lines.BK).toBe(100)
    expect(() => form2050Assets({ millesime: 2026, boxes: { AX: 100 } })).toThrow(RangeError)
  })

  it('2051: no D1 in 2025', () => {
    expect(() => form2051Liabilities({ millesime: 2025, boxes: { D1: 100 }, netAssetsCents: 0 })).toThrow(RangeError)
    const r = held(form2051Liabilities({ millesime: 2025, boxes: { DA: 2 * TWO_POW_31, DS: 100 * E }, netAssetsCents: 2 * TWO_POW_31 + 100 * E }))
    expect(r).toMatchObject({ lines: { DL: 42_949_673, EC: 100 }, balanced: true })
    expect(held(form2051Liabilities({ millesime: 2026, boxes: { D1: 100 * E }, netAssetsCents: 100 * E })).lines.EC).toBe(100)
    // The poste « RÉSULTAT DE L'EXERCICE » is box DI on 2051-SD and line 136 on 2033-A-SD, both millésimes.
    for (const millesime of [2025, 2026]) {
      expect(held(form2051Liabilities({ millesime, boxes: {}, netAssetsCents: 0 })).resultBox).toBe('DI')
      expect(held(form2033ABalanceSheet({ millesime, boxes: {} })).resultLine).toBe('136')
    }
  })

  it('2052: no F1, G1, G2, G3 in 2025', () => {
    for (const code of ['F1', 'G1', 'G2', 'G3'] as const) {
      expect(() => form2052IncomeStatement({ millesime: 2025, boxes: { [code]: 100 } })).toThrow(RangeError)
    }
    const r = held(form2052IncomeStatement({ millesime: 2025, boxes: { FA: 30_000_000_050, FM: 100 * E } }))
    expect(r.lines).toMatchObject({ FC: 300_000_001, FR: 300_000_101 })
    expect(held(form2052IncomeStatement({ millesime: 2026, boxes: { FA: 30_000_000_050, F1: 100 * E } })).lines.FR).toBe(300_000_101)
  })

  it('2053: HD and HH computed from their lines in 2025, given in 2026', () => {
    const r = held(form2053Result({ millesime: 2025, boxes: { HA: 30_000_000_040, HB: 1_049, HC: 1_049, HE: 100 * E } }))
    expect(r.lines).toMatchObject({ HD: 300_000_020, HH: 100, HI: 299_999_920 })
    expect(() => form2053Result({ millesime: 2025, boxes: { HD: 100 } })).toThrow(RangeError)
    expect(() => form2053Result({ millesime: 2026, boxes: { HA: 100 } })).toThrow(RangeError)
    const r2026 = held(form2053Result({ millesime: 2026, boxes: { HD: 30_000_000_040, HH: 100 * E } }))
    expect(r2026.lines.HI).toBe(299_999_900)
    expect(r2026.lines.HD).toBeUndefined()
  })

  it('2056: the line 4J to 4M in 2025 only', () => {
    const r = held(form2056Provisions({ millesime: 2025, boxes: { '4J': 2 * TWO_POW_31, '4K': 1_000 * E } }))
    expect(r.lines['4M']).toBe(42_950_673)
    expect(r.lines.TX).toBe(42_950_673)
    expect(() => form2056Provisions({ millesime: 2026, boxes: { '4J': 100 } })).toThrow(RangeError)
    expect(held(form2056Provisions({ millesime: 2026, boxes: {} })).lines['4M']).toBeUndefined()
  })

  it('2059-E: OT and OI in 2025 only', () => {
    const r = held(form2059EValueAdded({ millesime: 2025, boxes: { OA: 30_000_000 * E, OT: 1_000_000_50, OI: 2_000 * E } }))
    expect(r.lines).toMatchObject({ OX: 31_000_001, OM: 2_000 })
    expect(() => form2059EValueAdded({ millesime: 2026, boxes: { OT: 100 } })).toThrow(RangeError)
  })

  it('2065: no CES cadre in 2025; the annexe as in 2026', () => {
    expect(form2065ExceptionalContribution({ millesime: 2025, turnoverCents: 0, previousTurnoverCents: 0, corporateTaxCents: 0, previousCorporateTaxCents: 0 })).toEqual({ available: false, millesime: 2025 })
    const r = held(form2065BisDistributions({ millesime: 2025, boxes: { a: 2 * TWO_POW_31, b: 50 } }))
    expect(r.total).toBe(42_949_674)
    expect(r.sources[0].url).toContain('2065-sd_4994.pdf')
  })
})
