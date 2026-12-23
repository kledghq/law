import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { changeOfUseResidualTax, changeOfUseYearDeduction, residualTaxOnExit } from '../../src/api/tva/biens-investissement.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

// 10 000 € of VAT on a movable good used from 2027: 2 000 € allocated to each year 2027 to 2031.
const good = { vatCents: 1_000_000, immovable: false, firstYear: 2027 }

describe('residualTaxOnExit', () => {
  it('has no rule before 2027', () => {
    expect(residualTaxOnExit({ asOf: '2026-12-31', ...good, firstYear: 2026, exit: { kind: 'link_broken' } }).applicable).toBe(false)
  })
  it('makes the residual tax fully deductible on a sale that opens a right to deduct', () => {
    const r = applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sale', rightToDeduct: true }, previousDeductiblePercent: 60 }))
    expect(r).toMatchObject({
      version: 'Cibsl22329_2027_01_01',
      inScope: true,
      periodLastYear: 2028,
      yearOfTakingIntoAccount: 2029,
      remainingYears: 3,
      allocatedCents: 200_000,
      residualCents: 600_000,
      treatment: 'fully_deductible',
      deductibleCents: 600_000,
      transferredCents: 0,
      newPeriodFirstYear: null,
      previousDeductibleCents: 360_000,
      regularisationCents: 240_000,
    })
    expect(r.sources.map((s) => s.label)).toContain('CIBS, art. L223-41')
    expect(r.sources.find((s) => s.label === 'CIBS, art. L223-29')?.url).toContain('LEGIARTI000054525097')
  })
  it('passes the residual tax to a buyer holding the good as an investment good, after a sale without a right to deduct', () => {
    const r = applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sale', rightToDeduct: false, buyerHoldsAsInvestmentGood: true, buyerFirstUseYear: 2028 }, previousDeductiblePercent: 100 }))
    expect(r).toMatchObject({ treatment: 'transferred_to_buyer', deductibleCents: 0, transferredCents: 600_000, buyerPeriod: { firstYear: 2028, lastYear: 2032 }, newPeriodFirstYear: 2029, regularisationCents: -600_000 })
    expect(r.sources.map((s) => s.label)).toEqual(expect.arrayContaining(['CIBS, art. L223-39', 'CIBS, art. L223-40', 'CIBS, art. L223-24']))
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sale', rightToDeduct: false, buyerHoldsAsInvestmentGood: true } })).buyerPeriod).toBeNull()
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sale', rightToDeduct: false, buyerHoldsAsInvestmentGood: true, buyerFirstUseYear: 2028, buyerLosesStatusBeforeUse: true } }))).toMatchObject({ transferredCents: 600_000, buyerPeriod: null })
  })
  it('makes it not deductible on a sale without a right to deduct to anyone else, and on a broken link', () => {
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sale', rightToDeduct: false }, previousDeductiblePercent: 100 }))).toMatchObject({ treatment: 'not_deductible', deductibleCents: 0, transferredCents: 0, regularisationCents: -600_000 })
    const r = applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'link_broken' } }))
    expect(r).toMatchObject({ treatment: 'not_deductible', residualCents: 600_000, deductibleCents: 0, previousDeductibleCents: null, regularisationCents: null })
    expect(r.sources.map((s) => s.label)).toContain('CIBS, art. L223-42')
  })
  it('leaves a good that loses its status to the rules of other goods', () => {
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'no_longer_investment_good' }, previousDeductiblePercent: 100 }))).toMatchObject({ treatment: 'as_other_goods', deductibleCents: null, regularisationCents: null })
  })
  it('opens a new period after a transfer between sectors or a deemed supply', () => {
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'sector_transfer' } }))).toMatchObject({ treatment: 'new_period', newPeriodFirstYear: 2029, deductibleCents: null })
    expect(applied(residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'deemed_supply', newUseStart: '2030-03-01' } }))).toMatchObject({ treatment: 'new_period', newPeriodFirstYear: 2030 })
  })
  it('leaves no residual tax in the last year of the period', () => {
    expect(applied(residualTaxOnExit({ asOf: '2031-05-01', ...good, exit: { kind: 'sale', rightToDeduct: true } }))).toMatchObject({ inScope: false, remainingYears: 0, residualCents: 0, deductibleCents: 0 })
    expect(applied(residualTaxOnExit({ asOf: '2030-12-31', ...good, exit: { kind: 'sale', rightToDeduct: true } }))).toMatchObject({ inScope: true, remainingYears: 1, residualCents: 200_000 })
  })
  it('handles amounts above 2^31 cents, twentieths for a building', () => {
    expect(applied(residualTaxOnExit({ asOf: '2030-05-01', vatCents: 2 ** 33, immovable: true, firstYear: 2027, exit: { kind: 'sale', rightToDeduct: true }, previousDeductiblePercent: 50 }))).toMatchObject({
      remainingYears: 16,
      allocatedCents: 429_496_730,
      residualCents: 6_871_947_680,
      deductibleCents: 6_871_947_680,
      previousDeductibleCents: 3_435_973_840,
      regularisationCents: 3_435_973_840,
    })
  })
  it('refuses a share that is not a whole percent', () => {
    expect(() => residualTaxOnExit({ asOf: '2028-07-01', ...good, exit: { kind: 'link_broken' }, previousDeductiblePercent: 60.5 })).toThrow(RangeError)
  })
})

describe('changeOfUseResidualTax', () => {
  it('has no rule before 2027', () => {
    expect(changeOfUseResidualTax({ asOf: '2026-12-31', ...good, firstYear: 2026, event: 'end_deductible_use', newDeductiblePercent: 25 }).applicable).toBe(false)
  })
  it('recomputes each remaining year with the new share', () => {
    const r = applied(changeOfUseResidualTax({ asOf: '2028-05-01', ...good, event: 'end_deductible_use', newDeductiblePercent: 25, previousDeductiblePercent: 100 }))
    expect(r).toMatchObject({
      version: 'Cibsl22334_2027_01_01',
      inScope: true,
      yearOfTakingIntoAccount: 2029,
      remainingYears: 3,
      residualCents: 600_000,
      deductiblePerYearCents: 50_000,
      deductibleCents: 150_000,
      previousDeductibleCents: 600_000,
      regularisationCents: -450_000,
    })
    expect(r.sources.map((s) => s.label)).not.toContain('CIBS, art. L223-33')
  })
  it('deducts more when the good starts serving operations with a right to deduct', () => {
    expect(applied(changeOfUseResidualTax({ asOf: '2028-05-01', ...good, event: 'start_deductible_use', newDeductiblePercent: 100, previousDeductiblePercent: 0 })).regularisationCents).toBe(600_000)
  })
  it('treats a change of the exclusion rules as a change of use', () => {
    const r = applied(changeOfUseResidualTax({ asOf: '2029-01-01', ...good, event: 'exclusion_rules_change', newDeductiblePercent: 0 }))
    expect(r).toMatchObject({ remainingYears: 2, deductibleCents: 0, regularisationCents: null })
    expect(r.sources.map((s) => s.label)).toContain('CIBS, art. L223-33')
  })
  it('does nothing in the last year of the period', () => {
    expect(applied(changeOfUseResidualTax({ asOf: '2031-05-01', ...good, event: 'end_deductible_use', newDeductiblePercent: 25, previousDeductiblePercent: 100 }))).toMatchObject({ inScope: false, residualCents: 0, deductibleCents: 0, regularisationCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(changeOfUseResidualTax({ asOf: '2027-06-01', vatCents: 2 ** 33, immovable: false, firstYear: 2027, event: 'special_scheme_start_or_end', newDeductiblePercent: 57 }))).toMatchObject({ remainingYears: 4, deductiblePerYearCents: 979_252_543, deductibleCents: 3_917_010_172 })
  })
})

describe('changeOfUseYearDeduction', () => {
  const change = { asOf: '2028-05-01', ...good, takingIntoAccountYearPercent: 25 }
  it('has no rule before 2027', () => {
    expect(changeOfUseYearDeduction({ ...change, asOf: '2026-05-01', firstYear: 2026, year: 2027, deductiblePercent: 25 }).applicable).toBe(false)
  })
  it('takes the share of the year of taking into account, without the 10 % rule', () => {
    expect(applied(changeOfUseYearDeduction({ ...change, year: 2029, deductiblePercent: 25 }))).toMatchObject({ remainingYear: true, deemedIdentical: false, appliedPercent: 25, deductibleCents: 50_000 })
  })
  it('keeps that share for a later year within 10 points', () => {
    expect(applied(changeOfUseYearDeduction({ ...change, year: 2030, deductiblePercent: 35 }))).toMatchObject({ deemedIdentical: true, appliedPercent: 25, deductibleCents: 50_000 })
    expect(applied(changeOfUseYearDeduction({ ...change, year: 2030, deductiblePercent: 40 }))).toMatchObject({ deemedIdentical: false, appliedPercent: 40, deductibleCents: 80_000 })
  })
  it('gives nothing for the year of the change', () => {
    expect(applied(changeOfUseYearDeduction({ ...change, year: 2028, deductiblePercent: 25 }))).toMatchObject({ remainingYear: false, deductibleCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(changeOfUseYearDeduction({ ...change, vatCents: 2 ** 33, year: 2031, takingIntoAccountYearPercent: 57, deductiblePercent: 57 })).deductibleCents).toBe(979_252_543)
  })
})
