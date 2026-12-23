import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  franchiseOperationExemption,
  franchiseReferenceAmounts,
  leasingVatCreditRefund,
  simplifiedRegimeProratedThreshold,
  simplifiedRegimeTurnoverBase,
  simplifiedVatRegimeCgi,
  simplifiedVatRegimeConditions,
  simplifiedVatRegimeThresholds,
  vatCreditAfterRefundRequest,
  vatCreditRefundMinimum,
} from '../../src/api/tva/regimes.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const URL = 'https://www.legifrance.gouv.fr/codes/article_lc/'

describe('simplifiedVatRegimeThresholds', () => {
  it('reads each version of CGI art. 302 septies A', () => {
    const at = (asOf: string, activity: 'sales_lodging' | 'other') => {
      const r = applied(simplifiedVatRegimeThresholds({ asOf, activity }))
      return [r.previousYearCents, r.currentYearCents, r.sources[0].url]
    }
    expect(at('2014-01-01', 'sales_lodging')).toEqual([77_700_000, 85_600_000, `${URL}LEGIARTI000024189090`])
    expect(at('2014-05-29', 'other')).toEqual([23_400_000, 26_500_000, `${URL}LEGIARTI000024189090`])
    expect(at('2014-05-30', 'sales_lodging')).toEqual([78_300_000, 86_300_000, `${URL}LEGIARTI000029042581`])
    expect(at('2015-01-01', 'other')).toEqual([23_600_000, 26_700_000, `${URL}LEGIARTI000028447677`])
    expect(at('2017-05-05', 'sales_lodging')).toEqual([78_900_000, 86_900_000, `${URL}LEGIARTI000034596854`])
    expect(at('2020-07-24', 'other')).toEqual([23_800_000, 26_900_000, `${URL}LEGIARTI000034596854`])
    expect(at('2020-07-25', 'sales_lodging')).toEqual([81_800_000, 90_100_000, `${URL}LEGIARTI000042159557`])
    expect(at('2021-12-31', 'other')).toEqual([24_700_000, 27_900_000, `${URL}LEGIARTI000042159557`])
  })
  it('moves to the CIBS in 2022 with the same values', () => {
    const r = applied(simplifiedVatRegimeThresholds({ asOf: '2022-01-01', activity: 'sales_lodging' }))
    expect(r).toMatchObject({ year: 2022, previousYearCents: 81_800_000, currentYearCents: 90_100_000, indexed: false, version: 'Cibsl1624_2022_01_01' })
    expect(r.sources.map((s) => s.url)).toEqual([`${URL}LEGIARTI000044604089`, `${URL}LEGIARTI000044604087`])
  })
  it('gives the indexed values of 2023 to 2025 and of 2026', () => {
    expect(applied(simplifiedVatRegimeThresholds({ asOf: '2025-06-30', activity: 'sales_lodging' }))).toMatchObject({ year: 2025, previousYearCents: 84_000_000, currentYearCents: 92_500_000, indexed: true })
    expect(applied(simplifiedVatRegimeThresholds({ asOf: '2025-06-30', year: 2023, activity: 'other' }))).toMatchObject({ year: 2023, previousYearCents: 25_400_000, currentYearCents: 28_700_000 })
    const r = applied(simplifiedVatRegimeThresholds({ asOf: '2026-12-12', activity: 'sales_lodging' }))
    expect(r).toMatchObject({ year: 2026, previousYearCents: 94_500_000, currentYearCents: 104_000_000, indexed: true, version: 'Cibsl1624_2025_03_01' })
    expect(r.sources.map((s) => s.url)).toEqual([`${URL}LEGIARTI000051216656`, `${URL}LEGIARTI000051216648`, `${URL}LEGIARTI000053410100`])
    expect(applied(simplifiedVatRegimeThresholds({ asOf: '2026-01-29', activity: 'other' }))).toMatchObject({ previousYearCents: 28_600_000, currentYearCents: 32_300_000 })
  })
  it('has no value when the indexed threshold is not in the code yet, nor from 2027', () => {
    expect(simplifiedVatRegimeThresholds({ asOf: '2023-06-30', activity: 'other' }).applicable).toBe(false)
    expect(simplifiedVatRegimeThresholds({ asOf: '2024-12-31', activity: 'other' }).applicable).toBe(false)
    expect(simplifiedVatRegimeThresholds({ asOf: '2026-01-28', activity: 'other' }).applicable).toBe(false)
    expect(simplifiedVatRegimeThresholds({ asOf: '2026-06-30', year: 2025, activity: 'other' }).applicable).toBe(false)
    expect(simplifiedVatRegimeThresholds({ asOf: '2027-01-01', activity: 'other' }).applicable).toBe(false)
  })
})

describe('simplifiedVatRegimeConditions', () => {
  it('compares each turnover with its threshold, the threshold included', () => {
    expect(applied(simplifiedVatRegimeConditions({ asOf: '2026-06-30', activity: 'other', previousYearTurnoverCents: 28_600_000, currentYearTurnoverCents: 32_300_001 }))).toMatchObject({
      previousYearConditionMet: true,
      currentYearConditionMet: false,
      previousYearCents: 28_600_000,
      currentYearCents: 32_300_000,
    })
    expect(applied(simplifiedVatRegimeConditions({ asOf: '2025-06-30', activity: 'sales_lodging', previousYearTurnoverCents: 84_000_001, currentYearTurnoverCents: 92_500_000 }))).toMatchObject({ previousYearConditionMet: false, currentYearConditionMet: true })
  })
  it('handles turnovers above 2^31 cents', () => {
    expect(applied(simplifiedVatRegimeConditions({ asOf: '2026-06-30', activity: 'sales_lodging', previousYearTurnoverCents: 2 ** 33, currentYearTurnoverCents: 2 ** 33 }))).toMatchObject({ previousYearConditionMet: false, currentYearConditionMet: false })
  })
  it('is not applicable before 2022 nor from 2027', () => {
    expect(simplifiedVatRegimeConditions({ asOf: '2021-12-31', activity: 'other', previousYearTurnoverCents: 1, currentYearTurnoverCents: 1 }).applicable).toBe(false)
    expect(simplifiedVatRegimeConditions({ asOf: '2027-01-01', activity: 'other', previousYearTurnoverCents: 1, currentYearTurnoverCents: 1 }).applicable).toBe(false)
  })
})

describe('simplifiedVatRegimeCgi', () => {
  it('reads the previous year from 2015 and keeps the regime one year after the excess', () => {
    const base = { asOf: '2021-06-30', activity: 'sales_lodging' as const }
    expect(applied(simplifiedVatRegimeCgi({ ...base, turnoverTwoYearsBeforeCents: 0, previousYearTurnoverCents: 81_800_000, currentYearTurnoverCents: 0 }))).toMatchObject({ byRight: true, maintained: false, applies: true })
    expect(applied(simplifiedVatRegimeCgi({ ...base, turnoverTwoYearsBeforeCents: 80_000_000, previousYearTurnoverCents: 81_800_001, currentYearTurnoverCents: 90_100_000 }))).toMatchObject({ byRight: false, maintained: true, applies: true })
    expect(applied(simplifiedVatRegimeCgi({ ...base, turnoverTwoYearsBeforeCents: 80_000_000, previousYearTurnoverCents: 81_800_001, currentYearTurnoverCents: 90_100_001 }))).toMatchObject({ maintained: false, aboveUpperThreshold: true, applies: false })
    expect(applied(simplifiedVatRegimeCgi({ ...base, turnoverTwoYearsBeforeCents: 83_000_000, previousYearTurnoverCents: 84_000_000, currentYearTurnoverCents: 85_000_000 })).applies).toBe(false)
  })
  it('reads the current year until 2014', () => {
    expect(applied(simplifiedVatRegimeCgi({ asOf: '2014-12-31', activity: 'other', turnoverTwoYearsBeforeCents: 0, previousYearTurnoverCents: 99_000_000, currentYearTurnoverCents: 23_600_000 }))).toMatchObject({ byRight: true, thresholdCents: 23_600_000, upperThresholdCents: 26_700_000 })
    expect(applied(simplifiedVatRegimeCgi({ asOf: '2014-12-31', activity: 'other', turnoverTwoYearsBeforeCents: 0, previousYearTurnoverCents: 20_000_000, currentYearTurnoverCents: 26_700_000 }))).toMatchObject({ byRight: false, maintained: true })
  })
  it('is not applicable from 2022', () => {
    expect(simplifiedVatRegimeCgi({ asOf: '2022-01-01', activity: 'other', turnoverTwoYearsBeforeCents: 0, previousYearTurnoverCents: 0, currentYearTurnoverCents: 0 }).applicable).toBe(false)
  })
})

describe('CIBS art. L162-6', () => {
  it('nets the turnover of exceptional receipts and taxes', () => {
    expect(applied(simplifiedRegimeTurnoverBase({ asOf: '2026-06-30', operationsCents: 30_000_000, exceptionalReceiptsCents: 2_000_000, taxesDueCents: 1_234_567 })).amountCents).toBe(26_765_433)
  })
  it('prorates a threshold by the days of activity', () => {
    expect(applied(simplifiedRegimeProratedThreshold({ asOf: '2026-06-30', year: 2026, start: '2026-07-01', thresholdCents: 94_500_000 })).thresholdCents).toBe(47_638_356)
    expect(applied(simplifiedRegimeProratedThreshold({ asOf: '2026-06-30', year: 2026, end: '2026-03-31', thresholdCents: 28_600_000 })).thresholdCents).toBe(7_052_055)
    expect(applied(simplifiedRegimeProratedThreshold({ asOf: '2026-06-30', year: 2026, thresholdCents: 2 ** 33 })).thresholdCents).toBe(2 ** 33)
    expect(simplifiedRegimeProratedThreshold({ asOf: '2026-12-13', year: 2026, start: '2026-07-02', thresholdCents: 25_400_000 })).toMatchObject({ thresholdCents: 12_734_795, version: 'Cibsl1626_2022_01_01' })
  })
  it('from 2027, adjusts the threshold of CGI 302 septies A bis, III, c by the days of activity', () => {
    const r = applied(simplifiedRegimeProratedThreshold({ asOf: '2027-01-01', year: 2026, start: '2026-07-02', thresholdCents: 25_400_000 }))
    expect(r).toMatchObject({ thresholdCents: 12_734_795, version: 'Cgi302septiesabis_2027_01_01' })
    expect(r.sources[0].label).toBe('CGI, art. 302 septies A bis, III, c')
    expect(applied(simplifiedRegimeProratedThreshold({ asOf: '2027-01-01', year: 2027, thresholdCents: 2 ** 33 })).thresholdCents).toBe(2 ** 33)
    expect(simplifiedRegimeProratedThreshold({ asOf: '2016-12-31', year: 2016, thresholdCents: 1 }).applicable).toBe(false)
  })
})

describe('vatCreditRefundMinimum', () => {
  it('asks 150 € a year and 760 € on a periodic return', () => {
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-01-15', request: 'annual', creditCents: 15_000 }))).toMatchObject({ minimumCents: 15_000, admissible: true })
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-05-04', request: 'simplified', creditCents: 14_999 }))).toMatchObject({ minimumCents: 15_000, admissible: false })
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-12-12', request: 'periodic', creditCents: 75_999 }))).toMatchObject({ minimumCents: 76_000, admissible: false })
    expect(applied(vatCreditRefundMinimum({ asOf: '2014-06-30', request: 'instalments_fixed_assets', creditCents: 76_000 }))).toMatchObject({ minimumCents: 76_000, admissible: true, sources: [{ url: `${URL}LEGIARTI000027518867` }] })
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-12-12', request: 'periodic', creditCents: 2 ** 33 })).admissible).toBe(true)
  })
  it('waives the minimum for a VAT group member, except on fixed assets under the instalments regime', () => {
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-12-12', request: 'periodic', vatGroupMember: true, creditCents: 1 }))).toMatchObject({ minimumCents: 0, admissible: true })
    expect(applied(vatCreditRefundMinimum({ asOf: '2026-12-12', request: 'instalments_fixed_assets', vatGroupMember: true, creditCents: 1 }))).toMatchObject({ minimumCents: 76_000, admissible: false })
  })
  it('has no rule before the version of 2013', () => {
    expect(vatCreditRefundMinimum({ asOf: '2013-06-06', request: 'annual', creditCents: 15_000 }).applicable).toBe(false)
  })
})

describe('vatCreditAfterRefundRequest', () => {
  it('carries forward only what is not requested', () => {
    expect(applied(vatCreditAfterRefundRequest({ asOf: '2026-12-12', creditCents: 120_000, refundRequestedCents: 76_000 }))).toMatchObject({ refundCents: 76_000, carryForwardCents: 44_000 })
    expect(applied(vatCreditAfterRefundRequest({ asOf: '2026-12-12', creditCents: 120_000, refundRequestedCents: 150_000 }))).toMatchObject({ refundCents: 120_000, carryForwardCents: 0 })
    expect(applied(vatCreditAfterRefundRequest({ asOf: '2026-12-12', creditCents: 2 ** 33, refundRequestedCents: 2 ** 32 })).carryForwardCents).toBe(2 ** 32)
  })
})

describe('leasingVatCreditRefund', () => {
  it('asks 760 € a quarter', () => {
    expect(applied(leasingVatCreditRefund({ asOf: '2026-12-12', creditCents: 76_000 })).admissible).toBe(true)
    expect(applied(leasingVatCreditRefund({ asOf: '2026-12-12', creditCents: 75_999 }))).toMatchObject({ minimumCents: 76_000, admissible: false })
  })
})

describe('franchise from 2027', () => {
  it('adds the operations of the other member states for the European ceiling', () => {
    expect(applied(franchiseReferenceAmounts({ asOf: '2027-01-01', nationalOperationsCents: 6_000_000, otherMemberStatesOperationsCents: 4_500_050 }))).toMatchObject({ frenchCeilingAmountCents: 6_000_000, europeanCeilingAmountCents: 10_500_050 })
    expect(applied(franchiseReferenceAmounts({ asOf: '2027-01-01', nationalOperationsCents: 2 ** 33, otherMemberStatesOperationsCents: 2 ** 33 })).europeanCeilingAmountCents).toBe(2 ** 34)
    expect(franchiseReferenceAmounts({ asOf: '2026-12-31', nationalOperationsCents: 1, otherMemberStatesOperationsCents: 1 }).applicable).toBe(false)
  })
  it('qualifies the franchise operation as an exonération dérogatoire', () => {
    expect(applied(franchiseOperationExemption({ asOf: '2027-01-01', underFrenchFranchise: true })).derogatoryExemption).toBe(true)
    expect(applied(franchiseOperationExemption({ asOf: '2027-01-01', underFrenchFranchise: false })).derogatoryExemption).toBe(false)
    expect(franchiseOperationExemption({ asOf: '2026-12-31', underFrenchFranchise: true }).applicable).toBe(false)
  })
})
