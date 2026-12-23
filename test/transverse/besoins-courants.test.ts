import { describe, expect, it } from 'vitest'
import {
  corporateTaxAtCeiling,
  cfeDeclarationsDue,
  cvaeDeclarationDue,
  cvaeInstalments,
  deficitRollForward,
  franchiseEligibility,
  instalmentRegularisation,
  monthlySummaryEntry,
  nextEntryNumber,
  patronageReductionImputation,
  purchaseInvoiceSides,
  salesInvoiceSides,
  simplifiedReturnMayWorkingDayRank,
  type Applicable,
  type Dated,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => n * 100

describe('instalmentRegularisation', () => {
  it('adds the shortfall of the first acompte to the second', () => {
    const r = applied(instalmentRegularisation({ asOf: '2026-06-15', regularInstalmentCents: eur(5188), firstInstalmentPaidCents: eur(4000), rank: 2 }))
    expect(r).toMatchObject({ regularisationCents: eur(1188), rankAdjustmentCents: eur(1188), dueCents: eur(6376), excessLeftCents: 0 })
    expect(r.sources[0].url).toContain('LEGIARTI000006299811')
  })

  it('takes an excess off the next acomptes, each within its amount', () => {
    const at = (rank: number) => applied(instalmentRegularisation({ asOf: '2026-06-15', regularInstalmentCents: eur(2000), firstInstalmentPaidCents: eur(9000), rank }))
    expect(at(2)).toMatchObject({ regularisationCents: -eur(7000), rankAdjustmentCents: -eur(2000), dueCents: 0, excessLeftCents: eur(5000) })
    expect(at(3)).toMatchObject({ rankAdjustmentCents: -eur(2000), excessLeftCents: eur(3000) })
    expect(at(4)).toMatchObject({ rankAdjustmentCents: -eur(2000), excessLeftCents: eur(1000) })
  })

  it('handles amounts above 2^31 cents and has no rule before 2007', () => {
    expect(applied(instalmentRegularisation({ asOf: '2026-06-15', regularInstalmentCents: eur(30_000_000), firstInstalmentPaidCents: eur(21_474_837), rank: 2 })).dueCents).toBe(eur(38_525_163))
    expect(instalmentRegularisation({ asOf: '2006-12-15', regularInstalmentCents: eur(1000), firstInstalmentPaidCents: 0, rank: 2 }).applicable).toBe(false)
  })
})

describe('deficitRollForward', () => {
  it('rolls the deficits to the closing', () => {
    const r = applied(deficitRollForward({ asOf: '2025-12-31', openingDeficitsCents: eur(50_000), transferredDeficitsCents: eur(10_000), imputedDeficitsCents: 0, taxResultCents: -eur(30_000), carriedBackCents: eur(12_000) }))
    expect(r).toMatchObject({ earlierDeficitsLeftCents: eur(60_000), deficitOfExerciceCents: eur(18_000), closingDeficitsCents: eur(78_000) })
    expect(applied(deficitRollForward({ asOf: '2026-12-31', openingDeficitsCents: eur(30_000_000), imputedDeficitsCents: eur(1_000_000), taxResultCents: eur(1_500_000) })).closingDeficitsCents).toBe(eur(29_000_000))
    expect(deficitRollForward({ asOf: '2012-12-31', openingDeficitsCents: 0, imputedDeficitsCents: 0, taxResultCents: 0 }).applicable).toBe(false)
  })
})

describe('corporateTaxAtCeiling', () => {
  it('applies the reduced rate up to the ceiling given', () => {
    const r = applied(corporateTaxAtCeiling({ asOf: '2026-12-31', taxableProfitCents: 5_000_049, reducedRate: true, reducedRateCeilingCents: eur(30_000) }))
    expect(r).toMatchObject({ roundedProfitCents: eur(50_000), reducedBaseCents: eur(30_000), normalBaseCents: eur(20_000), reducedTaxCents: eur(4500), normalTaxCents: eur(5000), taxCents: eur(9500) })
    expect(applied(corporateTaxAtCeiling({ asOf: '2023-01-01', taxableProfitCents: eur(50_000), reducedRate: false, reducedRateCeilingCents: eur(42_500) })).taxCents).toBe(eur(12_500))
    expect(applied(corporateTaxAtCeiling({ asOf: '2026-12-31', taxableProfitCents: eur(21_474_837), reducedRate: true, reducedRateCeilingCents: eur(42_500) })).taxCents).toBe(eur(5_364_459))
  })
})

describe('patronageReductionImputation', () => {
  it('imputes the reduction of the exercice, then the oldest excesses', () => {
    const r = applied(patronageReductionImputation({
      asOf: '2026-12-31',
      taxCents: eur(10_000),
      reductionCents: eur(4000),
      earlierExcesses: [{ exercicesElapsed: 2, amountCents: eur(5000) }, { exercicesElapsed: 5, amountCents: eur(3000) }, { exercicesElapsed: 6, amountCents: eur(1000) }],
    }))
    expect(r).toMatchObject({ reductionImputedCents: eur(4000), totalImputedCents: eur(10_000), taxLeftCents: 0, carriedForwardCents: eur(2000), lostCents: eur(1000), exercicesOfUse: 5 })
    expect(r.sources[0].url).toContain('LEGIARTI000006303551')
  })

  it('carries the excess of the exercice', () => {
    const r = applied(patronageReductionImputation({ asOf: '2003-08-31', taxCents: eur(1000), reductionCents: eur(2500), earlierExcesses: [{ exercicesElapsed: 5, amountCents: eur(500) }] }))
    expect(r).toMatchObject({ excessOfExerciceCents: eur(1500), carriedForwardCents: eur(1500), lostCents: eur(500) })
    expect(applied(patronageReductionImputation({ asOf: '2026-12-31', taxCents: eur(30_000_000), reductionCents: eur(25_000_000), earlierExcesses: [{ exercicesElapsed: 1, amountCents: eur(10_000_000) }] })).carriedForwardCents).toBe(eur(5_000_000))
    expect(patronageReductionImputation({ asOf: '2003-08-30', taxCents: 0, reductionCents: 0 }).applicable).toBe(false)
  })
})

describe('nextEntryNumber', () => {
  it('follows the highest number', () => {
    expect(applied(nextEntryNumber({ asOf: '2026-12-31', numbers: [] })).number).toBe(1)
    expect(applied(nextEntryNumber({ asOf: '2026-12-31', numbers: [1, 3, 2] })).number).toBe(4)
    expect(applied(nextEntryNumber({ asOf: '2026-12-31', numbers: [1, 2], openingNumbers: [1], openingBalance: true })).openingBalanceNumbersFirst).toBe(false)
    expect(applied(nextEntryNumber({ asOf: '2026-12-31', numbers: [1], openingNumbers: [1], openingBalance: true })).openingBalanceNumbersFirst).toBe(true)
  })
})

describe('monthlySummaryEntry', () => {
  it('allows a summary of one calendar month with the documents kept', () => {
    expect(monthlySummaryEntry({ operationDates: ['2026-03-02', '2026-03-31'], documentsKept: true })).toMatchObject({ allowed: true, month: '2026-03-01' })
    expect(monthlySummaryEntry({ operationDates: ['2026-03-31', '2026-04-01'], documentsKept: true })).toMatchObject({ allowed: false, month: null })
    expect(monthlySummaryEntry({ operationDates: ['2026-03-02'], documentsKept: false }).allowed).toBe(false)
  })
})

describe('invoice sides', () => {
  it('gives the sides of purchase and sales invoices and credit notes', () => {
    expect(purchaseInvoiceSides({ nature: 'tangibleAsset', creditNote: false })).toMatchObject({ supplier: 'credit', counterpart: 'debit', recoverableTaxes: 'debit' })
    expect(purchaseInvoiceSides({ nature: 'goodsOrServices', creditNote: true })).toMatchObject({ supplier: 'debit', counterpart: 'credit', recoverableTaxes: null })
    expect(purchaseInvoiceSides({ nature: 'intangibleAsset', creditNote: true }).supplier).toBeNull()
    expect(salesInvoiceSides({ creditNote: false })).toMatchObject({ customer: 'debit', sales: 'credit', collectedTaxes: 'credit' })
    expect(salesInvoiceSides({ creditNote: true })).toMatchObject({ customer: 'credit', sales: 'debit', collectedTaxes: null })
  })
})

describe('second working day of May', () => {
  it('gives the rank with the due days', () => {
    expect(applied(simplifiedReturnMayWorkingDayRank({ asOf: '2026-05-05' })).rank).toBe(2)
    expect(applied(cvaeDeclarationDue({ year: 2025 })).workingDayRank).toBe(2)
    expect(applied(cfeDeclarationsDue({ year: 2026 })).changesWorkingDayRank).toBe(2)
    expect(applied(cvaeInstalments({ year: 2026, previousYearCvaeCents: 0, referenceCvaeCents: 0 })).settlementWorkingDayRank).toBe(2)
  })
})

describe('franchise in the year the activity starts', () => {
  const base = { activity: 'general' as const }
  it('adjusts the ceilings of the year of the start (CGI 293 D, III)', () => {
    const r = applied(franchiseEligibility({ ...base, asOf: '2026-12-31', activityStart: '2026-07-01', previousYear: { allCents: 0, servicesCents: 0 }, currentYear: { allCents: eur(50_000), servicesCents: 0 } }))
    expect(r.mainCeiling).toEqual({ previousYearCents: eur(85_000), currentYearCents: 4_713_425 })
    expect(r.secondaryCeiling.currentYearCents).toBe(2_079_452)
    expect(r.eligible).toBe(false)
    expect(r.sources.some((s) => s.label.includes('293 D'))).toBe(true)
  })

  it('adjusts the previous-year ceilings the year after', () => {
    const r = applied(franchiseEligibility({ ...base, asOf: '2026-03-31', activityStart: '2025-07-01', previousYear: { allCents: eur(45_000), servicesCents: 0 }, currentYear: { allCents: eur(10_000), servicesCents: 0 } }))
    expect(r.mainCeiling).toEqual({ previousYearCents: 4_284_932, currentYearCents: eur(93_500) })
    expect(r.exceededPreviousYear).toBe(true)
  })

  it('does the same under CIBS L233-13 from 2027', () => {
    const r = applied(franchiseEligibility({ ...base, asOf: '2027-12-31', activityStart: '2027-07-01', previousYear: { allCents: 0, servicesCents: 0 }, currentYear: { allCents: eur(30_000), servicesCents: 0 } }))
    expect(r.mainCeiling.currentYearCents).toBe(4_713_425)
    expect(r.eligible).toBe(true)
  })
})
