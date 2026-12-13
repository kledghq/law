/**
 * Figures of corporate tax, remuneration, group, payroll tax and local taxes
 * that Kledg read back from the rules (its LAW-MISSING notes), read from the
 * Catala that applies them: the first day in force, the day before, and
 * today (2026-12-13).
 */

import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import { corporateTaxInstalmentThresholds, corporateTaxRates, deficitCarryForwardLimits } from '../src/api/impot-societes.js'
import { cfeFirstYearReduction, cfeInstalmentRules, cvaeInstalmentRules, cvaeLiabilityRules, cvaeRateScale } from '../src/api/impots-locaux.js'
import { incomeTaxChargeAccounts, payAccount } from '../src/api/pcg-comptes.js'
import { cfePaymentDeadlines, companyBorneVehicleMinorationAmount, paymentDeadline, vehicleShortRental } from '../src/api/impots-locaux.js'
import { payrollTaxPaymentRules } from '../src/api/derniers.js'
import { payrollTaxAdmittedRatio, payrollTaxAssociationAbatementAmount, payrollTaxVatGroupShare } from '../src/api/paie-autres.js'
import { liasseAdjustmentLine } from '../src/api/formulaires-liasse.js'
import { salesAccountHeading } from '../src/api/formulaires.js'
import { simplifiedRegimeAdjustedCeiling } from '../src/api/ir-regimes.js'
import { selfEmployedContributionRules } from '../src/api/paie-dirigeants.js'
import { csgReductionRules } from '../src/api/paie-cotisations.js'
import { dividendFlatTaxRate } from '../src/api/paie-dirigeants.js'
import { dividendCostShareRates, groupDividendDeductionRate, groupRules, nonProfessionalAssetsTaxRules, patronageReductionImputation, patronageReductionRules, vehicleDepreciationCaps } from '../src/api/is-resultat.js'
import { participationThresholds } from '../src/api/societes-comptes.js'

const TODAY = '2026-12-13'
const E = 100 // one euro in cents

function on<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('corporate tax figures', () => {
  it('corporateTaxInstalmentThresholds: 250 M€ and 95 %, 1 Md€ and 98 %, 84 000 €', () => {
    expect(corporateTaxInstalmentThresholds({ asOf: '2019-12-31' }).applicable).toBe(false)
    for (const asOf of ['2020-01-01', TODAY]) expect(on(corporateTaxInstalmentThresholds({ asOf }))).toMatchObject({ lastInstalmentFromTurnoverCents: 250_000_000 * E, lastInstalmentSharePercent: 95, lastInstalmentHigherShareAboveTurnoverCents: 1_000_000_000 * E, lastInstalmentHigherSharePercent: 98, nonProfitExemptBelowTurnoverCents: 84_000 * E })
  })

  it('deficitCarryForwardLimits: the waivers of art. 39, 1, 9° raise the limit up to 2023-12-30', () => {
    expect(on(deficitCarryForwardLimits({ asOf: '2020-12-31' }))).toMatchObject({ procedureWaiversCount: true, article39WaiversCount: true })
    expect(on(deficitCarryForwardLimits({ asOf: '2023-12-30' }))).toMatchObject({ procedureWaiversCount: true, article39WaiversCount: true })
    expect(on(deficitCarryForwardLimits({ asOf: '2023-12-31' }))).toMatchObject({ procedureWaiversCount: true, article39WaiversCount: false })
    expect(on(deficitCarryForwardLimits({ asOf: TODAY })).article39WaiversCount).toBe(false)
  })

  it('corporateTaxRates: 75 % held by natural persons for the reduced rate', () => {
    expect(on(corporateTaxRates({ asOf: '2023-01-01' })).reducedRateNaturalPersonsShareMinPercent).toBe(75)
    expect(on(corporateTaxRates({ asOf: TODAY })).reducedRateNaturalPersonsShareMinPercent).toBe(75)
  })

  it('patronageReductionRules: 60 %, 40 % above 2 M€, 5 per mille or 20 000 €, declaration above 10 000 €', () => {
    expect(patronageReductionRules({ asOf: '2018-12-30' }).applicable).toBe(false)
    expect(on(patronageReductionRules({ asOf: '2018-12-31' }))).toMatchObject({ ratePercent: 60, secondRatePercent: 60, turnoverCeilingPerMille: 5, amountCeilingCents: 0, declarationProvided: true })
    expect(on(patronageReductionRules({ asOf: '2019-12-31' }))).toMatchObject({ amountCeilingCents: 10_000 * E, secondRatePercent: 60 })
    expect(on(patronageReductionRules({ asOf: '2020-12-30' })).secondRatePercent).toBe(60)
    expect(on(patronageReductionRules({ asOf: '2020-12-31' }))).toMatchObject({ amountCeilingCents: 20_000 * E, secondRatePercent: 40, secondRateFromCents: 2_000_000 * E })
    const today = on(patronageReductionRules({ asOf: TODAY }))
    expect(today).toMatchObject({ ratePercent: 60, secondRatePercent: 40, secondRateFromCents: 2_000_000 * E, turnoverCeilingPerMille: 5, amountCeilingCents: 20_000 * E, declarationProvided: true, declarationAboveCents: 10_000 * E })
    expect(today.sources[0]!.url).toContain('LEGIARTI')
    expect(on(patronageReductionRules({ asOf: '2027-01-01' })).declarationProvided).toBe(false)
  })

  it('vehicleDepreciationCaps: 30 000, 20 300, 18 300 and 9 900 € by CO2 band', () => {
    expect(vehicleDepreciationCaps({ asOf: '2013-12-31', acquiredOn: '2013-01-01', wltp: false }).applicable).toBe(false)
    expect(on(vehicleDepreciationCaps({ asOf: '2014-01-01', acquiredOn: '2013-01-01', wltp: false }))).toMatchObject({ lowEmissionCapCents: null, intermediateCapCents: null, generalCapCents: 18_300 * E, reducedCapCents: 9_900 * E, reducedAboveGrams: 200 })
    expect(on(vehicleDepreciationCaps({ asOf: '2019-12-31', acquiredOn: '2016-06-01', wltp: false }))).toMatchObject({ lowEmissionBelowGrams: 20, intermediateBelowGrams: 60, reducedCapCents: null, reducedAboveGrams: null })
    expect(on(vehicleDepreciationCaps({ asOf: '2019-12-31', acquiredOn: '2019-03-01', wltp: false })).reducedAboveGrams).toBe(140)
    expect(on(vehicleDepreciationCaps({ asOf: TODAY, acquiredOn: '2020-06-01', wltp: true })).reducedAboveGrams).toBe(165)
    expect(on(vehicleDepreciationCaps({ asOf: TODAY, acquiredOn: '2026-03-01', wltp: true }))).toMatchObject({ lowEmissionCapCents: 30_000 * E, lowEmissionBelowGrams: 20, intermediateCapCents: 20_300 * E, intermediateBelowGrams: 50, generalCapCents: 18_300 * E, reducedCapCents: 9_900 * E, reducedAboveGrams: 160 })
    expect(on(vehicleDepreciationCaps({ asOf: TODAY, acquiredOn: '2026-03-01', wltp: false })).reducedAboveGrams).toBe(130)
  })

  it('nonProfessionalAssetsTaxRules: 5 M€, 50 %, more than 50 %, 20 %', () => {
    expect(nonProfessionalAssetsTaxRules({ asOf: '2026-02-20' }).applicable).toBe(false)
    for (const asOf of ['2026-02-21', TODAY]) expect(on(nonProfessionalAssetsTaxRules({ asOf }))).toMatchObject({ firstClosing: '2026-12-31', assetsFromCents: 5_000_000 * E, holdingFromPercent: 50, passiveIncomeAbovePercent: 50, ratePercent: 20 })
  })
})

describe('remuneration figures', () => {
  it('dividendFlatTaxRate: 12,8 %, the option for the scale irrevocable until 2026-02-20', () => {
    expect(dividendFlatTaxRate({ asOf: '2018-12-30' }).applicable).toBe(false)
    expect(on(dividendFlatTaxRate({ asOf: '2018-12-31' }))).toMatchObject({ ratePercent: 12.8, scaleOptionIrrevocable: true })
    expect(on(dividendFlatTaxRate({ asOf: '2026-02-20' })).scaleOptionIrrevocable).toBe(true)
    expect(on(dividendFlatTaxRate({ asOf: TODAY }))).toMatchObject({ ratePercent: 12.8, scaleOptionIrrevocable: false })
  })

  it('csgReductionRules: 1,75 % up to four ceilings', () => {
    expect(csgReductionRules({ asOf: '2018-08-31' }).applicable).toBe(false)
    for (const asOf of ['2018-09-01', '2020-12-16', TODAY]) expect(on(csgReductionRules({ asOf }))).toMatchObject({ ratePercent: 1.75, ceilingMultiple: 4 })
  })
})

describe('local taxes figures', () => {
  it('cfeInstalmentRules: 31 May, 15 June from 2019, balance from 1 December', () => {
    expect(cfeInstalmentRules({ year: 2010 }).applicable).toBe(false)
    expect(on(cfeInstalmentRules({ year: 2011 }))).toMatchObject({ instalmentPayableFrom: '2011-05-31', instalmentDueOn: null, balancePayableFrom: '2011-12-01' })
    expect(on(cfeInstalmentRules({ year: 2018 })).instalmentDueOn).toBeNull()
    expect(on(cfeInstalmentRules({ year: 2019 })).instalmentDueOn).toBe('2019-06-15')
    expect(on(cfeInstalmentRules({ year: 2026 }))).toMatchObject({ sharePercent: 50, thresholdCents: 3_000 * E, instalmentPayableFrom: '2026-05-31', instalmentDueOn: '2026-06-15', balancePayableFrom: '2026-12-01' })
  })

  it('cfeFirstYearReduction: half the base the year after the creation', () => {
    expect(cfeFirstYearReduction({ year: 2011 }).applicable).toBe(false)
    for (const year of [2012, 2025, 2026]) expect(on(cfeFirstYearReduction({ year })).reductionPercent).toBe(50)
  })

  it('cvaeLiabilityRules: above 152 500 €, last year 2029', () => {
    expect(cvaeLiabilityRules({ year: 2013 }).applicable).toBe(false)
    for (const year of [2014, 2026, 2029]) expect(on(cvaeLiabilityRules({ year }))).toMatchObject({ liableAboveTurnoverCents: 152_500 * E, lastYear: 2029 })
    expect(cvaeLiabilityRules({ year: 2030 }).applicable).toBe(false)
  })

  it('cvaeInstalmentRules: above 3 000 € then 1 500 €, 50 % on 15 June and 15 September', () => {
    expect(cvaeInstalmentRules({ year: 2013 }).applicable).toBe(false)
    expect(on(cvaeInstalmentRules({ year: 2020 })).thresholdCents).toBe(3_000 * E)
    expect(on(cvaeInstalmentRules({ year: 2021 })).thresholdCents).toBe(1_500 * E)
    expect(on(cvaeInstalmentRules({ year: 2026 }))).toMatchObject({ thresholdCents: 1_500 * E, sharePercent: 50, firstDueOn: '2026-06-15', secondDueOn: '2026-09-15', settlementDueOn: '2027-05-04' })
    expect(cvaeInstalmentRules({ year: 2030 }).applicable).toBe(false)
  })

  it('cvaeRateScale: the maximum rate from 50 M€', () => {
    const r = on(cvaeRateScale({ year: 2026 }))
    expect(r.maximumRateFromCents).toBe(50_000_000 * E)
    expect(r.maximumRatePercent).toBe(r.bands[4]!.startPercent)
  })
})

describe('group figures', () => {
  it('participationThresholds: from 10 % to 50 % of the capital', () => {
    expect(participationThresholds({ asOf: '2015-12-31' }).applicable).toBe(false)
    for (const asOf of ['2016-01-01', TODAY]) expect(on(participationThresholds({ asOf }))).toMatchObject({ capitalFromPercent: 10, capitalUpToPercent: 50 })
  })

  it('dividendCostShareRates: 5 %, 1 % within a group from 2016, more than one exercice from 2023-12-31', () => {
    expect(dividendCostShareRates({ asOf: '2010-12-31' }).applicable).toBe(false)
    expect(on(dividendCostShareRates({ asOf: '2015-12-31' }))).toMatchObject({ ratePercent: 5, reducedRateProvided: false, reducedRatePercent: 5, moreThanOneExerciceRequired: false })
    expect(on(dividendCostShareRates({ asOf: '2016-01-01' }))).toMatchObject({ reducedRateProvided: true, reducedRatePercent: 1, moreThanOneExerciceRequired: false })
    expect(on(dividendCostShareRates({ asOf: '2023-12-30' })).moreThanOneExerciceRequired).toBe(false)
    expect(on(dividendCostShareRates({ asOf: '2023-12-31' })).moreThanOneExerciceRequired).toBe(true)
    expect(on(dividendCostShareRates({ asOf: TODAY }))).toMatchObject({ ratePercent: 5, reducedRatePercent: 1, moreThanOneExerciceRequired: true })
  })

  it('groupRules: 95 %, five exercices, twelve months, one exception per option', () => {
    expect(groupRules({ asOf: '2013-12-31' }).applicable).toBe(false)
    for (const asOf of ['2014-01-01', TODAY]) expect(on(groupRules({ asOf }))).toMatchObject({ holdingThresholdPercent: 95, optionExercices: 5, exerciceMonths: 12, otherLengthExercicesPerOption: 1 })
  })

  it('groupDividendDeductionRate: 100 % until 2018, 99 % since 2019', () => {
    expect(groupDividendDeductionRate({ asOf: '2013-12-31' }).applicable).toBe(false)
    expect(on(groupDividendDeductionRate({ asOf: '2014-01-01' })).deductedPercent).toBe(100)
    expect(on(groupDividendDeductionRate({ asOf: '2018-12-31' })).deductedPercent).toBe(100)
    expect(on(groupDividendDeductionRate({ asOf: '2019-01-01' })).deductedPercent).toBe(99)
    expect(on(groupDividendDeductionRate({ asOf: TODAY })).deductedPercent).toBe(99)
  })
})

describe('payroll tax figures', () => {
  it('payrollTaxVatGroupShare: in force from 16 February 2025', () => {
    expect(payrollTaxVatGroupShare({ asOf: '2025-02-15' }).applicable).toBe(false)
    for (const asOf of ['2025-02-16', TODAY, '2027-01-01']) expect(on(payrollTaxVatGroupShare({ asOf }))).toMatchObject({ deductibleShareMinPercent: 90, inForceFrom: '2025-02-16' })
  })

  it('payrollTaxAssociationAbatementAmount: the abatement of the year', () => {
    expect(payrollTaxAssociationAbatementAmount({ year: 2017 }).applicable).toBe(false)
    expect(on(payrollTaxAssociationAbatementAmount({ year: 2018 })).abatementCents).toBe(20_507 * E)
    expect(on(payrollTaxAssociationAbatementAmount({ year: 2026 })).abatementCents).toBe(24_256 * E)
    expect(payrollTaxAssociationAbatementAmount({ year: 2027 }).applicable).toBe(false)
  })

  it('payrollTaxPaymentRules: 4 000 € and 10 000 €, fifteen days, 15 January, sixty days, six months', () => {
    expect(payrollTaxPaymentRules({ asOf: '2012-12-31' }).applicable).toBe(false)
    for (const asOf of ['2013-01-01', TODAY]) expect(on(payrollTaxPaymentRules({ asOf }))).toMatchObject({ quarterlyFromCents: 4_000 * E, monthlyAboveCents: 10_000 * E, paymentWithinDays: 15, annualReturnDay: 15, annualReturnMonth: 1, transferOrEndDays: 60, deathMonths: 6 })
  })
})

describe('PCG accounts', () => {
  it('incomeTaxChargeAccounts: 695 France and abroad, 696, 6981 and 6989, 699', () => {
    const r = incomeTaxChargeAccounts()
    expect([r.tax.number, r.distributionSupplement.number, r.taxGroup.number, r.taxGroupCharges.number, r.taxGroupIncome.number, r.carryBack.number]).toEqual(['695', '696', '698', '6981', '6989', '699'])
    expect(r.distributionSupplement.label).toBe("Suppléments d'impôt sur les sociétés liés aux distributions")
    expect(r.priorYearSubdivisions).toBe(true)
  })

  it('payAccount: 641 for a company, 644 by choice for a sole trader', () => {
    expect(payAccount({ soleTrader: false, exploitantWork: true, useAccount644: true }).account.number).toBe('641')
    expect(payAccount({ soleTrader: true, exploitantWork: true, useAccount644: true })).toMatchObject({ account: { number: '644' }, disclose: true })
    expect(payAccount({ soleTrader: true, exploitantWork: true }).account.number).toBe('641')
    expect(payAccount({ soleTrader: false, exploitantWork: false }).reimbursements.number).toBe('649')
  })
})

describe('payment deadlines', () => {
  it('paymentDeadline: moved past weekends and public holidays from 2004', () => {
    expect(paymentDeadline({ dueOn: '2025-12-15' })).toMatchObject({ dueOn: '2025-12-15', moved: false })
    expect(paymentDeadline({ dueOn: '2024-12-15' })).toMatchObject({ dueOn: '2024-12-16', moved: true })
    expect(paymentDeadline({ dueOn: '2027-05-15' }).dueOn).toBe('2027-05-18')
    expect(paymentDeadline({ dueOn: '2003-12-14' })).toMatchObject({ dueOn: '2003-12-14', moved: false })
  })

  it('cfePaymentDeadlines: 45 days after the roll, the 15th after the instalment', () => {
    expect(on(cfePaymentDeadlines({ year: 2026, rollIssuedOn: '2026-10-31' }))).toMatchObject({ balanceDueOn: '2026-12-15', instalmentDueOn: '2026-06-15', daysAfterRollIssued: 45 })
    expect(on(cfePaymentDeadlines({ year: 2024, rollIssuedOn: '2024-10-31' })).balanceDueOn).toBe('2024-12-16')
    expect(on(cfePaymentDeadlines({ year: 2026, rollIssuedOn: '2026-07-01' })).balanceDueOn).toBe('2026-09-14')
    expect(cfePaymentDeadlines({ year: 2010, rollIssuedOn: '2010-10-31' }).applicable).toBe(false)
  })
})

describe('self-employed figures', () => {
  it('selfEmployedContributionRules: 2025 reform of the health rate and the single base', () => {
    expect(on(selfEmployedContributionRules({ asOf: '2025-01-01' }))).toMatchObject({
      health: { baseRatePercent: 8.5, rateAboveThresholdPercent: 6.5, thresholdCeilings: 3, minimumBaseCeilingPercent: 0 },
      csgAbatement: { ratePercent: 26, floorCeilingPercent: 1.76, capCeilingPercent: 130 },
      training: { otherPercent: 0.25, collaboratingSpousePercent: 0.34, craftPercent: 0.29 },
    })
    expect(on(selfEmployedContributionRules({ asOf: '2024-12-31' }))).toMatchObject({
      health: { baseRatePercent: 7.2, thresholdCeilings: 5, minimumBaseCeilingPercent: 40 },
      csgAbatement: null,
    })
    expect(on(selfEmployedContributionRules({ asOf: '2018-01-01' })).training).toBeNull()
    expect(selfEmployedContributionRules({ asOf: '2017-12-31' }).applicable).toBe(false)
  })
})

describe('vehicle figures', () => {
  it('vehicleShortRental: one calendar month or thirty consecutive days', () => {
    expect(on(vehicleShortRental({ from: '2026-01-01', to: '2026-01-31' }))).toMatchObject({ shortRental: true, withinCalendarMonth: true, days: 31, maxConsecutiveDays: 30 })
    expect(on(vehicleShortRental({ from: '2026-03-15', to: '2026-04-13' }))).toMatchObject({ shortRental: true, withinCalendarMonth: false, days: 30 })
    expect(on(vehicleShortRental({ from: '2026-03-15', to: '2026-04-14' })).shortRental).toBe(false)
    expect(vehicleShortRental({ from: '2021-12-01', to: '2021-12-02' }).applicable).toBe(false)
  })

  it('companyBorneVehicleMinorationAmount: 15 000 € from 2022', () => {
    expect(on(companyBorneVehicleMinorationAmount({ asOf: TODAY })).minorationCents).toBe(15_000 * E)
    expect(companyBorneVehicleMinorationAmount({ asOf: '2021-12-31' }).applicable).toBe(false)
  })
})

describe('régime simplifié', () => {
  it('simplifiedRegimeAdjustedCeiling: days of activity in the reference year, from 2027', () => {
    expect(on(simplifiedRegimeAdjustedCeiling({ asOf: '2028-01-01', year: 2027, start: '2027-07-01', ceilingCents: 254_000 * E }))).toMatchObject({ adjustmentProvided: true, ceilingCents: 12_804_384 })
    expect(on(simplifiedRegimeAdjustedCeiling({ asOf: '2028-01-01', year: 2027, ceilingCents: 30_000_000_000 * E })).ceilingCents).toBe(30_000_000_000 * E)
    expect(on(simplifiedRegimeAdjustedCeiling({ asOf: '2026-12-31', year: 2026, start: '2026-07-01', ceilingCents: 254_000 * E }))).toMatchObject({ adjustmentProvided: false, ceilingCents: 254_000 * E })
  })
})

describe('mécénat imputation', () => {
  it('patronageReductionImputation: within the tax, excess carried five exercices, oldest first', () => {
    expect(on(patronageReductionImputation({ asOf: '2026-12-31', taxCents: 3_000 * E, reductionCents: 5_000 * E }))).toMatchObject({ carryForwardExercices: 5, imputedCents: 3_000 * E, taxLeftCents: 0, excessCents: 2_000 * E, lostCents: 0 })
    const r = on(patronageReductionImputation({ asOf: '2026-12-31', taxCents: 10_000 * E, reductionCents: 6_000 * E, carriedForwardCents: [3_000 * E, 0, 2_000 * E, 0, 1_000 * E] }))
    expect(r.imputedCarriedForwardCents).toEqual([3_000 * E, 0, 1_000 * E, 0, 0])
    expect(on(patronageReductionImputation({ asOf: '2026-12-31', taxCents: 30_000_000_000 * E, reductionCents: 25_000_000_000 * E, carriedForwardCents: [10_000_000_000 * E] })).lostCents).toBe(5_000_000_000 * E)
    expect(patronageReductionImputation({ asOf: '2003-08-30', taxCents: 0, reductionCents: 0 }).applicable).toBe(false)
  })
})

describe('liasse long-term gains', () => {
  it('liasseAdjustmentLine: 0 % long-term gains, losses and their 12 % share', () => {
    for (const millesime of [2025, 2026]) {
      expect(liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment: 'longTermGainZeroRate' })).toMatchObject({ line: '350', dont: null, addBack: false })
      expect(liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment: 'longTermLossZeroRate' })).toMatchObject({ line: '330', addBack: true })
      expect(liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment: 'longTermGainCostShare' })).toMatchObject({ line: '330', dont: null, addBack: true })
      expect(liasseAdjustmentLine({ millesime, regime: 'normal', adjustment: 'longTermGainZeroRate' })).toMatchObject({ line: 'WH', dont: null, addBack: false })
      expect(liasseAdjustmentLine({ millesime, regime: 'normal', adjustment: 'longTermLossZeroRate' })).toMatchObject({ line: 'ZN', addBack: true })
      expect(liasseAdjustmentLine({ millesime, regime: 'normal', adjustment: 'longTermGainCostShare' })).toMatchObject({ line: 'WQ', dont: 'M8', addBack: true })
    }
  })
})

describe('sales headings', () => {
  it('salesAccountHeading: goods, services and goods resold from the 70 accounts', () => {
    const h = (account: string, suppliesLabourAndMaterials?: boolean) => {
      const r = salesAccountHeading({ millesime: 2026, account, suppliesLabourAndMaterials })
      if (!r.available) throw new Error('not held')
      return r.heading
    }
    expect(h('7011')).toBe('goods')
    expect(h('703')).toBe('goods')
    expect(h('704', true)).toBe('goods')
    expect(h('704')).toBe('services')
    expect(h('706')).toBe('services')
    expect(h('7085')).toBe('services')
    expect(h('707')).toBe('goods_resold')
    expect(h('7096')).toBe('services')
    expect(h('7097')).toBe('goods_resold')
    expect(h('709')).toBeNull()
    expect(h('758')).toBeNull()
    expect(salesAccountHeading({ millesime: 2025, account: '706' }).available).toBe(false)
  })
})

describe('payroll tax rapport (doctrine)', () => {
  it('payrollTaxAdmittedRatio: truncated, then the scale between 10 % and 20 %', () => {
    expect(on(payrollTaxAdmittedRatio({ asOf: TODAY, totalReceiptsCents: 1_000 * E, nonDeductibleReceiptsCents: 827 * E }))).toMatchObject({ truncatedPercent: 82, scaleApplies: false, payShareKeptPercent: 82 })
    expect(on(payrollTaxAdmittedRatio({ asOf: TODAY, totalReceiptsCents: 1_000 * E, nonDeductibleReceiptsCents: 137 * E }))).toMatchObject({ truncatedPercent: 13, scaleApplies: true, payShareKeptPercent: 6 })
    expect(on(payrollTaxAdmittedRatio({ asOf: TODAY, totalReceiptsCents: 30_000_000_000 * E, nonDeductibleReceiptsCents: 3_150_000_000 * E })).payShareKeptPercent).toBe(0)
    expect(payrollTaxAdmittedRatio({ asOf: '2025-02-04', totalReceiptsCents: 1_000 * E, nonDeductibleReceiptsCents: 137 * E }).applicable).toBe(false)
  })
})
