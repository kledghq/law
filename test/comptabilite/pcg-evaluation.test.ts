import { describe, expect, it } from 'vitest'
import { accountingChangeTreatment, assetEntryValue, depreciationForYear, depreciationStart, exchangeLossProvision, incomeStatementTotals, usefulLife, type IncomeStatementLines } from '../../src/api/comptabilite/pcg.js'

const TWO_POW_31 = 2 ** 31

describe('assetEntryValue (PCG art. 213-1, 213-2, 213-3)', () => {
  const exchange = { commercialSubstance: true, marketValueReliable: true, marketValueCents: 3 * TWO_POW_31, carryingAmountGivenCents: TWO_POW_31 }

  it('keeps the bases of art. 213-1', () => {
    expect(assetEntryValue({ mode: 'purchase' })).toMatchObject({ applicable: true, basis: 'acquisitionCost', costCents: null })
    expect(assetEntryValue({ mode: 'production' }).basis).toBe('productionCost')
    expect(assetEntryValue({ mode: 'gift' }).basis).toBe('marketValue')
  })

  it('values an exchange at the market value received, or the carrying amount given', () => {
    expect(assetEntryValue({ mode: 'exchange', exchange })).toMatchObject({ basis: 'marketValue', costCents: 3 * TWO_POW_31 })
    expect(assetEntryValue({ mode: 'exchange', exchange: { ...exchange, commercialSubstance: false } })).toMatchObject({ basis: 'carryingAmountOfAssetGiven', costCents: TWO_POW_31 })
    expect(assetEntryValue({ mode: 'exchange', exchange: { ...exchange, marketValueReliable: false } }).basis).toBe('carryingAmountOfAssetGiven')
    expect(() => assetEntryValue({ mode: 'exchange' })).toThrow(RangeError)
  })

  it('values a contribution at the treaty values, isolated assets as an exchange', () => {
    expect(assetEntryValue({ mode: 'contribution' })).toMatchObject({ basis: 'contributionTreatyValues', costCents: null })
    const isolated = assetEntryValue({ mode: 'contribution', isolatedAssets: true, exchange })
    expect(isolated).toMatchObject({ basis: 'marketValue', costCents: 3 * TWO_POW_31 })
    expect(isolated.sources.map((s) => s.label)).toEqual(['PCG, art. 213-2', 'PCG, art. 213-3'])
  })
})

describe('usefulLife and depreciation start (PCG art. 214-1, 214-12)', () => {
  it('retains the shortest life of the relevant criteria', () => {
    expect(usefulLife({ criteriaMonths: [120, 60, 84] })).toMatchObject({ depreciated: true, months: 60 })
    expect(usefulLife({ criteriaMonths: [] })).toMatchObject({ depreciated: false, months: null })
  })

  it('starts at the in-service date unless consumption starts another day', () => {
    expect(depreciationStart({ inServiceDate: '2026-03-15' }).startDate).toBe('2026-03-15')
    expect(depreciationStart({ inServiceDate: '2026-03-15', consumptionStartDate: '2026-04-01' }).startDate).toBe('2026-04-01')
  })

  it('prorates the annual allowance by days', () => {
    expect(depreciationForYear({ startDate: '2026-07-01', fiscalYearStart: '2026-01-01', fiscalYearEnd: '2026-12-31', annualCents: 3_650_000_000 })).toMatchObject({ days: 184, yearDays: 365, allowanceCents: 1_840_000_000 })
    expect(depreciationForYear({ startDate: '2020-01-01', fiscalYearStart: '2026-01-01', fiscalYearEnd: '2026-12-31', annualCents: 3 * TWO_POW_31 }).allowanceCents).toBe(3 * TWO_POW_31)
    expect(depreciationForYear({ startDate: '2028-02-01', fiscalYearStart: '2027-03-01', fiscalYearEnd: '2028-02-29', annualCents: 36_600 })).toMatchObject({ days: 29, yearDays: 366, allowanceCents: 2_900 })
    expect(depreciationForYear({ startDate: '2027-01-01', fiscalYearStart: '2026-01-01', fiscalYearEnd: '2026-12-31', annualCents: 100_000 }).allowanceCents).toBe(0)
  })
})

describe('exchangeLossProvision (PCG art. 420-6)', () => {
  const items = [
    { currency: 'USD', unrealisedLossCents: 3 * TWO_POW_31, unrealisedGainCents: 0, inOverallPosition: true },
    { currency: 'USD', unrealisedLossCents: 0, unrealisedGainCents: TWO_POW_31, inOverallPosition: true },
    { currency: 'USD', unrealisedLossCents: 50_000, unrealisedGainCents: 0, hedgedCents: 20_000, inOverallPosition: true },
    { currency: 'GBP', unrealisedLossCents: 0, unrealisedGainCents: 90_000, inOverallPosition: true },
    { currency: 'GBP', unrealisedLossCents: 40_000, unrealisedGainCents: 0, hedgingInstrument: true },
  ]

  it('provides the uncovered risk, nothing for a hedging instrument', () => {
    expect(exchangeLossProvision({ items, overallPosition: false }).provisionCents).toBe(3 * TWO_POW_31 + 30_000)
  })

  it('limits the allowance to the excess of losses over gains, currency by currency', () => {
    expect(exchangeLossProvision({ items, overallPosition: true }).provisionCents).toBe(2 * TWO_POW_31 + 30_000)
    expect(exchangeLossProvision({ items: [{ currency: 'USD', unrealisedLossCents: 100, unrealisedGainCents: 0, inOverallPosition: true }, { currency: 'GBP', unrealisedLossCents: 0, unrealisedGainCents: 500, inOverallPosition: true }], overallPosition: true }).provisionCents).toBe(100)
  })
})

describe('incomeStatementTotals (PCG art. 821-2)', () => {
  const lines: IncomeStatementLines = {
    operatingIncome: { salesOfGoods: 2 * TWO_POW_31, productionSold: 1_500_000_000, productionStored: -50_000, productionCapitalised: 0, subsidies: 100_000, reversals: 200_000, disposalProceeds: 300_000, otherIncome: 50_000 },
    operatingCharges: { purchasesOfGoods: 1_200_000_000, changeInGoodsStock: -100_000, purchasesOfMaterials: 0, changeInMaterialsStock: 0, otherPurchasesAndExternalCharges: 400_000_000, taxes: 10_000_000, wages: 900_000_000, socialCharges: 350_000_000, depreciation: 40_000_000, fixedAssetImpairment: 0, currentAssetImpairment: 1_000_000, provisions: 0, disposedAssetsBookValue: 250_000, otherCharges: 150_000 },
    jointOperationsProfitCents: 0,
    jointOperationsLossCents: 0,
    financialIncome: { participations: 0, otherSecuritiesAndReceivables: 0, otherInterest: 800_000, reversals: 0, exchangeGains: 100_000, disposalProceeds: 0, netGainsOnMarketableSecurities: 0 },
    financialCharges: { allowances: 0, interest: 6_000_000, exchangeLosses: 200_000, disposedAssetsBookValue: 0, netLossesOnMarketableSecurities: 0 },
    exceptionalIncomeCents: 500_000,
    exceptionalChargesCents: 300_000,
    employeeProfitSharingCents: 0,
    incomeTaxCents: 150_000_000,
  }

  it('gives the results of the model and a profit equal to their sum', () => {
    const r = incomeStatementTotals(lines)
    expect(r.netTurnoverCents).toBe(2 * TWO_POW_31 + 1_500_000_000)
    expect(r.operatingResultCents).toBe(r.operatingIncomeCents - r.operatingChargesCents)
    expect(r.financialResultCents).toBe(-5_300_000)
    expect(r.currentResultBeforeTaxCents).toBe(r.operatingResultCents + r.financialResultCents)
    expect(r.exceptionalResultCents).toBe(200_000)
    expect(r.profitOrLossCents).toBe(r.currentResultBeforeTaxCents + r.exceptionalResultCents - 150_000_000)
    expect(r.profitOrLossCents).toBe(r.totalIncomeCents - r.totalChargesCents)
  })
})

describe('accountingChangeTreatment (PCG art. 122-1 to 122-6)', () => {
  it('applies a change of regulation retrospectively, without justification, into retained earnings', () => {
    expect(accountingChangeTreatment({ kind: 'regulation', openingEffectComputable: true, effectBeforeTaxCents: 4 * TWO_POW_31, taxCents: TWO_POW_31 })).toMatchObject({
      qualification: 'methodChange',
      justificationRequired: false,
      application: 'retrospective',
      booking: 'openingRetainedEarnings',
      impactAfterTaxCents: 3 * TWO_POW_31,
    })
  })

  it('books the impact outside the current result when tax rules require the result', () => {
    expect(accountingChangeTreatment({ kind: 'regulation', openingEffectComputable: true, taxRulesRequireResult: true, effectBeforeTaxCents: 100, taxCents: 25 })).toMatchObject({ booking: 'resultOutsideCurrentResult', impactAfterTaxCents: 75 })
  })

  it('applies prospectively when the opening effect cannot be computed', () => {
    expect(accountingChangeTreatment({ kind: 'regulation', openingEffectComputable: false })).toMatchObject({ application: 'prospective', booking: 'currentAndFutureYears', impactAfterTaxCents: null })
  })

  it('admits a change at the entity initiative only under the two conditions', () => {
    const base = { kind: 'entityMethod' as const, openingEffectComputable: true, choiceBetweenMethods: true, betterInformation: true }
    expect(accountingChangeTreatment(base)).toMatchObject({ qualification: 'methodChange', justificationRequired: true, application: 'retrospective' })
    expect(accountingChangeTreatment({ ...base, betterInformation: false }).qualification).toBe('methodChangeRefused')
    expect(accountingChangeTreatment({ ...base, revertsBetterMethod: true }).qualification).toBe('methodChangeRefused')
    expect(accountingChangeTreatment({ ...base, newOrPreviouslyImmaterial: true })).toMatchObject({ qualification: 'estimateChange', application: 'prospective' })
  })

  it('treats a change of estimate prospectively, unless the data were manifestly wrong', () => {
    expect(accountingChangeTreatment({ kind: 'estimate' })).toMatchObject({ qualification: 'estimateChange', booking: 'currentAndFutureYears' })
    expect(accountingChangeTreatment({ kind: 'estimate', earlierDataManifestlyWrong: true, significant: true })).toMatchObject({ qualification: 'errorCorrection', booking: 'resultOfTheYear', presentation: 'separateLineOutsideCurrentResult' })
  })

  it('books an error correction in the result, or in equity when it corrects an equity entry', () => {
    expect(accountingChangeTreatment({ kind: 'error', correctsEquityEntry: false, significant: false })).toMatchObject({ booking: 'resultOfTheYear', presentation: 'ordinary' })
    expect(accountingChangeTreatment({ kind: 'error', correctsEquityEntry: true, significant: true })).toMatchObject({ booking: 'equity', presentation: 'separateLineOfRetainedEarnings' })
  })
})
