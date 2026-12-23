import { describe, expect, it } from 'vitest'
import {
  corporateTaxAccounts,
  currentAccountAccounts,
  isBankAccount,
  otherTaxAccounts,
  provisionAccounts,
  resultPendingAllocation,
} from '../../src/index.js'

const TWO_POW_31 = 2 ** 31

describe('taxes (PCG art. 1214-44)', () => {
  it('books the impôt sur les bénéfices to 695 by the credit of 444, the carry-back claim to 699', () => {
    const r = corporateTaxAccounts()
    expect(r.state.number).toBe('444')
    expect(r.charge.number).toBe('695')
    expect(r.carryBack.number).toBe('699')
    expect(r.paidThroughCash).toBe(true)
  })

  it('books the tax group charges and income to 698, 6981 and 6989 (art. 1221-69)', () => {
    const r = corporateTaxAccounts()
    expect(r.taxGroup).toEqual({ number: '698', label: 'Intégration fiscale' })
    expect(r.taxGroupCharges.number).toBe('6981')
    expect(r.taxGroupIncome.number).toBe('6989')
    expect(r.sources.map((s) => s.label)).toContain('PCG, art. 1221-69')
  })

  it('credits the other taxes to 447 by the debit of their charge account', () => {
    expect(otherTaxAccounts('payrollTax')).toMatchObject({ credit: { number: '447' }, charge: { number: '6311' } })
    expect(otherTaxAccounts('cet').charge.number).toBe('63511')
    expect(otherTaxAccounts('propertyTax').charge.number).toBe('63512')
    expect(otherTaxAccounts('otherLocalTax').charge.number).toBe('63513')
    expect(otherTaxAccounts('companyVehicleTax').charge.number).toBe('63514')
    expect(otherTaxAccounts('registrationDuties').charge.number).toBe('6354')
  })
})

describe('provisions and impairments (PCG art. 1211-15, 1212-29, 1213-39, 1214-49, 1215-59)', () => {
  it('gives 15 with 681, 686 or 687 and 781, 786 or 787 by level', () => {
    expect(provisionAccounts({ item: 'riskOrCharge', level: 'operating' })).toMatchObject({ account: { number: '15' }, allowance: { number: '681' }, reversal: { number: '781' } })
    expect(provisionAccounts({ item: 'riskOrCharge', level: 'financial' })).toMatchObject({ allowance: { number: '686' }, reversal: { number: '786' } })
    expect(provisionAccounts({ item: 'riskOrCharge', level: 'exceptional' })).toMatchObject({ allowance: { number: '687' }, reversal: { number: '787' } })
  })

  it('gives 29, 39, 49 and 590 for the impairments', () => {
    expect(provisionAccounts({ item: 'fixedAssets', level: 'financial' })).toMatchObject({ account: { number: '29' }, allowance: { number: '686' } })
    expect(provisionAccounts({ item: 'stocks' })).toMatchObject({ account: { number: '39' }, allowance: { number: '68' }, reversal: { number: '78' } })
    expect(provisionAccounts({ item: 'thirdParties' })).toMatchObject({ account: { number: '49' }, allowance: { number: '6817' }, reversal: { number: '7817' } })
    expect(provisionAccounts({ item: 'thirdParties', level: 'exceptional' })).toMatchObject({ allowance: { number: '6876' }, reversal: { number: '7876' } })
    expect(provisionAccounts({ item: 'securities' })).toMatchObject({ account: { number: '590' }, heading: { number: '59' }, allowance: { number: '6866' }, reversal: { number: '7866' } })
  })
})

describe('current accounts, banks, result pending allocation', () => {
  it('credits partners to 455 and the group to 451 (PCG art. 1214-45)', () => {
    expect(currentAccountAccounts()).toMatchObject({ partners: { number: '455' }, group: { number: '451' } })
  })

  it('holds a bank account in a subdivision of 512 (PCG art. 1215-51)', () => {
    expect(isBankAccount('51201').bankAccount).toBe(true)
    expect(isBankAccount('512').bankAccount).toBe(false)
    expect(isBankAccount('5171').bankAccount).toBe(false)
    expect(() => isBankAccount('51A')).toThrow(RangeError)
  })

  it('separates the earlier result still in 12 from the result of the year, above 2^31 cents (PCG art. 1211-12)', () => {
    const r = resultPendingAllocation({ account12BalanceCents: 2_500_000_000, productsCents: 4_000_000_000, chargesCents: 4_500_000_000 })
    expect(r.resultOfYearCents).toBe(-500_000_000)
    expect(r.earlierResultCents).toBe(3_000_000_000)
    expect(r.earlierResultCents).toBeGreaterThan(TWO_POW_31)
  })
})
