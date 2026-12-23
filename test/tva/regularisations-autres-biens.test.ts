import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { vatRegularisationNonFixedAssets, vatRepaymentDeadline } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const TWO_POW_33 = 2 ** 33

describe('vatRegularisationNonFixedAssets until 2026 (CGI ann. II art. 207, IV, 2 and VI)', () => {
  it('has no rule before 2010-09-13', () => {
    expect(vatRegularisationNonFixedAssets({ asOf: '2010-09-12', kind: 'disappearance', deductedVatCents: 100 })).toEqual({ applicable: false, asOf: '2010-09-12' })
  })
  it('pays back the whole VAT deducted on vanished goods, before the 25th of the next month, on CA3 line 15 and CA12 line 18', () => {
    const r = applied(vatRegularisationNonFixedAssets({ asOf: '2026-03-10', kind: 'disappearance', deductedVatCents: 120_000 }))
    expect(r).toMatchObject({ regime: 'cgi', due: true, exempt: false, repaymentCents: 120_000, additionalDeductionCents: 0, deadline: '2026-04-24', regularisation: 'deductedVatToRepay', ca3Line: '15', ca12Line: '18', version: 'Cgian2207_2023_01_01' })
    expect(r.deadline).toBe(applied(vatRepaymentDeadline({ asOf: '2026-03-10' })).deadline)
    expect(r.sources[0].url).toContain('LEGIARTI000046086720')
  })
  it('sets the repayment aside for a proven theft, or a proven destruction or breakage before any use', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2018-01-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'theft', proven: true }))).toMatchObject({ exempt: true, due: false, repaymentCents: 0, deadline: null, ca3Line: null, version: 'Cgian2207_2016_01_01' })
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2025-06-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'breakage', proven: true })).exempt).toBe(true)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2025-06-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'theft' })).repaymentCents).toBe(120_000)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2025-06-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'destruction', proven: true, usedOrSoldBefore: true })).repaymentCents).toBe(120_000)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2025-06-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'loss', proven: true })).repaymentCents).toBe(120_000)
  })
  it('pays back the VAT of goods or services used for an untaxed operation', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2026-12-31', kind: 'untaxedUse', deductedVatCents: 30_000 }))).toMatchObject({ repaymentCents: 30_000, deadline: '2027-01-24' })
  })
  it('deducts the VAT of stock that comes to serve taxed operations, at the coefficient of the change (CA3 line 21, CA12 line 25)', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2025-05-15', kind: 'taxableUse', deductedVatCents: 100_000, deductiblePercent: 75 }))).toMatchObject({ additionalDeductionCents: 75_000, repaymentCents: 0, deadline: null, regularisation: 'additionalDeduction', ca3Line: '21', ca12Line: '25' })
  })
  it('writes no rule for goods left on cessation before 2027', () => {
    expect(vatRegularisationNonFixedAssets({ asOf: '2026-06-30', kind: 'cessation', deductedVatCents: 100 })).toEqual({ applicable: false, asOf: '2026-06-30' })
  })
  it('works above 2^31 cents', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2026-12-01', kind: 'untaxedUse', deductedVatCents: TWO_POW_33 })).repaymentCents).toBe(TWO_POW_33)
  })
})

describe('vatRegularisationNonFixedAssets from 2027 (CIBS L221-17, L224-8, L211-45)', () => {
  it('breaks the link of vanished goods: the whole VAT deducted, chargeable on the day', () => {
    const r = applied(vatRegularisationNonFixedAssets({ asOf: '2027-01-01', kind: 'disappearance', deductedVatCents: 120_000 }))
    expect(r).toMatchObject({ regime: 'cibs', due: true, repaymentCents: 120_000, deadline: null, chargeableOn: '2027-01-01', ca3Line: '15', ca12Line: '18', version: 'Cibsl2248_2027_01_01' })
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000054525250')
  })
  it('keeps the deduction for an established theft, or a destruction or loss tied to the business', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-03-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'theft', proven: true }))).toMatchObject({ exempt: true, due: false, repaymentCents: 0 })
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-03-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'loss', proven: true })).exempt).toBe(true)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-03-01', kind: 'disappearance', deductedVatCents: 120_000, cause: 'loss', proven: true, lossInTheBusiness: false })).repaymentCents).toBe(120_000)
  })
  it('reduces the deduction on a use without a right to deduct, by the share no longer deductible', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-06-30', kind: 'untaxedUse', deductedVatCents: 20_000 })).repaymentCents).toBe(20_000)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-06-30', kind: 'untaxedUse', deductedVatCents: 20_000, deductiblePercent: 40 })).repaymentCents).toBe(12_000)
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-06-30', kind: 'taxableUse', deductedVatCents: 20_000 })).additionalDeductionCents).toBe(20_000)
  })
  it('treats goods held on cessation as a final consumption, a deemed supply', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-01-01', kind: 'cessation', deductedVatCents: 20_000 }))).toMatchObject({ deemedSupply: true, due: false, repaymentCents: 0, version: 'Cibsl21145_2027_01_01' })
  })
  it('works above 2^31 cents', () => {
    expect(applied(vatRegularisationNonFixedAssets({ asOf: '2027-06-30', kind: 'disappearance', deductedVatCents: TWO_POW_33 })).repaymentCents).toBe(TWO_POW_33)
  })
})
