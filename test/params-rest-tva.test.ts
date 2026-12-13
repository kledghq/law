import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import { ca3MonthlyOptionRules, franchiseConsequences, franchisePaymentDispense, franchiseTurnover293D, reverseChargeMention, vatReturnDue } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('franchisePaymentDispense (CGI art. 293 B, I)', () => {
  it('dispenses a company under the franchise from 1 March 2025 to 31 December 2026', () => {
    expect(applied(franchisePaymentDispense({ asOf: '2025-03-01', underFranchise: true }))).toMatchObject({ dispensed: true, version: 'Cgi293B' })
    expect(applied(franchisePaymentDispense({ asOf: '2026-12-31', underFranchise: false })).dispensed).toBe(false)
    expect(applied(franchisePaymentDispense({ asOf: '2026-12-31', underFranchise: true })).sources[0].url).toContain('LEGIARTI000052488142')
  })
  it('has no rule before March 2025 nor from 2027', () => {
    expect(franchisePaymentDispense({ asOf: '2025-02-28', underFranchise: true })).toEqual({ applicable: false, asOf: '2025-02-28' })
    expect(franchisePaymentDispense({ asOf: '2027-01-01', underFranchise: true }).applicable).toBe(false)
  })
})

describe('franchiseConsequences (CGI art. 293 E)', () => {
  it('bars deduction and VAT on invoices, and gives the mention of art. 293 B', () => {
    expect(applied(franchiseConsequences({ asOf: '2026-06-30', basis: '293B' }))).toMatchObject({
      deductionBarred: true,
      vatOnInvoiceBarred: true,
      invoiceMention: 'TVA non applicable, article 293 B du CGI',
      directiveArticle284ReferenceAllowed: true,
    })
    expect(applied(franchiseConsequences({ asOf: '2025-01-01', basis: '293Bbis' })).invoiceMention).toBe('TVA non applicable, article 293 B bis du CGI')
  })
  it('bars only deduction for the franchise of another member state', () => {
    expect(applied(franchiseConsequences({ asOf: '2026-06-30', basis: 'otherMemberState' }))).toMatchObject({ deductionBarred: true, vatOnInvoiceBarred: false, invoiceMention: null })
  })
  it('has no rule before 2025', () => {
    expect(franchiseConsequences({ asOf: '2024-12-31', basis: '293B' })).toEqual({ applicable: false, asOf: '2024-12-31' })
  })
})

describe('franchiseTurnover293D (CGI art. 293 D, I and II)', () => {
  it('adds the five categories without the disposals of capital goods', () => {
    const r = applied(franchiseTurnover293D({
      asOf: '2026-12-31',
      operations: { taxableCents: eur(60_000), exemptWithDeductionCents: eur(5_000), exempt262And263Cents: eur(3_000), exempt262TerCents: eur(2_000), realEstateAndFinancialCents: eur(1_000), capitalGoodsDisposalsCents: eur(4_000) },
      otherMemberStatesCents: eur(7_000),
    }))
    expect(r).toMatchObject({ franceCents: eur(67_000), unionCents: eur(74_000), version: 'Cgi293d2025_03_01' })
  })
  it('holds the wording of 1 January 2025 and amounts above 2^31 cents', () => {
    const r = applied(franchiseTurnover293D({ asOf: '2025-01-01', operations: { taxableCents: TWO_POW_31 }, otherMemberStatesCents: TWO_POW_31 }))
    expect(r).toMatchObject({ franceCents: TWO_POW_31, unionCents: 2 * TWO_POW_31, version: 'Cgi293d2025_01_01' })
  })
  it('has no rule under the 2008 wording nor from 2027', () => {
    expect(franchiseTurnover293D({ asOf: '2024-12-31', operations: {} }).applicable).toBe(false)
    expect(franchiseTurnover293D({ asOf: '2027-01-01', operations: {} }).applicable).toBe(false)
  })
})

describe('reverseChargeMention (CGI ann. II art. 242 nonies A, I, 13°)', () => {
  it('gives "Autoliquidation" when the customer is liable', () => {
    expect(applied(reverseChargeMention({ asOf: '2026-03-02', customerLiable: true }))).toMatchObject({ required: true, mention: 'Autoliquidation' })
    expect(applied(reverseChargeMention({ asOf: '2013-04-26', customerLiable: false }))).toMatchObject({ required: false, mention: null })
  })
  it('has no rule before 26 April 2013', () => {
    expect(reverseChargeMention({ asOf: '2013-04-25', customerLiable: true })).toEqual({ applicable: false, asOf: '2013-04-25' })
  })
})

describe('vatReturnDue (CGI art. 287, 1)', () => {
  it('is due from an identified company liable for VAT, not from one that owes none', () => {
    expect(applied(vatReturnDue({ asOf: '2025-01-01', liable: true }))).toMatchObject({ due: true, version: 'Cgi287_2026' })
    expect(applied(vatReturnDue({ asOf: '2026-12-31', liable: false })).due).toBe(false)
    expect(applied(vatReturnDue({ asOf: '2027-01-01', liable: true })).sources[0].url).toContain('LEGIARTI000051190827')
  })
  it('has no rule before 2025', () => {
    expect(vatReturnDue({ asOf: '2024-12-31', liable: true })).toEqual({ applicable: false, asOf: '2024-12-31' })
  })
})

describe('ca3MonthlyOptionRules (CGI art. 287, 3 bis)', () => {
  it('gives four quarters from 2027, none before', () => {
    expect(applied(ca3MonthlyOptionRules({ asOf: '2027-01-01' })).minimumQuarters).toBe(4)
    expect(applied(ca3MonthlyOptionRules({ asOf: '2026-12-31' })).minimumQuarters).toBeNull()
  })
})
