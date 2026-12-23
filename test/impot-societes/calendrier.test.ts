import { describe, expect, it } from 'vitest'
import { corporateTaxBalanceDue, corporateTaxInstalmentDates, corporateTaxInstalmentReference, corporateTaxSettlement, firstCorporateTaxPeriod, reducedRateCapitalConditions, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('corporateTaxInstalmentDates', () => {
  it('gives the four quarterly days of a calendar exercice', () => {
    const r = applied(corporateTaxInstalmentDates({ previousClosing: '2025-12-31', closing: '2026-12-31' }))
    expect(r).toMatchObject({ asOf: '2026-01-01', firstDue: '2026-03-15', count: 4, dueDates: ['2026-03-15', '2026-06-15', '2026-09-15', '2026-12-15'] })
    expect(r.sources[0].url).toContain('LEGIARTI000006299585')
  })

  it('follows the table of art. 360 bis at its bounds (19th and 20th)', () => {
    expect(applied(corporateTaxInstalmentDates({ previousClosing: '2026-02-19', closing: '2027-02-19' })).dueDates).toEqual(['2026-03-15', '2026-06-15', '2026-09-15', '2026-12-15'])
    expect(applied(corporateTaxInstalmentDates({ previousClosing: '2026-02-20', closing: '2027-02-20' })).dueDates).toEqual(['2026-06-15', '2026-09-15', '2026-12-15', '2027-03-15'])
    expect(applied(corporateTaxInstalmentDates({ previousClosing: '2025-11-20', closing: '2026-11-20' })).firstDue).toBe('2026-03-15')
  })

  it('counts the quarterly days within a short or long exercice (BOI-IS-DECLA-20-10 § 70)', () => {
    expect(applied(corporateTaxInstalmentDates({ previousClosing: '2026-02-28', closing: '2026-11-30' })).dueDates).toEqual(['2026-06-15', '2026-09-15', '2026-12-15'])
    const long = applied(corporateTaxInstalmentDates({ previousClosing: '2026-01-31', closing: '2027-12-31' }))
    expect(long.count).toBe(8)
    expect(long.dueDates.at(-1)).toBe('2027-12-15')
  })

  it('has no rule before 2005', () => {
    expect(corporateTaxInstalmentDates({ previousClosing: '2003-12-31', closing: '2004-12-31' }).applicable).toBe(false)
  })
})

describe('corporateTaxBalanceDue', () => {
  it('is 15 May after a closing on 31 December, the 15th of the fourth month otherwise', () => {
    expect(applied(corporateTaxBalanceDue('2026-12-31')).dueDate).toBe('2027-05-15')
    expect(applied(corporateTaxBalanceDue('2026-06-30')).dueDate).toBe('2026-10-15')
    expect(applied(corporateTaxBalanceDue('2026-03-31')).dueDate).toBe('2026-07-15')
  })

  it('has no rule before 2020', () => {
    expect(corporateTaxBalanceDue('2019-12-31').applicable).toBe(false)
  })
})

describe('corporateTaxSettlement', () => {
  it('asks the balance, or refunds the excess within thirty days', () => {
    expect(applied(corporateTaxSettlement({ closing: '2026-12-31', taxDueCents: 1_200_000, instalmentsPaidCents: 900_000, filedOn: '2027-05-15' }))).toMatchObject({ balanceCents: 300_000, refundCents: 0 })
    expect(applied(corporateTaxSettlement({ closing: '2026-12-31', taxDueCents: 0, instalmentsPaidCents: 900_000, otherDirectTaxesDueCents: 100_000, filedOn: '2027-05-15' }))).toMatchObject({ balanceCents: 0, refundCents: 800_000, refundBy: '2027-06-14' })
  })

  it('handles amounts above 2^31 cents', () => {
    expect(applied(corporateTaxSettlement({ closing: '2026-12-31', taxDueCents: 3_000_000_000, instalmentsPaidCents: 2_500_000_001, filedOn: '2027-05-15' })).balanceCents).toBe(499_999_999)
  })
})

describe('corporateTaxInstalmentReference', () => {
  it('uses the exercice before the last until the return of the last is due, then regularises', () => {
    expect(applied(corporateTaxInstalmentReference({ dueDate: '2026-03-15', lastClosing: '2025-12-31', lastReturnDue: '2026-05-05' }))).toMatchObject({ lastClosedExerciceUsed: false, regularisedWithNext: true })
    expect(applied(corporateTaxInstalmentReference({ dueDate: '2026-06-15', lastClosing: '2025-12-31', lastReturnDue: '2026-05-05' }))).toMatchObject({ lastClosedExerciceUsed: true, regularisedWithNext: false })
  })
})

describe('reducedRateCapitalConditions', () => {
  const base = { asOf: '2026-12-31', uncalledCapitalCents: 0, calledUnpaidCapitalCents: 0 }
  it('counts natural persons directly and through a qualifying company', () => {
    const r = applied(reducedRateCapitalConditions({ ...base, naturalPersonsShare: 0.2, corporateShareholders: [{ share: 0.6, turnoverConditionMet: true, capitalFullyPaidUp: true, naturalPersonsShare: 0.8 }] }))
    expect(r).toMatchObject({ capitalFullyPaidUp: true, naturalPersonsShare: 0.8, heldByNaturalPersons75: true })
    expect(applied(reducedRateCapitalConditions({ ...base, naturalPersonsShare: 0.2, corporateShareholders: [{ share: 0.6, turnoverConditionMet: true, capitalFullyPaidUp: true, naturalPersonsShare: 0.74 }] })).heldByNaturalPersons75).toBe(false)
  })

  it('sets venture capital aside and needs the capital fully paid up', () => {
    expect(applied(reducedRateCapitalConditions({ ...base, naturalPersonsShare: 0.6, ventureCapitalShare: 0.2 })).heldByNaturalPersons75).toBe(true)
    expect(applied(reducedRateCapitalConditions({ ...base, uncalledCapitalCents: 2_500_000_000, naturalPersonsShare: 1 })).capitalFullyPaidUp).toBe(false)
  })

  it('has no rule before 2023', () => {
    expect(reducedRateCapitalConditions({ ...base, asOf: '2022-12-31', naturalPersonsShare: 1 }).applicable).toBe(false)
  })
})

describe('firstCorporateTaxPeriod (CGI art. 209, I, second paragraph)', () => {
  it('ends the first period on 31 December of the year after creation', () => {
    expect(firstCorporateTaxPeriod({ created: '2026-03-01', firstClosing: '2028-03-31' })).toMatchObject({ ruleApplies: true, firstPeriodEnd: '2027-12-31', twoPeriods: true })
    expect(firstCorporateTaxPeriod({ created: '2026-03-01', firstClosing: '2027-06-30' })).toMatchObject({ firstPeriodEnd: '2027-06-30', twoPeriods: false })
    expect(firstCorporateTaxPeriod({ created: '2026-03-01', firstClosing: '2026-12-31', balanceSheetInFirstYear: true })).toMatchObject({ ruleApplies: false, twoPeriods: false })
  })
  it('has no rule held for closings before 1 January 2013', () => {
    expect(firstCorporateTaxPeriod({ created: '2011-03-01', firstClosing: '2012-12-31' }).applicable).toBe(false)
    expect(firstCorporateTaxPeriod({ created: '2012-03-01', firstClosing: '2013-06-30' })).toMatchObject({ ruleApplies: true, firstPeriodEnd: '2013-06-30', twoPeriods: false })
  })
})
