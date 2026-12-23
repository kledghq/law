import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  form2065Boxes,
  form2065BisBoxes,
  form2033ABalanceSheet,
  form2033BAccountingResult,
  form2033BTaxResult,
  form2033CDepreciation,
  form2033CFixedAssets,
  form2033CGains,
  form2033DDeficits,
  form2033DDerogatoryDepreciation,
  form2033DNonDeductibleProvisions,
  form2033DProvisions,
  form2033EValueAdded,
  form2033FCapital,
  form2033GSubsidiaries,
  form2050Assets,
  form2051Liabilities,
  form2052IncomeStatement,
  form2053Result,
  form2054BisImputedDeficits,
  form2054BisRevaluation,
  form2054FixedAssets,
  form2055DeferredCharges,
  form2055Depreciation,
  form2055DerogatoryDepreciation,
  form2056Provisions,
  form2057Debts,
  form2057Receivables,
  form2058ATaxResult,
  form2058BDeficits,
  form2058BNonDeductibleProvisions,
  form2058CAllocation,
  form2058CDetail,
  form2059AGains,
  form2059BDeferredGains,
  form2059CCorporateTaxLosses,
  form2059CIncomeTaxLosses,
  form2059DPriceFluctuationReserve,
  form2059DSpecialReserve,
  form2059EValueAdded,
  form2059FCapital,
  form2059GSubsidiaries,
  form2065BisDistributions,
  form2065BisLongTermLosses,
  form2065ExceptionalContribution,
  form2065MaritimeContribution,
} from '../../src/api/formulaires/liasse.js'

const m = 2026
const EUR = 100
const MD = 1_000_000_000 * EUR
/** Millions of euros, in cents. */
const M = 1_000_000 * EUR
/** 2^31 cents: 21 474 836,48 €. */
const TWO_POW_31 = 2 ** 31

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe('millésimes and inputs', () => {
  it('holds the 2026 forms only, with their sources', () => {
    expect(form2033BTaxResult({ millesime: 2024, accountingResultCents: 0 })).toEqual({ available: false, millesime: 2024 })
    expect(form2058ATaxResult({ millesime: 2027, accountingResultCents: 0 })).toEqual({ available: false, millesime: 2027 })
    expect(held(form2033BTaxResult({ millesime: m, accountingResultCents: 0 })).sources.map((s) => s.url)).toEqual([
      'https://www.impots.gouv.fr/sites/default/files/formulaires/2033-sd/2026/2033-sd_5394.pdf',
      'https://www.impots.gouv.fr/sites/default/files/formulaires/2033-sd/2026/2033-sd_5395.pdf',
    ])
    expect(held(form2058ATaxResult({ millesime: m, accountingResultCents: 0 })).sources[1].url).toContain('2032-not-sd_5323.pdf')
    expect(held(form2065BisDistributions({ millesime: m, boxes: {} })).sources[0].url).toContain('2065-sd_5381.pdf')
  })

  it('refuses a box the table does not take and amounts that are not whole cents', () => {
    expect(() => form2033BTaxResult({ millesime: m, accountingResultCents: 0, boxes: { '344': 100 } as never })).toThrow(/takes no box 344/)
    expect(() => form2058ATaxResult({ millesime: m, accountingResultCents: 0, boxes: { XE: 100 } as never })).toThrow(/takes no box XE/)
    expect(() => form2058ATaxResult({ millesime: m, accountingResultCents: 0.5 })).toThrow(RangeError)
    expect(() => form2033GSubsidiaries({ millesime: m, holdingsHundredths: [-1] })).toThrow(RangeError)
  })
})

describe('2033-A-SD and 2033-B-SD', () => {
  it('totals the simplified balance sheet and says whether it balances', () => {
    const r = held(
      form2033ABalanceSheet({
        millesime: m,
        boxes: { '028': 5_000_040, '030': 2_000_060, '068': 2_100_000, '070': 100_000, '084': 1_000_000, '120': 1_000_000, '126': 100_000, '132': 400_000, '136': 1_499_900, '154': 200_000, '156': 2_000_000, '166': 500_000, '172': 300_000 },
      }),
    )
    expect(r.lines).toEqual({ '044': 50_000, '048': 20_001, '096': 31_000, '098': 1_000, '110': 81_000, '112': 21_001, '142': 29_999, '176': 28_000, '180': 59_999 })
    expect(r).toMatchObject({ netTotalI: 29_999, netTotalII: 30_000, netTotal: 59_999, balanced: true })
    expect(held(form2033ABalanceSheet({ millesime: m, boxes: { '010': TWO_POW_31 + 50, '120': TWO_POW_31 } })).balanced).toBe(false)
    expect(held(form2033ABalanceSheet({ millesime: m, boxes: { '010': TWO_POW_31 + 50, '120': TWO_POW_31 } })).lines['110']).toBe(21_474_837)
  })

  it('rounds each line of the income statement before the totals', () => {
    const r = held(
      form2033BAccountingResult({
        millesime: m,
        boxes: { '210': 10_000_040, '218': 5_000_050, '234': 6_000_000, '242': 2_000_049, '244': 100_000, '250': 3_000_000, '252': 1_200_000, '254': 500_000, '280': 10_000, '294': 60_000, '306': 300_000 },
      }),
    )
    expect(r.lines).toEqual({ '232': 150_001, '264': 128_000, '270': 22_001, '310': 18_501 })
  })

  it('goes from the accounting result to the tax result and imputes earlier deficits', () => {
    const r = held(form2033BTaxResult({ millesime: m, accountingResultCents: 1_850_100, boxes: { '324': 300_000, '330': 50_000, '350': 100_000 }, earlierDeficitsCents: 500_000 }))
    expect(r.lines).toEqual({ '312': 18_501, '314': 0, '352': 21_001, '354': 0, '356': 0, '360': 5_000, '370': 16_001, '372': 0 })
  })

  it('caps the imputation at 1 000 000 € plus half of the profit above', () => {
    const r = held(form2033BTaxResult({ millesime: m, accountingResultCents: 31_000_000 * EUR, earlierDeficitsCents: 40_000_000 * EUR }))
    expect(r.imputationCeilingCents).toBe(16_000_000 * EUR)
    expect(r.lines).toMatchObject({ '352': 31_000_000, '360': 16_000_000, '370': 15_000_000 })
    expect(held(form2033BTaxResult({ millesime: m, accountingResultCents: 1_000_000 * EUR, earlierDeficitsCents: 2_000_000 * EUR })).lines['370']).toBe(0)
    // 1 000 001 €: ceiling of 1 000 000,50 €, rounded like every amount of the table.
    const edge = held(form2033BTaxResult({ millesime: m, accountingResultCents: 1_000_001 * EUR, earlierDeficitsCents: 2_000_000 * EUR }))
    expect(edge.imputationCeilingCents).toBe(100_000_050)
    expect(edge.lines).toMatchObject({ '360': 1_000_001, '370': 0 })
  })

  it('caps the carry-back at the deficit, the previous profit and 1 000 000 €', () => {
    const r = held(form2033BTaxResult({ millesime: m, accountingResultCents: -50_000 * EUR, carryBackRequestedCents: 80_000 * EUR, previousYearProfitCents: 30_000 * EUR, earlierDeficitsCents: 10_000 * EUR }))
    expect(r.lines).toMatchObject({ '314': 50_000, '354': 50_000, '356': 30_000, '360': 0, '370': 0, '372': 20_000 })
    expect(r.carryBackCeiling).toBe(30_000)
    const big = held(form2033BTaxResult({ millesime: m, accountingResultCents: -3_000_000 * EUR, carryBackRequestedCents: 3_000_000 * EUR, previousYearProfitCents: 5_000_000 * EUR }))
    expect(big.lines).toMatchObject({ '356': 1_000_000, '372': 2_000_000 })
    expect(held(form2033BTaxResult({ millesime: m, accountingResultCents: -50_000 * EUR, carryBackRequestedCents: 20_000 * EUR, previousYearProfitCents: 30_000 * EUR })).lines['356']).toBe(20_000)
  })
})

describe('2033-C-SD to 2033-G-SD', () => {
  it('totals the fixed assets, the depreciation and the provisions', () => {
    const assets = held(form2033CFixedAssets({ millesime: m, openingCents: [0, 500_000, 4_000_050, 150_000], increasesCents: [0, 0, 30_000_000 * EUR, 0], decreasesCents: [0, 0, 1_200_050, 0] }))
    expect(assets.lines).toEqual({ '490': 46_501, '492': 30_000_000, '494': 12_001, '496': 30_034_500 })
    expect(held(form2033CDepreciation({ millesime: m, openingCents: [100_000, 800_000], increasesCents: [100_000, 400_000], decreasesCents: [0, 600_000] })).lines).toEqual({ '570': 9_000, '572': 5_000, '574': 6_000, '576': 8_000 })
    expect(held(form2033DProvisions({ millesime: m, openingCents: [500_000, 200_040], increasesCents: [100_000, 50_050], decreasesCents: [500_000, 0] })).lines).toEqual({ '680': 7_000, '682': 1_501, '684': 5_000, '686': 3_501 })
    expect(held(form2033DDerogatoryDepreciation({ millesime: m, dotationsCents: [120_000, 30_000], reprisesCents: [40_000] })).lines).toEqual({ '770': 1_500, '775': 400 })
    expect(held(form2033DNonDeductibleProvisions({ millesime: m, dotationsCents: [100_050, 22_000_000 * EUR] })).lines['780']).toBe(22_001_001)
  })

  it('computes the residual value and the totals of the gains and losses', () => {
    const r = held(
      form2033CGains({
        millesime: m,
        disposals: [
          { assetValueCents: 1_200_000, depreciationCents: 600_000, salePriceCents: 750_000, shortTermCents: 150_000 },
          { assetValueCents: 1_000_000, depreciationCents: 0, salePriceCents: 900_000, longTerm0Cents: -100_000 },
        ],
        boxes: { '590': 20_000 },
      }),
    )
    expect(r.lines).toEqual({ '578': 22_000, '580': 6_000, '582': 16_000, '584': 16_500, '586': 1_500, '581': 0, '587': 0, '589': -1_000, '596': 1_700, '597': 0, '599': -1_000 })
    expect(r).toMatchObject({ gainOrLoss: 500, fullySplit: true })
    expect(held(form2033CGains({ millesime: m, disposals: [{ assetValueCents: 100_000, depreciationCents: 0, salePriceCents: 150_000 }] })).fullySplit).toBe(false)
  })

  it('follows the deficits carried forward', () => {
    expect(held(form2033DDeficits({ millesime: m, boxes: { '982': 40_000_000 * EUR, '983': 16_000_000 * EUR } }))).toMatchObject({ lines: { '984': 24_000_000, '870': 24_000_000 }, excessImputation: false })
    expect(held(form2033DDeficits({ millesime: m, boxes: { '982': 1_000_000, '982 bis': 250_000, '860': 2_000_000 } })).lines).toEqual({ '984': 12_500, '870': 32_500 })
    expect(held(form2033DDeficits({ millesime: m, boxes: { '982': 100_000, '983': 150_000 } })).excessImputation).toBe(true)
  })

  it('computes the value added and the 152 500 € threshold', () => {
    const r = held(form2033EValueAdded({ millesime: m, boxes: { '108': 15_000_050, '113': 200_000, '121': 6_000_000, '125': 2_000_049, '310': 600_000, '117': 6_600_100 } }))
    expect(r.lines).toEqual({ '106': 150_001, '144': 2_000, '152': 86_000, '137': 66_001 })
    expect(r).toMatchObject({ carriedToCadreC: 66_001, cvaeReturnDue: false })
    expect(held(form2033EValueAdded({ millesime: m, boxes: { '108': 152_500 * EUR } })).cvaeReturnDue).toBe(false)
    expect(held(form2033EValueAdded({ millesime: m, boxes: { '108': 152_501 * EUR } })).cvaeReturnDue).toBe(true)
    const loss = held(form2033EValueAdded({ millesime: m, boxes: { '108': 25_000_000 * EUR, '121': 30_000_000 * EUR, '117': -5_000_000 * EUR } }))
    expect(loss).toMatchObject({ lines: { '137': -5_000_000 }, carriedToCadreC: 0 })
    expect(() => form2033EValueAdded({ millesime: m, boxes: { '146': 100 } as never })).toThrow(/takes no box 146/)
  })

  it('totals the capital and lists the holdings of 10 % at least', () => {
    expect(held(form2033FCapital({ millesime: m, legalHolders: 1, legalShares: 600, naturalHolders: 2, naturalShares: 400, holdingsHundredths: [6_000, 3_001, 999] }))).toMatchObject({ totalHolders: 3, totalShares: 1_000, listed: [true, true, false] })
    expect(held(form2033FCapital({ millesime: m, legalHolders: 0, legalShares: 0, naturalHolders: 1, naturalShares: 3_000_000_000 })).totalShares).toBe(3_000_000_000)
    expect(held(form2033GSubsidiaries({ millesime: m, holdingsHundredths: [10_000, 1_000, 999] }))).toMatchObject({ listed: [true, true, false], count: 2 })
  })
})

describe('2050-SD to 2053-SD', () => {
  it('totals the balance sheet', () => {
    const assets = held(form2050Assets({ millesime: m, boxes: { AP: 3_000_000_040, AQ: 500_000_060, BX: 2_100_000, BY: 100_000, CW: 50_000 } }))
    expect(assets.lines).toEqual({ BJ: 30_000_000, BK: 5_000_001, CJ: 21_000, CK: 1_000, CO: 30_021_500, '1A': 5_001_001 })
    expect(assets.netTotal).toBe(25_020_499)
    const liabilities = held(form2051Liabilities({ millesime: m, boxes: { DA: 20_000_000 * EUR, DD: 2_000_000 * EUR, DI: 1_020_499 * EUR, DP: 100_000 * EUR, DU: 1_500_000 * EUR, DX: 300_000 * EUR, DY: 100_000 * EUR }, netAssetsCents: assets.netTotal * EUR }))
    expect(liabilities.lines).toEqual({ DL: 23_020_499, DO: 0, DR: 100_000, EC: 1_900_000, EE: 25_020_499 })
    expect(liabilities.balanced).toBe(true)
    expect(held(form2051Liabilities({ millesime: m, boxes: { DA: 100_000 }, netAssetsCents: 100_100 })).balanced).toBe(false)
  })

  it('totals the income statement', () => {
    const r = held(
      form2052IncomeStatement({
        millesime: m,
        boxes: { FA: 2_500_000_040, FB: 100_000_050, FG: 50_000_000, FO: 1_000_000, F1: 750_000, FS: 1_500_000_000, FW: 200_000_000, FX: 10_000_000, FY: 300_000_000, FZ: 120_000_000, GA: 40_000_000, G1: 600_000, GL: 100_000, GR: 6_000_000 },
      }),
    )
    expect(r.lines).toEqual({ FC: 26_000_001, FF: 0, FI: 500_000, FJ: 25_500_000, FK: 1_000_001, FL: 26_500_001, FR: 26_517_501, GF: 21_706_000, GG: 4_811_501, GP: 1_000, GU: 60_000, GV: -59_000, GW: 4_752_501 })
    const end = held(form2053Result({ millesime: m, boxes: { FR: 26_517_501 * EUR, GP: 1_000 * EUR, GF: 21_706_000 * EUR, GU: 60_000 * EUR, HD: 2_000 * EUR, HH: 12_000 * EUR, HK: 1_180_000 * EUR } }))
    expect(end.lines).toEqual({ HI: -10_000, HL: 26_520_501, HM: 22_958_000, HN: 3_562_501 })
    expect(held(form2053Result({ millesime: m, boxes: { FR: 100_000 * EUR, GF: 140_000 * EUR, GU: 50_050 } })).lines.HN).toBe(-40_501)
  })
})

describe('result boxes and box lists of 2050-SD to 2053-SD, 2033-A-SD and 2033-B-SD', () => {
  it.each([2025, 2026])('names the box of each result (%i)', (y) => {
    expect(held(form2051Liabilities({ millesime: y, boxes: {}, netAssetsCents: 0 })).resultBox).toBe('DI')
    expect(held(form2033ABalanceSheet({ millesime: y, boxes: {} })).resultLine).toBe('136')
    const r52 = held(form2052IncomeStatement({ millesime: y, boxes: {} })).results
    expect(r52.operating).toEqual({ box: 'GG', plus: ['FR'], minus: ['GF'] })
    expect(r52.financial).toEqual({ box: 'GV', plus: ['GP'], minus: ['GU'] })
    expect(r52.currentBeforeTax.box).toBe('GW')
    const r53 = held(form2053Result({ millesime: y, boxes: {} })).results
    expect([r53.exceptional.box, r53.totalIncome.box, r53.totalCharges.box, r53.profitOrLoss.box]).toEqual(['HI', 'HL', 'HM', 'HN'])
    const r33 = held(form2033BAccountingResult({ millesime: y, boxes: {} })).results
    expect(r33.operating).toEqual({ box: '270', plus: ['232'], minus: ['264'] })
    expect(r33.profitOrLoss.box).toBe('310')
  })

  it('lists the boxes of each millésime', () => {
    const b50 = (y: number) => held(form2050Assets({ millesime: y, boxes: {} }))
    expect(b50(2025).grossBoxes).toContain('AX')
    expect(b50(2026).grossBoxes).not.toContain('AX')
    expect(b50(2026).grossBoxes).toHaveLength(36)
    expect(b50(2026).depreciationBoxes).toHaveLength(32)
    const b51 = (y: number) => held(form2051Liabilities({ millesime: y, boxes: {}, netAssetsCents: 0 })).boxes
    expect(b51(2026)).toContain('D1')
    expect(b51(2025)).not.toContain('D1')
    expect(b51(2026)).toHaveLength(32)
    const b52 = (y: number) => held(form2052IncomeStatement({ millesime: y, boxes: {} })).boxes
    expect(b52(2026)).toEqual(expect.arrayContaining(['F1', 'G1', 'G2', 'G3', 'GG', 'GV', 'GW']))
    expect(b52(2025)).not.toContain('F1')
    expect(held(form2053Result({ millesime: 2025, boxes: {} })).boxes).toContain('HA')
    expect(held(form2053Result({ millesime: 2026, boxes: {} })).boxes).toEqual(['HD', 'HH', 'HI', 'HJ', 'HK', 'HL', 'HM', 'HN'])
    expect(held(form2033ABalanceSheet({ millesime: 2026, boxes: {} })).boxes).toHaveLength(50)
    expect(held(form2033BAccountingResult({ millesime: 2026, boxes: {} })).boxes).toHaveLength(27)
    expect(form2052IncomeStatement({ millesime: 2024, boxes: {} }).available).toBe(false)
  })
})

describe('2058-A-SD, 2058-B-SD and 2058-C-SD', () => {
  it('computes the sub-totals, the totals and the tax result', () => {
    const r = held(form2058ATaxResult({ millesime: m, accountingResultCents: 1_850_040, boxes: { WE: 120_000, WJ: 50_050, I7: 300_000, XG: 100_000 }, earlierDeficitsCents: 500_000 }))
    expect(r.lines).toEqual({ WA: 18_500, XE: 1_200, XW: 501, K7: 0, WR: 23_201, WS: 0, XF: 0, XH: 1_000, XI: 22_201, XJ: 0, ZL: 0, XL: 5_000, XN: 17_201, XO: 0 })
  })

  it('adds WD, WE, WF, WG and RA into XE, WI, WJ, XX and XZ into XW, WL and L7 into K7', () => {
    const r = held(form2058ATaxResult({ millesime: m, accountingResultCents: 0, boxes: { WD: 100, WE: 200, WF: 300, WG: 400, RA: 500, WI: 1_000, WJ: 2_000, XX: 3_000, XZ: 4_000, WL: 10_000, L7: 20_000, WB: 100_000 } }))
    expect(r.lines).toMatchObject({ XE: 15, XW: 100, K7: 300, WR: 1_415, XI: 1_415 })
  })

  it('adds the exemption boxes into XF and the deductions into total II', () => {
    const r = held(form2058ATaxResult({ millesime: m, accountingResultCents: -40_000 * EUR, boxes: { L2: 10_000 * EUR, '0V': 500 * EUR, XA: 1_000 * EUR }, carryBackRequestedCents: 80_000 * EUR, previousYearProfitCents: 30_000 * EUR }))
    expect(r.lines).toMatchObject({ WS: 40_000, XF: 10_500, XH: 51_500, XJ: 51_500, ZL: 30_000, XL: 0, XN: 0, XO: 21_500 })
  })

  it('caps the imputation and the carry-back, above 2^31 cents too', () => {
    const r = held(form2058ATaxResult({ millesime: m, accountingResultCents: 31_000_000 * EUR, earlierDeficitsCents: 40_000_000 * EUR }))
    expect(r.imputationCeilingCents).toBe(16_000_000 * EUR)
    expect(r.lines).toMatchObject({ XI: 31_000_000, XL: 16_000_000, XN: 15_000_000 })
    expect(held(form2058ATaxResult({ millesime: m, accountingResultCents: 1_000_001 * EUR, earlierDeficitsCents: 2_000_000 * EUR })).lines).toMatchObject({ XL: 1_000_001, XN: 0 })
    expect(held(form2058ATaxResult({ millesime: m, accountingResultCents: -3_000_000 * EUR, carryBackRequestedCents: 3_000_000 * EUR, previousYearProfitCents: 5_000_000 * EUR })).lines).toMatchObject({ ZL: 1_000_000, XO: 2_000_000 })
  })

  it('gives the same result as the 2033-B-SD on the same figures', () => {
    const normal = held(form2058ATaxResult({ millesime: m, accountingResultCents: 123_456_789, boxes: { I7: 4_000_050, WJ: 12_345, XG: 99_999 }, earlierDeficitsCents: 50_000_000 }))
    const simplified = held(form2033BTaxResult({ millesime: m, accountingResultCents: 123_456_789, boxes: { '324': 4_000_050, '330': 12_345, '350': 99_999 }, earlierDeficitsCents: 50_000_000 }))
    expect([normal.lines.XI, normal.lines.XL, normal.lines.XN]).toEqual([simplified.lines['352'], simplified.lines['360'], simplified.lines['370']])
  })

  it('follows the deficits and totals the non-deductible provisions', () => {
    expect(held(form2058BDeficits({ millesime: m, boxes: { K4: 40_000_000 * EUR, XL: 16_000_000 * EUR } }))).toMatchObject({ lines: { K5: 16_000_000, K6: 24_000_000, YJ: 0, YK: 24_000_000 }, excessImputation: false })
    expect(held(form2058BDeficits({ millesime: m, boxes: { K4: 1_000_000, 'K4 bis': 250_000, XB: 50_000, XO: 2_000_050 } })).lines).toEqual({ K5: 500, K6: 12_000, YJ: 20_001, YK: 32_001 })
    expect(held(form2058BDeficits({ millesime: m, boxes: { K4: 100_000, XL: 150_000 } })).excessImputation).toBe(true)
    expect(held(form2058BNonDeductibleProvisions({ millesime: m, boxes: { '8X': 100_050, '9K': 22_000_000 * EUR, '8Y': 40_000 } })).lines).toEqual({ YN: 22_001_001, YO: 400 })
  })

  it('compares the origins and the allocations of the result', () => {
    const r = held(form2058CAllocation({ millesime: m, boxes: { '0C': 2_000 * EUR, '0D': 30_000_000 * EUR, ZB: 1_500_000 * EUR, ZE: 20_000_000 * EUR, ZG: 8_502_000 * EUR } }))
    expect(r).toMatchObject({ lines: { '0F': 30_002_000, ZH: 30_002_000 }, totalsEqual: true })
    expect(held(form2058CAllocation({ millesime: m, boxes: { '0D': -500_000 } }))).toMatchObject({ lines: { '0F': -5_000, ZH: 0 }, totalsEqual: false })
    expect(held(form2058CDetail({ millesime: m, boxes: { YT: 100_000, XQ: 1_200_050, SS: 300_000, ST: 800_049, YW: 70_000, '9Z': 130_000 } })).lines).toEqual({ ZJ: 24_001, YX: 2_000 })
  })
})

describe('2054-SD to 2057-SD', () => {
  it('closes each line of the fixed assets and totals the seven columns', () => {
    const r = held(
      form2054FixedAssets({
        millesime: m,
        boxes: {
          KD: 5_000_000, KF: 1_000_000, LV: 500_000,
          KS: 8_000_000, KU: 3_500_000, MJ: 1_000_000, LH: 1_500_000, LJ: 2_000_000, MY: 1_500_000,
          '8U': 3 * MD, '0X': 500 * M, '1T': 120_050, '1V': 30_000,
        },
      }),
    )
    expect(Object.keys(r.lines)).toHaveLength(38)
    expect(r.lines).toMatchObject({ D0: 0, LW: 55_000, MK: 105_000, NA: 20_000, '0Y': 2_500_000_000, '2F': 1_501 })
    expect(r.lines).toMatchObject({ LN: 95_000, LO: 0, LP: 55_000, IY: 15_000, NG: 10_000, NH: 125_000, NI: 0 })
    expect(r.lines).toMatchObject({ LQ: 3_000_001_201, LS: 300, I3: 0, NJ: 500_000_000, NK: 2_500_001_501 })
    expect(r.lines).toMatchObject({ '0G': 3_000_146_201, '0H': 0, '0J': 65_300, I4: 15_000, '0K': 500_015_000, '0L': 2_500_181_501, '0M': 0 })
    expect(r.lines['0L']).toBe(r.lines['0G'] + r.lines['0H'] + r.lines['0J'] - r.lines.I4 - r.lines['0K'])
    expect(r.negativeValue).toBe(false)
    const out = held(form2054FixedAssets({ millesime: m, boxes: { KY: 100_000, MP: 150_000, MR: 100_000 } }))
    expect(out.lines).toMatchObject({ MQ: -500, NH: -500, NI: 1_000, '0M': 1_000 })
    expect(out.negativeValue).toBe(true)
    // A closing value or a total is computed, never taken.
    expect(() => form2054FixedAssets({ millesime: m, boxes: { MQ: 100 } as never })).toThrow(/takes no box MQ/)
    expect(() => form2054FixedAssets({ millesime: m, boxes: { L9: 100 } as never })).toThrow(/takes no box L9/)
    expect(form2054FixedAssets({ millesime: 2024, boxes: {} })).toEqual({ available: false, millesime: 2024 })
  })

  it('follows the revaluation gaps and the special provision of the 2054 bis', () => {
    const r = held(
      form2054BisRevaluation({
        millesime: m,
        rows: [
          { grossIncreaseCents: 40 * M, depreciationIncreaseCents: 10 * M, extraDepreciationCents: M, previousCumulativeCents: 12 * M },
          { grossIncreaseCents: 10_000_050, depreciationIncreaseCents: 4_000_000, extraDepreciationCents: 500_000, residualFractionCents: 1_500_100, previousCumulativeCents: 4_000_000 },
          { grossIncreaseCents: 100_000, previousCumulativeCents: 120_000 },
        ],
      }),
    )
    expect(r.rows).toEqual([
      { gap: 30_000_000, cumulative: 13_000_000, specialProvision: 17_000_000 },
      { gap: 60_001, cumulative: 60_001, specialProvision: 0 },
      { gap: 1_000, cumulative: 1_200, specialProvision: -200 },
    ])
    expect(r.totals).toEqual([40_101_001, 10_040_000, 1_005_000, 15_001, 13_061_201, 16_999_800])
    expect(r.negativeProvision).toBe(true)
    const b = held(form2054BisImputedDeficits({ millesime: m, openingFractionCents: 3_400_000 * EUR, column3TotalCents: 1_005_000 * EUR, column4TotalCents: 15_001 * EUR, imputedDeficitCents: 6 * M, provisionAtImputationCents: 30 * M }))
    expect(b).toMatchObject({ line2: 204_000, line3: 3_196_000 })
    expect(held(form2054BisImputedDeficits({ millesime: m, openingFractionCents: 0, column3TotalCents: 100_000, column4TotalCents: 0, imputedDeficitCents: 0, provisionAtImputationCents: 0 }))).toMatchObject({ line2: 0, line3: 0 })
  })

  it('closes the depreciation of cadre A of the 2055', () => {
    const r = held(
      form2055Depreciation({
        millesime: m,
        boxes: { RE: 1_000_000, RF: 200_000, PE: 3_000_050, PF: 1_000_000, PG: 500_000, PM: 25 * M, PN: 1_250_000 * EUR, QH: 4_000_000, QI: 800_049, QJ: 4_800_000 },
      }),
    )
    expect(Object.keys(r.lines)).toHaveLength(24)
    expect(r.lines).toMatchObject({ EN: 0, RJ: 12_000, PH: 35_001, RK: 40_001, RM: 12_000, RN: 5_000, RO: 47_001 })
    expect(r.lines).toMatchObject({ PQ: 26_250_000, QK: 0, QU: 25_040_000, QV: 1_258_000, QW: 48_000, QX: 26_250_000 })
    expect(r.lines).toMatchObject({ '0N': 25_080_001, '0P': 1_270_000, '0Q': 53_000, '0R': 26_297_001 })
    expect(r.negativeAmount).toBe(false)
    expect(held(form2055Depreciation({ millesime: m, boxes: { QD: 100_000, QF: 130_000 } }))).toMatchObject({ lines: { QG: -300, '0R': -300 }, negativeAmount: true })
  })

  it('nets the derogatory depreciation of cadre B and compares it with the 2056', () => {
    const boxes = { P9: 1_200_050, Q9: 500_000, T4: 30 * M, T7: 4 * M, NL: 2_000_000 }
    const r = held(form2055DerogatoryDepreciation({ millesime: m, boxes, provisions2056: { TM: 30_025_000 * EUR, TN: 4_012_001 * EUR } }))
    expect(Object.keys(r.lines)).toHaveLength(37)
    expect(r.lines).toMatchObject({ Q1: -12_001, SC: 12_001, SD: -12_001, R6: 5_000, T9: 26_000_000, X2: 5_000, X3: 30_000_000, X6: 4_000_000, X8: 26_005_000 })
    expect(r.lines).toMatchObject({ NO: 20_000, NP: 25_000, NQ: 30_000_000, NR: 0, NS: 0, NT: 4_000_000, NU: 12_001, NV: 26_012_999, NW: 30_025_000, NY: 4_012_001, NZ: 26_012_999 })
    expect(r.matches2056).toBe(true)
    expect(held(form2055DerogatoryDepreciation({ millesime: m, boxes, provisions2056: { TM: 30 * M, TN: 0 } })).matches2056).toBe(false)
    expect(held(form2055DerogatoryDepreciation({ millesime: m, boxes })).matches2056).toBeNull()
    expect(held(form2055DerogatoryDepreciation({ millesime: m, boxes: { NM: 300_000 } })).lines).toMatchObject({ NO: -3_000, NS: 3_000, NV: -3_000, NY: 3_000, NZ: -3_000 })
  })

  it('names the columns of cadre B and the boxes of the acquisition costs (NL allowance, NM reversal)', () => {
    const r = held(form2055DerogatoryDepreciation({ millesime: m, boxes: {} }))
    expect(r.columns.map((c) => [c.column, c.movement, c.origin])).toEqual([
      [1, 'allowance', 'durationAndOther'],
      [2, 'allowance', 'decliningBalance'],
      [3, 'allowance', 'exceptional'],
      [4, 'reversal', 'durationAndOther'],
      [5, 'reversal', 'decliningBalance'],
      [6, 'reversal', 'exceptional'],
    ])
    expect(r.columns[0].label).toBe('Différentiel de durée et autres')
    expect(r.acquisitionCosts).toEqual({ allowanceBox: 'NL', reversalBox: 'NM', netBox: 'NO', allowanceColumn: 1, reversalColumn: 4 })
  })

  it('closes the charges spread over several years', () => {
    const r = held(form2055DeferredCharges({ millesime: m, issueCosts: { increasesCents: 50 * M }, redemptionPremiums: { openingCents: 900_050 }, boxes: { Z9: 5 * M, SP: 300_000 } }))
    expect(r.lines).toEqual({ Z8: 45_000_000, SR: 6_001 })
  })

  it('closes and totals the provisions, and checks the split of dotations and reprises', () => {
    const r = held(
      form2056Provisions({
        millesime: m,
        boxes: {
          '3X': 26 * M, TM: 3 * M, TN: M, D3: 300_000, D4: 60_000, D5: 10_000,
          '4A': 5_000_000, '4B': 1_000_050, '4C': 5_000_000, '5W': 400_000,
          '6T': 800_000, '6U': 250_000, '6V': 100_000,
          UE: 1_650_100, UJ: 3 * M, UF: 5_100_000, UK: M,
        },
      }),
    )
    expect(Object.keys(r.lines)).toHaveLength(41)
    expect(r.lines).toMatchObject({ TO: 28_000_000, D6: 3_500, '4D': 10_001, '5Y': 4_000, '6W': 9_500, '05': 0 })
    expect(r.lines).toMatchObject({ '3Z': 26_000_000, TS: 3_000_000, TT: 1_000_000, TU: 28_000_000, '5Z': 50_000, TV: 14_001, TW: 50_000, TX: 14_001, '7B': 8_000, TY: 2_500, TZ: 1_000, UA: 9_500 })
    expect(r.lines).toMatchObject({ '7C': 26_058_000, UB: 3_016_501, UC: 1_051_000, UD: 28_023_501 })
    expect(r).toMatchObject({ dotationsSplit: true, reprisesSplit: true, negativeAmount: false })
    const off = held(form2056Provisions({ millesime: m, boxes: { '4A': 100_000, '4C': 120_000, UF: 100_000 } }))
    expect(off).toMatchObject({ lines: { '4D': -200, TX: -200, UC: 1_200 }, dotationsSplit: true, reprisesSplit: false, negativeAmount: true })
    expect(() => form2056Provisions({ millesime: m, boxes: { TO: 100 } as never })).toThrow(/takes no box TO/)
  })

  it('splits the receivables and the debts by maturity', () => {
    const a = held(
      form2057Receivables({
        millesime: m,
        gross: { UP: 30 * M, UX: 12_000_050, VB: 800_000, VS: 150_000 },
        withinOneYear: { UP: 2 * M, UX: 12_000_050, VB: 800_000, VS: 100_000 },
      }),
    )
    expect(a.lines).toEqual({ VT: 30_129_501, VU: 2_129_001, VV: 28_000_500, UN: 0, US: 28_000_000, UW: 0 })
    expect(Object.keys(a.overOneYear)).toHaveLength(15)
    expect(a.overOneYear).toMatchObject({ UP: 28_000_000, UX: 0, VS: 500 })
    expect(a.excessMaturity).toBe(false)
    expect(held(form2057Receivables({ millesime: m, gross: { VA: 100_000 }, withinOneYear: { VA: 120_000 } }))).toMatchObject({ overOneYear: { VA: -200 }, excessMaturity: true })
    // Nothing said of the maturities: everything is at more than one year.
    expect(held(form2057Receivables({ millesime: m, gross: { Z1: 100_000 } })).lines).toMatchObject({ VT: 1_000, VU: 0, VV: 1_000 })
    expect(() => form2057Receivables({ millesime: m, gross: { UM: 100 } as never })).toThrow(/takes no box UM/)

    const b = held(
      form2057Debts({
        millesime: m,
        gross: { VH: 50 * M, '8B': 9_000_049, VW: 1_200_000 },
        withinOneYear: { VH: 5 * M, '8B': 9_000_049, VW: 1_200_000 },
        oneToFiveYears: { VH: 20 * M },
      }),
    )
    expect(b.lines).toEqual({ VY: 50_102_000, VZ: 5_102_000 })
    expect(Object.keys(b.overFiveYears)).toHaveLength(17)
    expect(b).toMatchObject({ overFiveYears: { VH: 25_000_000, '8B': 0 }, oneToFiveYearsTotal: 20_000_000, overFiveYearsTotal: 25_000_000, excessMaturity: false })
    expect(held(form2057Debts({ millesime: m, gross: { '8A': 1_000_000 }, withinOneYear: { '8A': 600_000 }, oneToFiveYears: { '8A': 500_000 } }))).toMatchObject({ overFiveYears: { '8A': -1_000 }, excessMaturity: true })
  })
})

describe('2059-A-SD to 2059-D-SD', () => {
  it('computes the residual values, the gains and the three cadres of the 2059-A', () => {
    const r = held(
      form2059AGains({
        millesime: m,
        disposals: [
          { originalValueCents: 5_000_000, taxFreeDepreciationCents: 3_000_050, salePriceCents: 1_200_000, shortTermCents: -799_900 },
          { originalValueCents: 35 * M, salePriceCents: 60 * M, longTerm0Cents: 25 * M },
          { originalValueCents: 40_000_000, revaluedNetValueCents: 65_000_000, taxFreeDepreciationCents: 15_000_000, otherDepreciationCents: 2_000_000, salePriceCents: 70_000_000, shortTermCents: 17_000_000, longTerm15Cents: 5_000_000 },
        ],
        otherItems: [{}, {}, { shortTermCents: 120_000 }, {}, {}, { longTerm15Cents: -1_000_000 }, {}],
      }),
    )
    expect(r.disposals).toEqual([
      { residualValue: 19_999, gainOrLoss: -7_999 },
      { residualValue: 35_000_000, gainOrLoss: 25_000_000 },
      { residualValue: 480_000, gainOrLoss: 220_000 },
    ])
    expect(r).toMatchObject({ fullyQualified: true, netShortTerm: 163_201, netLongTerm: { total: 25_040_000, at19: 0, at15: 40_000, at0: 25_000_000 }, otherTaxableAt19: 0 })
    const partial = held(form2059AGains({ millesime: m, disposals: [{ originalValueCents: 1_000_000, taxFreeDepreciationCents: 400_000, salePriceCents: 1_000_000, shortTermCents: 300_000 }], otherItems: [{ taxableAt19Cents: 900_000 * EUR }] }))
    expect(partial).toMatchObject({ disposals: [{ residualValue: 6_000, gainOrLoss: 4_000 }], fullyQualified: false, netShortTerm: 3_000, otherTaxableAt19: 900_000 })
    expect(held(form2059AGains({ millesime: m, disposals: [] }))).toMatchObject({ disposals: [], fullyQualified: true, netShortTerm: 0 })
  })

  it('follows the gains left to reintegrate of the 2059-B', () => {
    const r = held(
      form2059BDeferredGains({
        millesime: m,
        rows: [
          { netGainCents: 900_050, previouslyReintegratedCents: 300_000, reintegratedThisYearCents: 300_000 },
          { netGainCents: 30 * M, previouslyReintegratedCents: 6 * M, reintegratedThisYearCents: 3 * M },
        ],
      }),
    )
    expect(r.remaining).toEqual([3_001, 21_000_000])
    expect(r.totals).toEqual({ netGains: 30_009_001, previouslyReintegrated: 6_003_000, reintegratedThisYear: 3_003_000, remaining: 21_003_001 })
    expect(r.excessReintegration).toBe(false)
    expect(held(form2059BDeferredGains({ millesime: m, rows: [{ netGainCents: 900_000, previouslyReintegratedCents: 600_000, reintegratedThisYearCents: 400_000 }] }))).toMatchObject({ remaining: [-1_000], excessReintegration: true })
    expect(held(form2059BDeferredGains({ millesime: m, rows: [] })).totals.remaining).toBe(0)
  })

  it('carries the long-term losses of the 2059-C forward', () => {
    const ir = held(form2059CIncomeTaxLosses({ millesime: m, yearGainCents: 500_000, rows: [{ lossesCents: 0 }, { lossesCents: 800_050, imputedCents: 300_000 }, { lossesCents: 200_000, imputedCents: 200_000 }] }))
    expect(ir).toMatchObject({ balances: [0, 5_001, 0], totals: { losses: 10_001, imputed: 5_000, balance: 5_001 }, excessImputation: false, withinYearGain: true })
    const is = held(
      form2059CCorporateTaxLosses({
        millesime: m,
        yearGainCents: 10 * M,
        rows: [{}, {}, {}, { lossesCents: 40 * M, imputedOnGainsCents: 10 * M }, {}, { lossesImputableOnResultCents: 600_000 * EUR, imputedOnResultCents: 10_000_050 }],
      }),
    )
    expect(is.balances).toEqual([0, 0, 0, 30_000_000, 0, 499_999])
    expect(is.totals).toEqual({ losses: 40_000_000, lossesImputableOnResult: 600_000, imputedOnGains: 10_000_000, imputedOnResult: 100_001, balance: 30_499_999 })
    expect(is).toMatchObject({ excessImputation: false, withinYearGain: true })
    expect(held(form2059CCorporateTaxLosses({ millesime: m, yearGainCents: 250_000, rows: [{ lossesCents: 200_000, imputedOnGainsCents: 300_000 }] }))).toMatchObject({ balances: [-1_000], excessImputation: true, withinYearGain: false })
  })

  it('closes the special reserves of the 2059-D', () => {
    const r = held(
      form2059DSpecialReserve({
        millesime: m,
        accounts: {
          '15': { previousClosingCents: 100_000_050, withdrawnWithTaxCents: 20_000_000 },
          '19': { previousClosingCents: 250 * M, absorbedCents: 30 * M, withdrawnWithTaxCents: 50 * M, withdrawnWithoutTaxCents: 10 * M },
          '25': { previousClosingCents: 100_000, withdrawnWithTaxCents: 150_000 },
        },
      }),
    )
    expect(r.accounts).toEqual({
      '10': { line3: 0, line6: 0, line7: 0 },
      '15': { line3: 1_000_001, line6: 200_000, line7: 800_001 },
      '18': { line3: 0, line6: 0, line7: 0 },
      '19': { line3: 280_000_000, line6: 60_000_000, line7: 220_000_000 },
      '25': { line3: 1_000, line6: 1_500, line7: -500 },
    })
    expect(r.excessWithdrawal).toBe(true)
    expect(() => form2059DSpecialReserve({ millesime: m, accounts: { '12': {} } as never })).toThrow(/no sub-account at 12 %/)
    expect(held(form2059DPriceFluctuationReserve({ millesime: m, openingCents: 40 * M, absorbedCents: 2 * M, withdrawnWithTaxCents: 500_000_049, withdrawnWithoutTaxCents: M }))).toMatchObject({ closing: 36_000_000, excessWithdrawal: false })
    expect(held(form2059DPriceFluctuationReserve({ millesime: m, openingCents: 100_000, withdrawnWithTaxCents: 60_000, withdrawnWithoutTaxCents: 50_000 }))).toMatchObject({ closing: -100, excessWithdrawal: true })
  })
})

describe('2059-E-SD to 2059-G-SD', () => {
  it('computes the value added with the codes of the normal regime', () => {
    const r = held(form2059EValueAdded({ millesime: m, boxes: { OA: 15_000_050, OF: 200_000, ON: 6_000_000, OR: 2_000_049, OS: 600_000, O9: 0, SA: 6_600_100 } }))
    expect(r.lines).toEqual({ OX: 150_001, OM: 2_000, OJ: 86_000, OG: 66_001 })
    expect(held(form2059EValueAdded({ millesime: m, boxes: { OA: 152_501 * EUR } })).cvaeReturnDue).toBe(true)
  })

  it('totals the capital and counts the subsidiaries', () => {
    expect(held(form2059FCapital({ millesime: m, legalHolders: 1, legalShares: 600, naturalHolders: 2, naturalShares: 400, holdingsHundredths: [1_000] }))).toMatchObject({ totalHolders: 3, totalShares: 1_000, listed: [true] })
    expect(held(form2059GSubsidiaries({ millesime: m, holdingsHundredths: [999, 5_100] }))).toMatchObject({ listed: [false, true], count: 1 })
  })
})

describe('2065-SD and 2065 bis-SD', () => {
  const ces = (turnoverCents: number, previousTurnoverCents: number, tax = 200_000_000 * EUR) =>
    held(form2065ExceptionalContribution({ millesime: m, turnoverCents, previousTurnoverCents, corporateTaxCents: tax, previousCorporateTaxCents: tax }))

  it('sets the rate of the exceptional contribution by the higher turnover', () => {
    expect(ces(MD, 900 * M)).toMatchObject({ liable: false, ratePercent: 0, contribution: 0 })
    expect(ces(990 * M, 1_050 * M)).toMatchObject({ liable: true, ratePercent: 10.3, base: 200_000_000, contribution: 20_600_000 })
    expect(ces(1_100 * M, 0).ratePercent).toBe(20.6)
    expect(ces(2_999 * M, 0).ratePercent).toBe(20.6)
    expect(ces(3 * MD, 0).ratePercent).toBe(20.6)
    expect(ces(3_050 * M, 3 * MD)).toMatchObject({ ratePercent: 30.9, contribution: 61_800_000 })
    expect(ces(3_100 * M, 0)).toMatchObject({ ratePercent: 41.2, contribution: 82_400_000 })
    expect(ces(5 * MD, 0).ratePercent).toBe(41.2)
  })

  it('takes the average tax of the two years as the base', () => {
    const r = held(form2065ExceptionalContribution({ millesime: m, turnoverCents: 1_100 * M, previousTurnoverCents: 0, corporateTaxCents: 100_000_001 * EUR, previousCorporateTaxCents: 0 }))
    expect(r).toMatchObject({ base: 50_000_001, contribution: 10_300_000 })
  })

  it('computes the contribution of the shipping companies from 1 Md€', () => {
    expect(held(form2065MaritimeContribution({ millesime: m, turnoverCents: MD, operatingResultCents: 300_000_000 * EUR, previousOperatingResultCents: 100_000_000 * EUR }))).toMatchObject({ liable: true, ratePercent: 12, base: 200_000_000, contribution: 24_000_000 })
    expect(held(form2065MaritimeContribution({ millesime: m, turnoverCents: MD - 1, operatingResultCents: 300_000_000 * EUR, previousOperatingResultCents: 100_000_000 * EUR }))).toMatchObject({ liable: false, contribution: 0 })
  })

  it('totals the distributions and follows the long-term losses', () => {
    expect(held(form2065BisDistributions({ millesime: m, boxes: { a: 25_000_000 * EUR, e: 120_050 } })).total).toBe(25_001_201)
    expect(() => form2065BisDistributions({ millesime: m, boxes: { i: 100 } as never })).toThrow(/takes no box i/)
    expect(held(form2065BisLongTermLosses({ millesime: m, openingCents: 1_000_000, imputedCents: 400_000, realisedCents: 150_000 }))).toMatchObject({ carriedForward: 7_500, excessImputation: false })
    expect(held(form2065BisLongTermLosses({ millesime: m, openingCents: 100_000, imputedCents: 150_000, realisedCents: 0 })).excessImputation).toBe(true)
  })
})

describe('2065-SD and 2065 bis-SD: every box', () => {
  const sasu = { openedOn: '2026-01-01', closedOn: '2026-12-31', length: { months: 12 }, regime: 'simplified' as const, taxResultCents: 8_000_040, turnoverCents: 50_000_000 }
  it('splits the profit between 15 % and the normal rate by CGI 219', () => {
    const r = held(form2065Boxes({ millesime: 2026, ...sasu, longTermGains15Cents: 123_450, reliefs: { '44_sexies': 100_000, exempt_profit_or_loss: -30_000 }, rentalReceiptsCents: 1_000_000, joinedGroupOn: '2025-01-01' }))
    expect(r).toMatchObject({ profit15: 42_500, profitNormalRate: 37_500, loss: 0, longTermGains15: 1_235, reliefsTotal: 700, rentalReceipts: 10_000, rentalContribution: 250, simplifiedRegimeBox: true, normalRegimeBox: false, joinedGroupOn: '2025-01-01', computerisedAccountingYes: true, computerisedAccountingNo: false, ogaOmgaBox: false })
    expect(r.reliefs).toMatchObject({ '44_sexies': 1_000, exempt_profit_or_loss: -300, siic: 0 })
    expect(r.ces).toMatchObject({ base: 0, ratePercent: 0, contribution: 0 })
  })
  it('prorates the ceiling of the 15 % rate to a six-month exercice, and takes all at the normal rate above 10 M€', () => {
    expect(held(form2065Boxes({ millesime: 2026, ...sasu, length: { months: 6 }, openedOn: '2026-07-01' }))).toMatchObject({ profit15: 21_250, profitNormalRate: 58_750 })
    expect(held(form2065Boxes({ millesime: 2026, ...sasu, taxResultCents: 3_000_000_000, turnoverCents: 120_000_000_000, regime: 'normal', ces: { previousTurnoverCents: 100_000_000_000, corporateTaxCents: 750_000_000, previousCorporateTaxCents: 650_000_000 } }))).toMatchObject({
      profit15: 0,
      profitNormalRate: 30_000_000,
      normalRegimeBox: true,
      ces: { base: 7_000_000, turnover: 1_200_000_000, ratePercent: 20.6, contribution: 1_442_000 },
      ctm: { ratePercent: 12, contribution: 0 },
    })
  })
  it('reports a loss, and all at the normal rate before CGI 219 is written (2023)', () => {
    expect(held(form2065Boxes({ millesime: 2026, ...sasu, taxResultCents: -1_234_560 }))).toMatchObject({ loss: 12_346, profit15: 0, profitNormalRate: 0 })
    expect(held(form2065Boxes({ millesime: 2026, ...sasu, openedOn: '2022-01-01', closedOn: '2022-12-31', taxResultCents: 1_000_000 }))).toMatchObject({ profit15: 0, profitNormalRate: 10_000 })
  })
  it('has the OGA box in 2025 and no CES or CTM', () => {
    const r = held(form2065Boxes({ millesime: 2025, ...sasu, openedOn: '2025-01-01', closedOn: '2025-12-31', approvedBody: 'oga_omga', computerisedAccounting: false }))
    expect(r).toMatchObject({ profit15: 42_500, ces: null, ctm: null, ogaOmgaBox: true, viseurBox: false, computerisedAccountingNo: true, ecfDate: null })
    expect(r.sources[0].url).toContain('2065-sd_4994.pdf')
    expect(form2065Boxes({ millesime: 2024, ...sasu })).toEqual({ available: false, millesime: 2024 })
    expect(held(form2065Boxes({ millesime: 2026, ...sasu, ecfDate: '2027-03-01' })).ecfDate).toBe('2027-03-01')
  })
  it('fills every box of the annexe', () => {
    for (const millesime of [2025, 2026]) {
      const r = held(form2065BisBoxes({
        millesime,
        distributions: { a: 2_500_000_000, d: 100_049, i: 2_500_000_000 },
        members: [{ shares: 100, year: 2025, salaryCents: 4_000_050, representationRefundsCents: 12_020 }],
        salariesCents: 1_200_060,
        longTermLosses: { '15': { openingCents: 1_000_000, imputedCents: 400_000, realisedCents: 150_000 } },
        giftsCents: 50_050,
        receipts: 3,
      }))
      expect(r.distributions).toMatchObject({ a: 25_000_000, d: 1_000, i: 25_000_000, j: 0 })
      expect(r.total).toBe(25_001_000)
      expect(r.members).toEqual([{ shares: 100, year: 2025, salary: 40_001, representationAllowances: 0, representationRefunds: 120, professionalAllowances: 0, professionalRefunds: 0 }])
      expect(r).toMatchObject({ salaries: 12_001, retrocessions: 0, gifts: 501, receipts: 3 })
      expect(r.longTermLosses['15']).toEqual({ opening: 10_000, imputed: 4_000, realised: 1_500, carriedForward: 7_500, excessImputation: false })
      expect(r.longTermLosses['0'].carriedForward).toBe(0)
    }
  })
})
