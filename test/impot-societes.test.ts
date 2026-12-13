import { describe, expect, it } from 'vitest'
import { carryBack, carryBackClaimRefund, carryBackClaimUse, corporateTaxInstalment, corporateTaxReturnDue, publicHolidays, instalmentExemption, lastInstalmentMinimum, deficitCarryForward, socialContribution, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => n * 100

describe('deficitCarryForward', () => {
  it('has no rule before 2013-01-01', () => {
    expect(deficitCarryForward({ asOf: '2012-12-31', taxResultCents: 0, openingDeficitsCents: 0 }).applicable).toBe(false)
  })

  it('answers for the versions of 2013 to 2020 (1 M€ plus 50 %, art. 39 waivers from 2020-04-26)', () => {
    const first = applied(deficitCarryForward({ asOf: '2013-01-01', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000), procedureWaiversCents: eur(400_000), article39WaiversCents: eur(200_000) }))
    expect(first).toMatchObject({ version: 'Cgi209_2013_01_01', limitCents: eur(1_400_000), capCents: eur(2_200_000) })
    expect(first.sources[0].url).toContain('LEGIARTI000026947313')
    expect(applied(deficitCarryForward({ asOf: '2019-12-31', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000) }))).toMatchObject({ version: 'Cgi209_2019_01_01', capCents: eur(2_000_000), closingDeficitsCents: eur(3_000_000) })
    expect(applied(deficitCarryForward({ asOf: '2020-04-25', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_000_000))
    expect(applied(deficitCarryForward({ asOf: '2020-04-26', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_200_000))
    expect(applied(deficitCarryForward({ asOf: '2020-12-30', taxResultCents: 2 ** 33, openingDeficitsCents: eur(100_000_000) })).capCents).toBe(4_344_967_296)
    expect(applied(deficitCarryForward({ asOf: '2026-12-13', taxResultCents: 0, openingDeficitsCents: 0 })).version).toBe('Cgi209_2023_12_31')
  })

  it('caps the deduction at 1 M€ plus 50 % above', () => {
    const r = applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000) }))
    expect(r).toMatchObject({ capCents: eur(2_000_000), imputedCents: eur(2_000_000), taxableProfitCents: eur(1_000_000), closingDeficitsCents: eur(3_000_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000048847486')
  })

  it('raises the limit by debt waivers, those of art. 39 until 2023 only', () => {
    expect(applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: eur(3_000_000), openingDeficitsCents: eur(5_000_000), procedureWaiversCents: eur(400_000) })).capCents).toBe(eur(2_200_000))
    expect(applied(deficitCarryForward({ asOf: '2023-06-30', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_200_000))
    expect(applied(deficitCarryForward({ asOf: '2024-06-30', taxResultCents: eur(3_000_000), openingDeficitsCents: 0, article39WaiversCents: eur(200_000) })).limitCents).toBe(eur(1_000_000))
  })

  it('adds a loss to the deficits carried forward', () => {
    expect(applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: -eur(120_000), openingDeficitsCents: eur(50_000) }))).toMatchObject({ imputedCents: 0, createdCents: eur(120_000), closingDeficitsCents: eur(170_000) })
  })

  it('handles amounts above 2^31 cents', () => {
    const r = applied(deficitCarryForward({ asOf: '2025-12-31', taxResultCents: 2 ** 33, openingDeficitsCents: eur(100_000_000) }))
    expect(r.capCents).toBe(4_344_967_296)
    expect(r.taxableProfitCents).toBe(4_244_967_296)
  })
})

describe('socialContribution', () => {
  const base = { asOf: '2025-12-31', length: { months: 12 }, capitalFullyPaidUp: true, heldByNaturalPersons75: false }
  it('charges 3,3 % above the allowance, rounded to the euro', () => {
    const r = applied(socialContribution({ ...base, corporateTaxCents: eur(2_000_000), turnoverCents: eur(50_000_000) }))
    expect(r).toMatchObject({ exempt: false, baseCents: eur(1_237_000), contributionCents: eur(40_821) })
  })
  it('exempts small companies held by natural persons', () => {
    expect(applied(socialContribution({ ...base, heldByNaturalPersons75: true, corporateTaxCents: eur(2_000_000), turnoverCents: eur(7_000_000) })).contributionCents).toBe(0)
  })
  it('prorates the allowance and annualizes the turnover', () => {
    const r = applied(socialContribution({ ...base, asOf: '2025-06-30', length: { months: 6 }, heldByNaturalPersons75: true, corporateTaxCents: eur(1_000_000), turnoverCents: eur(4_000_000) }))
    expect(r).toMatchObject({ turnoverTwelveMonthsCents: eur(8_000_000), exempt: false, allowanceCents: eur(381_500), contributionCents: eur(20_411) })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(socialContribution({ ...base, corporateTaxCents: 2 ** 34, turnoverCents: eur(1_000_000_000) })).contributionCents).toBe(eur(5_644_178))
  })
})

describe('carryBack', () => {
  it('caps at 1 M€ and the declared profit', () => {
    expect(applied(carryBack({ asOf: '2025-12-31', deficitCents: eur(2_500_000), previousProfitCents: eur(3_000_000) }))).toMatchObject({ limitCents: eur(1_000_000), carriedBackCents: eur(1_000_000), carriedForwardCents: eur(1_500_000) })
  })
  it('keeps to the undistributed, non-excluded profit and the option amount', () => {
    expect(applied(carryBack({ asOf: '2024-06-30', deficitCents: eur(500_000), previousProfitCents: eur(800_000), distributedCents: eur(600_000) })).carriedBackCents).toBe(eur(200_000))
    expect(applied(carryBack({ asOf: '2026-12-31', deficitCents: eur(500_000), optionCents: eur(100_000), previousProfitCents: eur(800_000), excludedCents: eur(50_000) }))).toMatchObject({ limitCents: eur(750_000), carriedBackCents: eur(100_000) })
  })
  it('is excluded in a merger year, and not held before 2013-06-07', () => {
    expect(applied(carryBack({ asOf: '2026-12-31', deficitCents: eur(500_000), previousProfitCents: eur(800_000), optionExcluded: true })).carriedBackCents).toBe(0)
    expect(carryBack({ asOf: '2013-06-06', deficitCents: 1, previousProfitCents: 1 }).applicable).toBe(false)
    const r = applied(carryBack({ asOf: '2016-12-31', deficitCents: eur(500_000), previousProfitCents: eur(800_000) }))
    expect(r).toMatchObject({ carriedBackCents: eur(500_000), version: 'Cgi220quinquies2014_05_30' })
    expect(r.sources[0].url).toContain('LEGIARTI000029041994')
  })
  it('takes off only the undistributed part of the profit whose tax was paid with credits, as form 2039', () => {
    // 200 000 € of profit, 50 000 € distributed, 30 000 € paid with credits: 30 000 x 150 000 / 200 000 = 22 500 €
    const r = applied(carryBack({ asOf: '2026-12-31', deficitCents: eur(500_000), previousProfitCents: eur(200_000), distributedCents: eur(50_000), creditPaidProfitCents: eur(30_000) }))
    expect(r).toMatchObject({ creditPaidProfitExcludedCents: eur(22_500), limitCents: eur(127_500), carriedBackCents: eur(127_500) })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(carryBack({ asOf: '2025-12-31', deficitCents: 2 ** 33, previousProfitCents: 2 ** 33 })).carriedForwardCents).toBe(2 ** 33 - eur(1_000_000))
  })
})

describe('carryBack claim', () => {
  it('pays the IS of the exercices closed in the five following years', () => {
    const r = applied(carryBackClaimUse({ asOf: '2024-12-31', availableCents: eur(50_000), exerciceClosing: '2025-12-31', taxDueCents: eur(30_000) }))
    expect(r).toMatchObject({ firstClosing: '2025-01-01', lastClosing: '2029-12-31', usable: true, usedCents: eur(30_000), remainingCents: eur(20_000) })
    expect(applied(carryBackClaimUse({ asOf: '2024-12-31', availableCents: eur(50_000), exerciceClosing: '2030-01-01', taxDueCents: eur(30_000) }))).toMatchObject({ usable: false, usedCents: 0, remainingCents: eur(50_000) })
    expect(carryBackClaimUse({ asOf: '2013-06-06', availableCents: 1, exerciceClosing: '2014-12-31', taxDueCents: 1 }).applicable).toBe(false)
  })
  it('refunds the unused part after five years, early on a procedure', () => {
    const at = (requestOn: string, more = {}) => applied(carryBackClaimRefund({ asOf: '2020-12-31', claimCents: eur(100_000), usedCents: eur(40_000), requestOn, ...more }))
    expect(at('2025-12-31')).toMatchObject({ term: '2025-12-31', unusedCents: eur(60_000), refundableAtTerm: false, refundableCents: 0 })
    expect(at('2026-01-01')).toMatchObject({ refundableAtTerm: true, refundableCents: eur(60_000) })
    expect(at('2023-06-30', { procedureOpen: true })).toMatchObject({ earlyRefundPossible: true, refundableCents: eur(60_000) })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(carryBackClaimUse({ asOf: '2024-12-31', availableCents: 2 ** 33, exerciceClosing: '2026-12-31', taxDueCents: 2 ** 32 })).remainingCents).toBe(2 ** 32)
  })
})

describe('IS acomptes', () => {
  it('is a quarter of the reference IS, rounded to the euro', () => {
    expect(applied(corporateTaxInstalment({ asOf: '2026-03-15', referenceProfitCents: eur(100_000), length: { months: 12 }, reducedRate: true }))).toMatchObject({ referenceTaxCents: eur(20_750), exempt: false, instalmentCents: eur(5_188) })
  })
  it('gives the 3 000 € of ann. III art. 359, 3 as a value', () => {
    const on = (asOf: string) => corporateTaxInstalment({ asOf, referenceProfitCents: 0, length: { months: 12 }, reducedRate: false })
    expect(applied(on('2026-12-13')).exemptionThresholdCents).toBe(300_000)
    // The function answers from 2023-01-01, the first version of art. 219 held (art. 359 itself from 2007).
    expect(applied(on('2023-01-01')).exemptionThresholdCents).toBe(300_000)
    expect(on('2022-12-31').applicable).toBe(false)
  })
  it('is not due at 3 000 € of reference IS or less', () => {
    expect(applied(corporateTaxInstalment({ asOf: '2026-06-15', referenceProfitCents: eur(20_000), length: { months: 12 }, reducedRate: true }))).toMatchObject({ exempt: true, instalmentCents: 0 })
  })
  it('brings a long exercice to twelve months, above 2^31 cents too', () => {
    expect(applied(corporateTaxInstalment({ asOf: '2026-09-15', referenceProfitCents: eur(150_000), length: { months: 18 }, reducedRate: false })).instalmentCents).toBe(eur(6_250))
    expect(applied(corporateTaxInstalment({ asOf: '2026-12-15', referenceProfitCents: 2 ** 35, length: { months: 12 }, reducedRate: false })).instalmentCents).toBe(eur(21_474_837))
  })
  it('sets the last acompte of large companies', () => {
    expect(applied(lastInstalmentMinimum({ asOf: '2026-12-15', turnoverTwelveMonthsCents: eur(500_000_000), estimatedTaxCents: eur(40_000_000), paidCents: eur(27_000_000) }))).toMatchObject({ percent: 95, minimumCents: eur(11_000_000) })
  })
  it('exempts small non-profits and first exercices', () => {
    expect(applied(instalmentExemption({ asOf: '2026-03-15', nonProfit: true, lastTurnoverCents: eur(50_000) })).exempt).toBe(true)
    expect(applied(instalmentExemption({ asOf: '2026-03-15', firstExercice: true })).exempt).toBe(true)
    expect(applied(instalmentExemption({ asOf: '2026-03-15' })).exempt).toBe(false)
  })
})

describe('corporateTaxReturnDue and publicHolidays', () => {
  it('gives the second working day after 1 May for a calendar year', () => {
    expect(applied(corporateTaxReturnDue('2025-12-31')).dueDate).toBe('2026-05-05')
    expect(applied(corporateTaxReturnDue('2027-12-31')).dueDate).toBe('2028-05-03')
  })
  it('answers for the versions of 223 in force from 2009', () => {
    expect(applied(corporateTaxReturnDue('2014-12-31'))).toMatchObject({ dueDate: '2015-05-05', version: 'Cgi223_2009_01_01' })
    expect(applied(corporateTaxReturnDue('2016-12-31'))).toMatchObject({ dueDate: '2017-05-03', version: 'Cgi223_2015_06_20' })
    expect(applied(corporateTaxReturnDue('2016-12-31')).sources[0].url).toContain('LEGIARTI000030752113')
    expect(applied(corporateTaxReturnDue('2017-01-31'))).toMatchObject({ dueDate: '2017-04-30', version: 'Cgi223_2015_06_20' })
    expect(applied(corporateTaxReturnDue('2008-12-31'))).toMatchObject({ dueDate: '2009-03-31', version: 'Cgi223_1999_03_31' })
  })
  it('gives three months after the closing otherwise, month ends kept', () => {
    expect(applied(corporateTaxReturnDue('2026-09-30')).dueDate).toBe('2026-12-31')
    expect(applied(corporateTaxReturnDue('2026-02-15')).dueDate).toBe('2026-05-15')
  })
  it('lists the eleven holidays', () => {
    const r = applied(publicHolidays(2026))
    expect(r.easter).toBe('2026-04-05')
    expect(r.holidays).toEqual(['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-08', '2026-05-14', '2026-05-25', '2026-07-14', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25'])
  })
})
