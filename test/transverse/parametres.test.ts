/**
 * The figures of the rules, read from the Catala that applies them: for each,
 * the first day in force, the day before, and today (2026-12-13).
 */

import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import { carryBackCap, corporateTaxInstalmentRates, corporateTaxRates, deficitCarryForwardLimits, lastInstalmentMinimum, socialContributionRates } from '../../src/api/impot-societes/impot-societes.js'
import { decliningBalance, decliningBalanceCoefficients, parentSubsidiaryThresholds, socialContributionInstalmentRates } from '../../src/api/impot-societes/resultat.js'
import { cfeInstalmentRules, cfeMinimumBase, cfeMinimumBaseTable, cvaeMinimumRules, cvaeRate, cvaeRateScale, cvaeValueAddedCapRates, vehicleE85AllowanceRules } from '../../src/api/fiscalite-locale/impots-locaux.js'
import { payrollTaxLiabilityShare, payrollTaxRates, payrollTaxReliefRules, payrollTaxThresholds, payrollTaxVatGroupShare } from '../../src/api/paie/autres.js'
import { dividendAbatementRate, flatRateExpenseDeductionRules, selfEmployedDividendThreshold } from '../../src/api/paie/dirigeants.js'
import { highIncomeContributionScale, highIncomeDifferentialRules, mileageAllowance, mileageScale } from '../../src/api/impot-revenu/ir-regimes.js'
import { legalReserveRates, subsidiaryThreshold } from '../../src/api/societes/comptes.js'
import { sarlStatutesAmendmentRules } from '../../src/api/societes/decisions.js'
import { form2033FListingThreshold, form2059FListingThreshold } from '../../src/api/formulaires/liasse.js'
import { cvaeInstalment1329AcRates, isInstalment2571Rates } from '../../src/api/formulaires/tva-is.js'

const TODAY = '2026-12-13'
const E = 100 // one euro in cents

function on<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe('corporate tax figures', () => {
  it('corporateTaxRates: 25 %, 15 % up to 42 500 €, turnover up to 10 M€', () => {
    expect(corporateTaxRates({ asOf: '2022-12-31' })).toEqual({ applicable: false, asOf: '2022-12-31' })
    const first = on(corporateTaxRates({ asOf: '2023-01-01' }))
    expect(first).toMatchObject({ version: 'Cgi219_2023', normalRatePercent: 25, reducedRatePercent: 15, reducedRateCeilingCents: 42_500 * E, reducedRateTurnoverCeilingCents: 10_000_000 * E, reducedRateNaturalPersonsShareMinPercent: 75 })
    expect(on(corporateTaxRates({ asOf: '2026-02-20' })).version).toBe('Cgi219_2023')
    const today = on(corporateTaxRates({ asOf: TODAY }))
    expect(today).toMatchObject({ version: 'Cgi219_2026', normalRatePercent: 25, reducedRatePercent: 15, reducedRateCeilingCents: 42_500 * E, reducedRateNaturalPersonsShareMinPercent: 75 })
    expect(today.sources[0]!.url).toContain('LEGIARTI000053542939')
  })

  it('socialContributionRates: 3,3 %, 763 000 €, 7 630 000 €', () => {
    expect(socialContributionRates({ asOf: '2015-08-07' }).applicable).toBe(false)
    for (const asOf of ['2015-08-08', TODAY]) {
      expect(on(socialContributionRates({ asOf }))).toMatchObject({ ratePercent: 3.3, allowanceCents: 763_000 * E, exemptionTurnoverCents: 7_630_000 * E })
    }
  })

  it('deficitCarryForwardLimits: 1 000 000 € and 50 %', () => {
    expect(deficitCarryForwardLimits({ asOf: '2012-12-31' }).applicable).toBe(false)
    expect(on(deficitCarryForwardLimits({ asOf: '2013-01-01' }))).toMatchObject({ version: 'Cgi209_2013_01_01', fixedLimitCents: 1_000_000 * E, shareAbovePercent: 50 })
    expect(on(deficitCarryForwardLimits({ asOf: '2020-12-30' }))).toMatchObject({ version: 'Cgi209_2020_04_26', fixedLimitCents: 1_000_000 * E, shareAbovePercent: 50 })
    expect(on(deficitCarryForwardLimits({ asOf: '2020-12-31' }))).toMatchObject({ version: 'Cgi209_2020_12_31', fixedLimitCents: 1_000_000 * E, shareAbovePercent: 50 })
    expect(on(deficitCarryForwardLimits({ asOf: '2023-12-30' })).version).toBe('Cgi209_2020_12_31')
    expect(on(deficitCarryForwardLimits({ asOf: TODAY }))).toMatchObject({ version: 'Cgi209_2023_12_31', fixedLimitCents: 1_000_000 * E, shareAbovePercent: 50 })
  })

  it('carryBackCap: 1 000 000 €', () => {
    expect(carryBackCap({ asOf: '2013-06-06' }).applicable).toBe(false)
    expect(on(carryBackCap({ asOf: '2013-06-07' })).capCents).toBe(1_000_000 * E)
    expect(on(carryBackCap({ asOf: TODAY }))).toMatchObject({ version: 'Cgi220quinquies2026_02_21', capCents: 1_000_000 * E })
  })

  it('corporateTaxInstalmentRates: a quarter, none up to 3 000 €', () => {
    expect(corporateTaxInstalmentRates({ asOf: '2006-12-31' }).applicable).toBe(false)
    for (const asOf of ['2007-01-01', TODAY]) {
      expect(on(corporateTaxInstalmentRates({ asOf }))).toMatchObject({ sharePercent: 25, exemptUpToCents: 3_000 * E })
    }
  })

  it('lastInstalmentMinimum reads its share from the rule', () => {
    const r = on(lastInstalmentMinimum({ asOf: TODAY, turnoverTwelveMonthsCents: 300_000_000 * E, estimatedTaxCents: 1_000_000 * E, paidCents: 0 }))
    expect(r.percent).toBe(95)
  })

  it('socialContributionInstalmentRates: 3,3 %, four versements', () => {
    expect(socialContributionInstalmentRates({ asOf: '2010-04-30' }).applicable).toBe(false)
    for (const asOf of ['2010-05-01', TODAY]) expect(on(socialContributionInstalmentRates({ asOf }))).toMatchObject({ ratePercent: 3.3, instalments: 4 })
  })

  it('parentSubsidiaryThresholds: 5 %, 2,5 % and 5 %, two and five years', () => {
    expect(parentSubsidiaryThresholds({ asOf: '2018-12-31' }).applicable).toBe(false)
    const expected = { capitalSharePercent: 5, derogatoryCapitalSharePercent: 2.5, derogatoryVotingSharePercent: 5, holdingYears: 2, derogatoryHoldingYears: 5 }
    expect(on(parentSubsidiaryThresholds({ asOf: '2019-01-01' }))).toMatchObject(expected)
    expect(on(parentSubsidiaryThresholds({ asOf: TODAY }))).toMatchObject({ ...expected, version: 'Cgi145_2025_02_16' })
  })

  it('decliningBalanceCoefficients: the table agrees with decliningBalance', () => {
    expect(decliningBalanceCoefficients({ asOf: '2000-12-30' }).applicable).toBe(false)
    expect(on(decliningBalanceCoefficients({ asOf: '2004-06-30' })).sources[0]!.url).toMatch(/LEGIARTI\d{12}/)
    const first = on(decliningBalanceCoefficients({ asOf: '2006-12-31' }))
    expect(first.minimumYears).toBe(3)
    expect(first.bands.map((b) => b.coefficient)).toEqual([1.25, 1.75, 2.25])
    expect(first.bands.map((b) => [b.fromYears, b.toYears])).toEqual([[3, 5], [5, 6], [6, null]])
    const raised = on(decliningBalanceCoefficients({ asOf: '2008-12-04' }))
    expect(raised.bands.map((b) => b.coefficient)).toEqual([1.75, 2.25, 2.75])
    expect(raised.raisedCoefficients).toBe(true)
    expect(on(decliningBalanceCoefficients({ asOf: '2008-12-03' })).bands[0]!.coefficient).toBe(1.25)
    const today = on(decliningBalanceCoefficients({ asOf: TODAY }))
    expect(today.bands.map((b) => b.coefficient)).toEqual([1.25, 1.75, 2.25])
    for (const [years, band] of [[3, 0], [4, 0], [5, 1], [6, 1], [7, 2]] as const) {
      expect(on(decliningBalance({ asOf: TODAY, usefulLifeYears: years })).coefficient).toBe(today.bands[band]!.coefficient)
    }
  })
})

describe('local tax figures', () => {
  it('cvaeRateScale: bands of 1586 quater, as cvaeRate applies them', () => {
    expect(cvaeRateScale({ year: 2010 }).applicable).toBe(false)
    const y2011 = on(cvaeRateScale({ year: 2011 }))
    expect(y2011.bands.map((b) => b.risePercent)).toEqual([0, 0.5, 0.9, 0.1, 0])
    expect(y2011.reliefCents).toBe(1_000 * E)
    const y2025 = on(cvaeRateScale({ year: 2025 }))
    expect(y2025.bands[4]!.startPercent).toBe(0.19)
    const y2026 = on(cvaeRateScale({ year: 2026 }))
    expect(y2026.bands.map((b) => [b.fromCents, b.toCents])).toEqual([[0, 500_000 * E], [500_000 * E, 3_000_000 * E], [3_000_000 * E, 10_000_000 * E], [10_000_000 * E, 50_000_000 * E], [50_000_000 * E, null]])
    expect(y2026.bands.map((b) => b.startPercent)).toEqual([0, 0, 0.094, 0.263, 0.28])
    expect(y2026).toMatchObject({ reliefCents: 188 * E, reliefBelowCents: 2_000_000 * E })
    // Above 50 M€ the rate is flat: the rule gives the same.
    expect(on(cvaeRate({ year: 2026, turnoverCents: 60_000_000 * E })).ratePercent).toBe(0.28)
  })

  it('cvaeValueAddedCapRates: 80 % up to 7,6 M€, 85 % above', () => {
    expect(cvaeValueAddedCapRates({ year: 2013 }).applicable).toBe(false)
    for (const year of [2014, 2026]) expect(on(cvaeValueAddedCapRates({ year }))).toMatchObject({ thresholdCents: 7_600_000 * E, upToPercent: 80, abovePercent: 85 })
  })

  it('cvaeMinimumRules: minimum to 2023, franchise from 2024', () => {
    expect(cvaeMinimumRules({ year: 2009 }).applicable).toBe(false)
    expect(on(cvaeMinimumRules({ year: 2010 }))).toMatchObject({ minimumCents: 250 * E, minimumAboveTurnoverCents: 500_000 * E, franchiseProvided: false })
    expect(on(cvaeMinimumRules({ year: 2023 }))).toMatchObject({ minimumCents: 63 * E, franchiseProvided: false })
    expect(on(cvaeMinimumRules({ year: 2024 }))).toMatchObject({ minimumCents: 0, franchiseProvided: true, franchiseUpToCents: 63 * E })
    expect(on(cvaeMinimumRules({ year: 2026 }))).toMatchObject({ franchiseProvided: true, franchiseUpToCents: 63 * E })
  })

  it('cfeMinimumBaseTable: the six bands, revalued on 2026-07-01', () => {
    expect(cfeMinimumBaseTable({ asOf: '2013-12-31' }).applicable).toBe(false)
    const before = on(cfeMinimumBaseTable({ asOf: '2026-06-30' }))
    expect(before.bands.map((b) => [b.floorCents, b.ceilingCents])).toEqual([589, 1_179, 2_477, 4_129, 5_897, 7_669].map((x) => [247 * E, x * E]))
    const first = on(cfeMinimumBaseTable({ asOf: '2026-07-01' }))
    expect(first.bands).toHaveLength(6)
    expect(first.bands[0]).toEqual({ band: 1, aboveCents: null, upToCents: 10_000 * E, floorCents: 250 * E, ceilingCents: 597 * E })
    expect(first.bands[5]).toEqual({ band: 6, aboveCents: 500_000 * E, upToCents: null, floorCents: 250 * E, ceilingCents: 7_769 * E })
    expect(first.exemptUpToCents).toBe(5_000 * E)
    const today = on(cfeMinimumBaseTable({ asOf: TODAY }))
    const r = on(cfeMinimumBase({ asOf: TODAY, turnoverCents: 50_000 * E, months: 12 }))
    expect(today.bands[r.band - 1]).toMatchObject({ floorCents: r.floorCents, ceilingCents: r.ceilingCents })
  })

  it('cfeInstalmentRules: 50 % from 3 000 €', () => {
    expect(cfeInstalmentRules({ year: 2010 }).applicable).toBe(false)
    for (const year of [2011, 2019, 2026]) expect(on(cfeInstalmentRules({ year }))).toMatchObject({ sharePercent: 50, thresholdCents: 3_000 * E })
  })

  it('vehicleE85AllowanceRules: 40 % up to 250 g/km, 2 CV up to 12 CV from 2025', () => {
    expect(vehicleE85AllowanceRules({ asOf: '2021-12-31' }).applicable).toBe(false)
    expect(on(vehicleE85AllowanceRules({ asOf: '2024-12-31' }))).toMatchObject({ allowanceProvided: false, emissionsAllowancePercent: 0, horsepowerAllowance: 0 })
    const expected = { allowanceProvided: true, emissionsAllowancePercent: 40, maxEmissions: 250, horsepowerAllowance: 2, maxHorsepower: 12 }
    expect(on(vehicleE85AllowanceRules({ asOf: '2025-01-01' }))).toMatchObject(expected)
    expect(on(vehicleE85AllowanceRules({ asOf: TODAY }))).toMatchObject(expected)
  })
})

describe('payroll and managers figures', () => {
  it('payrollTaxRates: 4,25 %, 8,50 %, 13,60 % and the limits of the year', () => {
    expect(payrollTaxRates({ year: 2018 }).applicable).toBe(false)
    for (const year of [2019, 2026]) {
      const r = on(payrollTaxRates({ year }))
      const limits = on(payrollTaxThresholds({ year }))
      expect(r).toMatchObject({ normalRatePercent: 4.25, higherRatesApply: true, firstHigherRatePercent: 8.5, secondHigherRatePercent: 13.6, lowerCents: limits.lowerCents, upperCents: limits.upperCents })
    }
    expect(on(payrollTaxRates({ year: 2026, territory: 'guyane_mayotte' })).normalRatePercent).toBe(2.55)
  })

  it('payrollTaxRates: no higher rates overseas (art. 231, 2 bis, second alinéa)', () => {
    for (const territory of ['guadeloupe_martinique_reunion', 'guyane_mayotte'] as const) {
      for (const year of [2019, 2026]) expect(on(payrollTaxRates({ year, territory }))).toMatchObject({ higherRatesApply: false, firstHigherRatePercent: 0, secondHigherRatePercent: 0 })
    }
    expect(on(payrollTaxRates({ year: 2026, territory: 'guadeloupe_martinique_reunion' })).normalRatePercent).toBe(2.95)
  })

  it('payrollTaxLiabilityShare: 90 % deductible, liable above 10 %', () => {
    expect(payrollTaxLiabilityShare({ asOf: '2018-12-31' }).applicable).toBe(false)
    for (const asOf of ['2019-01-01', TODAY]) expect(on(payrollTaxLiabilityShare({ asOf }))).toMatchObject({ deductibleShareMinPercent: 90, nonDeductibleShareAbovePercent: 10 })
  })

  it('payrollTaxReliefRules: 1 200 €, 2 040 €, three quarters', () => {
    expect(payrollTaxReliefRules({ asOf: '2013-12-31' }).applicable).toBe(false)
    for (const asOf of ['2014-01-01', TODAY]) expect(on(payrollTaxReliefRules({ asOf }))).toMatchObject({ franchiseUpToCents: 1_200 * E, decoteUpToCents: 2_040 * E, decoteSharePercent: 75 })
  })

  it('payrollTaxVatGroupShare: 90 % from 2025-02-16', () => {
    expect(payrollTaxVatGroupShare({ asOf: '2025-02-15' }).applicable).toBe(false)
    for (const asOf of ['2025-02-16', TODAY]) expect(on(payrollTaxVatGroupShare({ asOf })).deductibleShareMinPercent).toBe(90)
  })

  it('selfEmployedDividendThreshold: 10 % from 2023-12-28', () => {
    expect(selfEmployedDividendThreshold({ asOf: '2023-12-27' }).applicable).toBe(false)
    for (const asOf of ['2023-12-28', TODAY]) expect(on(selfEmployedDividendThreshold({ asOf })).thresholdPercent).toBe(10)
  })

  it('flatRateExpenseDeductionRules: 10 %', () => {
    expect(flatRateExpenseDeductionRules({ asOf: '2018-12-30' }).applicable).toBe(false)
    expect(on(flatRateExpenseDeductionRules({ asOf: '2018-12-31' })).ratePercent).toBe(10)
    expect(on(flatRateExpenseDeductionRules({ asOf: TODAY }))).toMatchObject({ ratePercent: 10, capCents: 14_555 * E, minimumCents: 509 * E })
  })

  it('dividendAbatementRate: 40 %', () => {
    expect(dividendAbatementRate({ asOf: '2018-12-30' }).applicable).toBe(false)
    for (const asOf of ['2018-12-31', TODAY]) expect(on(dividendAbatementRate({ asOf })).ratePercent).toBe(40)
  })

  it('highIncomeContributionScale: 3 % and 4 %', () => {
    expect(highIncomeContributionScale({ asOf: '2017-12-31' }).applicable).toBe(false)
    const expected = { single: { firstCents: 250_000 * E, secondCents: 500_000 * E }, joint: { firstCents: 500_000 * E, secondCents: 1_000_000 * E }, firstRatePercent: 3, secondRatePercent: 4 }
    for (const asOf of ['2018-01-01', TODAY]) expect(on(highIncomeContributionScale({ asOf }))).toMatchObject(expected)
  })

  it('highIncomeDifferentialRules: from the income of 2025', () => {
    expect(highIncomeDifferentialRules({ incomeYear: 2024 }).applicable).toBe(false)
    const expected = {
      thresholdSingleCents: 250_000 * E, thresholdJointCents: 500_000 * E, ratePercent: 20,
      decoteUpToSingleCents: 330_000 * E, decoteUpToJointCents: 660_000 * E, decoteRatePercent: 82.5,
      perDependantCents: 1_500 * E, jointTaxationCents: 12_500 * E,
    }
    expect(on(highIncomeDifferentialRules({ incomeYear: 2025 }))).toMatchObject({ ...expected, version: 'Cgi224_2025_02_16' })
    expect(on(highIncomeDifferentialRules({ incomeYear: 2026 }))).toMatchObject({ ...expected, version: 'Cgi224_2026_02_21' })
  })

  it('mileageScale: the table mileageAllowance reads', () => {
    expect(mileageScale({ year: 2011 }).applicable).toBe(false)
    expect(on(mileageScale({ year: 2021 })).electricIncreasePercent).toBe(20)
    const r = on(mileageScale({ year: 2025 }))
    expect(r.limitsKm).toEqual({ car: { first: 5000, second: 20000 }, motorcycle: { first: 3000, second: 6000 }, moped: { first: 3000, second: 6000 } })
    expect(r.rows.car[0]).toEqual({ fromCv: null, toCv: 3, firstRate: 0.529, secondRate: 0.316, fixedCents: 1_065 * E, thirdRate: 0.37 })
    expect(r.rows.car[4]!.fromCv).toBe(7)
    const a = on(mileageAllowance({ year: 2025, vehicle: 'car', fiscalPower: 5, distanceKm: 10_000, electric: false }))
    expect(a.rate).toBe(r.rows.car[2]!.secondRate)
    expect(a.fixedCents).toBe(r.rows.car[2]!.fixedCents)
  })
})

describe('company law figures', () => {
  it('legalReserveRates: a twentieth until a tenth', () => {
    expect(legalReserveRates({ asOf: '2000-09-20' }).applicable).toBe(false)
    for (const asOf of ['2000-09-21', '2025-10-01', TODAY]) expect(on(legalReserveRates({ asOf }))).toMatchObject({ profitSharePercent: 5, capitalSharePercent: 10 })
  })

  it('subsidiaryThreshold: more than half', () => {
    expect(subsidiaryThreshold({ asOf: '2015-12-31' }).applicable).toBe(false)
    for (const asOf of ['2016-01-01', TODAY]) expect(on(subsidiaryThreshold({ asOf })).capitalAbovePercent).toBe(50)
  })

  it('sarlStatutesAmendmentRules: quarter, fifth, two thirds, three quarters', () => {
    expect(sarlStatutesAmendmentRules({ asOf: '2014-12-21' }).applicable).toBe(false)
    for (const asOf of ['2014-12-22', '2019-07-21', TODAY]) {
      const r = on(sarlStatutesAmendmentRules({ asOf }))
      expect(r).toMatchObject({ firstCallQuorumPercent: 25, secondCallQuorumPercent: 20, majorityEarlierPercent: 75 })
      expect(r.majority2005Percent).toBeCloseTo(66.6667, 3)
    }
  })
})

describe('form figures', () => {
  it('listing threshold of the 2033-F and 2059-F: 10 %', () => {
    expect(form2033FListingThreshold({ millesime: 2024 }).available).toBe(false)
    for (const millesime of [2025, 2026]) {
      expect(held(form2033FListingThreshold({ millesime })).thresholdPercent).toBe(10)
      expect(held(form2059FListingThreshold({ millesime })).thresholdPercent).toBe(10)
    }
  })

  it('isInstalment2571Rates: the rates of the notice', () => {
    expect(isInstalment2571Rates({ millesime: 2024 }).available).toBe(false)
    for (const millesime of [2025, 2026]) {
      expect(held(isInstalment2571Rates({ millesime }))).toMatchObject({
        normalRatePercent: 6.25, reducedRatePercent: 3.75, patentRatePercent: 2.5, rentalRatePercent: 2.5, rentalExemptUpToCents: 100 * E,
        socialContributionRatePercent: 0.825, exceptionalSharePercent: 98, shippingRatePercent: 12,
      })
    }
  })

  it('cvaeInstalment1329AcRates: additional tax, complementary contribution in 2025, 750 €', () => {
    expect(cvaeInstalment1329AcRates({ millesime: 2024 }).available).toBe(false)
    expect(held(cvaeInstalment1329AcRates({ millesime: 2025 }))).toMatchObject({ additionalTaxPercent: 13.84, complementaryContributionPercent: 47.4, exemptUpToCents: 750 * E })
    expect(held(cvaeInstalment1329AcRates({ millesime: 2026 }))).toMatchObject({ additionalTaxPercent: 9.23, complementaryContributionPercent: null, exemptUpToCents: 750 * E })
  })
})
