import { describe, expect, it } from 'vitest'
import { allowanceCreditAccount, badDebtAccount, exceptionalChargeAccount, investmentGrantAccounts, investmentGrantClosing } from '../src/index.js'

const TWO_POW_31 = 2 ** 31

describe('credited account of an impairment or provision (PCG art. 1221-68)', () => {
  it('follows the item', () => {
    expect(allowanceCreditAccount('risks').account.number).toBe('151')
    expect(allowanceCreditAccount('charges').account.number).toBe('152')
    expect(allowanceCreditAccount('fixedAssets').account.number).toBe('29')
    expect(allowanceCreditAccount('inventories').account.number).toBe('39')
    expect(allowanceCreditAccount('thirdPartyAccounts').account.number).toBe('49')
    expect(allowanceCreditAccount('financialAccounts').account.number).toBe('59')
  })
})

describe('exceptional charges (PCG art. 1221-67) and bad debts not habitual (art. 1221-65)', () => {
  it('debits 678, reclassified at year end when not told at booking', () => {
    expect(exceptionalChargeAccount({ exceptional: true, distinguishedWhenBooked: true })).toMatchObject({ account: { number: '678' }, reclassifyAtYearEnd: false, priorYearsInterimAccount: { number: '672' } })
    expect(exceptionalChargeAccount({ exceptional: true, distinguishedWhenBooked: false }).reclassifyAtYearEnd).toBe(true)
    expect(exceptionalChargeAccount({ exceptional: false, distinguishedWhenBooked: false }).account).toBeNull()
  })
  it('sends a bad debt that is not habitual to 678 only when exceptional', () => {
    expect(badDebtAccount({ habitual: false, currentYear: true, exceptional: true }).account?.number).toBe('678')
    expect(badDebtAccount({ habitual: false, currentYear: true, exceptional: false }).account).toBeNull()
    expect(badDebtAccount({ habitual: false, currentYear: true }).account).toBeNull()
    expect(badDebtAccount({ habitual: true, currentYear: true, exceptional: true }).account?.number).toBe('6541')
  })
})

describe('investment grants (PCG art. 1211-13)', () => {
  it('credits 131, then debits 139 and credits 747 for each share', () => {
    expect(investmentGrantAccounts({ shareCents: 200_000 })).toMatchObject({ granted: { number: '131' }, shareDebit: { number: '139' }, shareCredit: { number: '747' }, shareCents: 200_000 })
  })
  it('closes 131 against 139 when they are equal, amounts above 2^31 cents', () => {
    const big = TWO_POW_31 * 3
    expect(investmentGrantClosing({ credit131Cents: big, debit139Cents: big })).toMatchObject({ closed: true, amountCents: big })
    expect(investmentGrantClosing({ credit131Cents: 1_000_000, debit139Cents: 800_000 })).toMatchObject({ closed: false, amountCents: 0 })
  })
})
