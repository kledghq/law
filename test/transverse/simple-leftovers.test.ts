import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  financialChargeAccounts,
  financialChargeAccountsOf,
  form2053RenvoiAccounts,
  form2053RenvoisOfAccount,
  form2058CMiscellaneous,
  invoiceStorageIntegrity,
  invoiceStorageIntegrityFirstDay,
  smeSubscriptionConditions,
  smeSubscriptionEligibility,
  taxEbitda,
  type SmeSubscriptionAnswers,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

function held<T>(r: { available: true; millesime: number } & T | { available: false; millesime: number }): T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('IR-PME conditions (CGI 199 terdecies-0 A, I, A and C)', () => {
  it('lists A1a to C10 with the ceiling of C, 10° and no delivery day in the texts', () => {
    const r = applied(smeSubscriptionConditions({ asOf: '2026-12-15' }))
    expect(r.conditions.map((c) => c.id)).toEqual(['A1a', 'A1b', 'A1c', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10'])
    expect(r.conditions.every((c) => c.label.length > 0)).toBe(true)
    expect(r.paymentsCeilingCents).toBe(1_650_000_000)
    expect(r.deliveryDaySetByLaw).toBe(false)
    expect(r.sources[0].url).toContain('LEGIARTI000053543691')
  })
  it('has 15 M€ the day before 2026-02-21 and no rule before 2024', () => {
    expect(applied(smeSubscriptionConditions({ asOf: '2026-02-20' })).paymentsCeilingCents).toBe(1_500_000_000)
    expect(applied(smeSubscriptionConditions({ asOf: '2026-02-21' })).paymentsCeilingCents).toBe(1_650_000_000)
    expect(smeSubscriptionConditions({ asOf: '2023-12-31' }).applicable).toBe(false)
  })

  const base: SmeSubscriptionAnswers = {
    asOf: '2026-03-01',
    origin: 'incorporation',
    subscriberAlreadyAssociate: false,
    sme: true,
    notInDifficulty: true,
    eligibleActivity: true,
    market: { noMarket: true, lessThanTenOrSevenYears: false, initialInvestmentOverHalfTurnover: false },
    assetsNotMainlyExcluded: true,
    seatInEuOrEea: true,
    sharesNotListed: true,
    ordinaryProfitTax: true,
    employeesAtClosing: 2,
    craftsChamberRegistered: false,
    paymentsAndAidReceivedCents: 10_000_000,
  }

  it('opens the reduction for the initial capital when every C is met', () => {
    const r = applied(smeSubscriptionEligibility(base))
    expect(r.reductionOpen).toBe(true)
    expect(r.conditions.find((c) => c.id === 'A1a')?.met).toBe(true)
    expect(r.conditions.find((c) => c.id === 'A1b')?.met).toBe(false)
  })
  it('refuses an associé subscribing an increase outside a follow-on investment, and a single employee', () => {
    expect(applied(smeSubscriptionEligibility({ ...base, origin: 'increase', subscriberAlreadyAssociate: true })).conditionsOfA).toBe(false)
    const followOn = { firstInvestmentReduced: true, plannedInBusinessPlan: true, notBecomeLinked: true }
    expect(applied(smeSubscriptionEligibility({ ...base, origin: 'increase', subscriberAlreadyAssociate: true, followOn })).reductionOpen).toBe(true)
    const one = applied(smeSubscriptionEligibility({ ...base, employeesAtClosing: 1 }))
    expect(one.conditionsOfC).toBe(false)
    expect(applied(smeSubscriptionEligibility({ ...base, employeesAtClosing: 1, craftsChamberRegistered: true })).conditionsOfC).toBe(true)
  })
  it('compares payments above 2^31 cents with the ceiling', () => {
    const r = applied(smeSubscriptionEligibility({ ...base, paymentsAndAidReceivedCents: 3_000_000_000 }))
    expect(r.conditions.find((c) => c.id === 'C10')?.met).toBe(false)
    expect(applied(smeSubscriptionEligibility({ ...base, paymentsAndAidReceivedCents: 1_650_000_000 })).conditionsOfC).toBe(true)
    expect(smeSubscriptionEligibility({ ...base, asOf: '2023-12-31' }).applicable).toBe(false)
  })
})

describe('LPF L102 B bis first day', () => {
  it('is 2027-01-01, the first day invoiceStorageIntegrity answers', () => {
    const r = invoiceStorageIntegrityFirstDay()
    expect(r.firstDay).toBe('2027-01-01')
    expect(r.sources[0].url).toContain('LEGIARTI000054566884')
    expect(invoiceStorageIntegrity({ asOf: '2026-12-31', authenticOrigin: true, contentIntegrity: true, legibility: true }).applicable).toBe(false)
    expect(invoiceStorageIntegrity({ asOf: r.firstDay, authenticOrigin: true, contentIntegrity: true, legibility: true }).applicable).toBe(true)
  })
})

describe('tax EBITDA and financial charge accounts (CGI 212 bis)', () => {
  it('adds net financial charges, net depreciation and provisions, less reduced-rate gains', () => {
    const r = applied(taxEbitda({
      asOf: '2025-12-31',
      financialChargesCents: 15_000_000,
      financialIncomeCents: 3_000_000,
      taxResultCents: 20_000_000,
      depreciationDeductedCents: 8_000_000,
      depreciationReversalsCents: 500_000,
      impairmentProvisionsDeductedCents: 1_000_000,
      impairmentProvisionReversalsCents: 400_000,
      reducedRateGainsCents: 2_000_000,
    }))
    expect(r.netFinancialChargesCents).toBe(12_000_000)
    expect(r.taxEbitdaCents).toBe(38_100_000)
  })
  it('handles amounts above 2^31 cents and no rule before 2019', () => {
    const r = applied(taxEbitda({ asOf: '2026-12-31', financialChargesCents: 100_000_000, financialIncomeCents: 300_000_000, taxResultCents: 4_000_000_000, depreciationDeductedCents: 2_500_000_000, reducedRateGainsCents: -200_000_000 }))
    expect(r.netFinancialChargesCents).toBe(0)
    expect(r.taxEbitdaCents).toBe(6_700_000_000)
    expect(taxEbitda({ asOf: '2018-12-31', financialChargesCents: 0, financialIncomeCents: 0, taxResultCents: 0 }).applicable).toBe(false)
  })
  it('gives 661 but 6612 as charges and the interest income accounts', () => {
    const all = applied(financialChargeAccounts({ asOf: '2026-12-31' })).accounts
    expect(all).toContainEqual({ side: 'charge', accounts: ['661'], excluded: ['6612'], conditional: false })
    expect(all).toContainEqual({ side: 'income', accounts: ['7617', '7626', '7627', '763'], excluded: [], conditional: false })
    expect(applied(financialChargeAccountsOf({ asOf: '2026-12-31', account: '6615' })).accounts).toHaveLength(1)
    expect(applied(financialChargeAccountsOf({ asOf: '2026-12-31', account: '6612' })).accounts).toHaveLength(0)
    expect(applied(financialChargeAccountsOf({ asOf: '2026-12-31', account: '7611' })).accounts).toHaveLength(0)
    expect(applied(financialChargeAccountsOf({ asOf: '2026-12-31', account: '764' })).accounts[0].conditional).toBe(true)
    expect(() => financialChargeAccountsOf({ asOf: '2026-12-31', account: '06' })).toThrow(RangeError)
  })
})

describe('2053-SD renvois and their accounts', () => {
  it('gives HP 6122, HQ 6125, A2 646 and no account for HO, 1J, 1K', () => {
    const r = held(form2053RenvoiAccounts({ millesime: 2026 })).renvois
    expect(r).toHaveLength(19)
    expect(r.find((x) => x.box === 'HP')).toEqual({ box: 'HP', accounts: ['6122'], conditional: false })
    expect(r.find((x) => x.box === 'HQ')?.accounts).toEqual(['6125'])
    expect(r.find((x) => x.box === 'A2')).toEqual({ box: 'A2', accounts: ['646'], conditional: false })
    expect(r.find((x) => x.box === '1J')?.accounts).toEqual([])
    expect(r.find((x) => x.box === 'HO')?.accounts).toEqual([])
  })
  it('has A1 and A6 to A9 in 2025, and the renvois of an account', () => {
    const r = held(form2053RenvoiAccounts({ millesime: 2025 })).renvois
    expect(r.map((x) => x.box)).toContain('A1')
    expect(r.find((x) => x.box === 'A9')?.conditional).toBe(true)
    expect(held(form2053RenvoisOfAccount({ millesime: 2026, account: '61221' })).renvois.map((x) => x.box)).toEqual(['HP'])
    expect(held(form2053RenvoisOfAccount({ millesime: 2026, account: '646' })).renvois.map((x) => x.box)).toEqual(['A2', 'A5', 'A8', 'A10', 'A11'])
    expect(form2053RenvoiAccounts({ millesime: 2024 }).available).toBe(false)
  })
})

describe('2058-C-SD ZK from the sums of the associés', () => {
  it('is the highest remuneration plus indexation rate, 0 with none', () => {
    const r = held(form2058CMiscellaneous({ millesime: 2026, subsidiariesAndHoldings: false, partnerSums: [{ remunerationRatePercent: 3.5, indexationRatePercent: 0.75 }, { remunerationRatePercent: 4 }] }))
    expect(r.ZK).toBe(4.25)
    expect(held(form2058CMiscellaneous({ millesime: 2025, subsidiariesAndHoldings: false, partnerSums: [] })).ZK).toBe(0)
    expect(() => form2058CMiscellaneous({ millesime: 2026, subsidiariesAndHoldings: false, highestInterestRatePercent: 3, partnerSums: [] })).toThrow(RangeError)
  })
})
