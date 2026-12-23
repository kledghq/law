import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  foreignExpenseDeductibility,
  interestDeductionLimits,
  netFinancialChargesCap,
  relatedLoanInterest,
  returnStatements,
  type ForeignExpense,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)

describe('relatedLoanInterest (CGI art. 212, I)', () => {
  it('has no rule before 2019-01-01', () => {
    expect(relatedLoanInterest({ asOf: '2018-12-31', limitRate: 0.04, loans: [] }).applicable).toBe(false)
  })
  it('caps the interest of a related enterprise at the higher of the art. 39 rate and the market rate', () => {
    const r = applied(
      relatedLoanInterest({
        asOf: '2025-12-31',
        limitRate: 0.045,
        loans: [
          { lender: 'related', interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 },
          { lender: 'related', interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1, marketRate: 0.055 },
          { lender: 'other', interestPaidCents: eur(9000), averageSumsCents: eur(100_000), yearFraction: 1 },
        ],
      }),
    )
    expect(r.loans.map((l) => l.nonDeductibleCents)).toEqual([eur(1500), eur(500), 0])
    expect(r.loans[1].appliedRate).toBe(0.055)
    expect(r.loans[2].covered).toBe(false)
    expect(r.nonDeductibleCents).toBe(eur(2000))
    expect(r.sources[0].url).toContain('LEGIARTI000041468071')
  })
  it('covers an associée enterprise from 2026-02-21', () => {
    const loan = { lender: 'associate' as const, interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 }
    expect(applied(relatedLoanInterest({ asOf: '2026-02-20', limitRate: 0.045, loans: [loan] })).nonDeductibleCents).toBe(0)
    expect(applied(relatedLoanInterest({ asOf: '2026-02-21', limitRate: 0.045, loans: [loan] })).nonDeductibleCents).toBe(eur(1500))
  })
  it('holds amounts above 2^31 cents', () => {
    const r = applied(
      relatedLoanInterest({
        asOf: '2026-12-31',
        limitRate: 0.04,
        loans: [{ lender: 'related', interestPaidCents: 257_698_038, averageSumsCents: 8_589_934_592, yearFraction: 0.5 }],
      }),
    )
    expect(r.deductibleCents).toBe(171_798_692)
  })
})

describe('netFinancialChargesCap (CGI art. 212 bis)', () => {
  it('has no rule before 2019-01-01', () => {
    expect(netFinancialChargesCap({ asOf: '2018-12-31', financialChargesCents: 0, financialIncomeCents: 0 }).applicable).toBe(false)
  })
  it('caps net charges at 30 % of the tax EBITDA above 3 M€ and carries the excess forward', () => {
    const r = applied(
      netFinancialChargesCap({
        asOf: '2025-12-31',
        financialChargesCents: eur(9_000_000),
        financialIncomeCents: eur(1_000_000),
        taxResultCents: eur(10_000_000),
        depreciationCents: eur(2_000_000),
        impairmentProvisionsCents: eur(500_000),
        reducedRateGainsCents: eur(500_000),
        associatedEnterprise: true,
      }),
    )
    expect(r.adjustedResultCents).toBe(eur(20_000_000))
    expect(r.capCents).toBe(eur(6_000_000))
    expect(r.nonDeductibleCents).toBe(eur(2_000_000))
    expect(r.carriedForwardNextCents).toBe(eur(2_000_000))
    expect(r.addBackCents).toBe(eur(2_000_000))
  })
  it('deducts 75 % of the excess of a stand-alone entity, the rest lost', () => {
    const r = applied(netFinancialChargesCap({ asOf: '2025-12-31', financialChargesCents: eur(4_000_000), financialIncomeCents: 0 }))
    expect(r.standAlone).toBe(true)
    expect(r.standAloneExtraCents).toBe(eur(750_000))
    expect(r.lostCents).toBe(eur(250_000))
    expect(r.carriedForwardNextCents).toBe(0)
  })
  it('applies the reduced caps of a thinly capitalised company', () => {
    const r = applied(
      netFinancialChargesCap({
        asOf: '2025-12-31',
        financialChargesCents: eur(8_000_000),
        financialIncomeCents: 0,
        taxResultCents: eur(2_000_000),
        relatedSumsCents: eur(40_000_000),
        totalSumsCents: eur(50_000_000),
        openingEquityCents: eur(8_000_000),
        closingEquityCents: eur(10_000_000),
        associatedEnterprise: true,
      }),
    )
    expect(r.thinlyCapitalised).toBe(true)
    expect([r.capACents, r.capBCents]).toEqual([eur(1_500_000), eur(500_000)])
    expect(r.nonDeductibleCents).toBe(eur(6_000_000))
    expect(r.carriedForwardNextCents).toBe(366_666_667)
  })
  it('does not cap a member of a tax group', () => {
    const r = applied(netFinancialChargesCap({ asOf: '2025-12-31', taxGroupMember: true, financialChargesCents: eur(8_000_000), financialIncomeCents: 0 }))
    expect(r.ruleApplies).toBe(false)
    expect(r.noLimitation).toBe(true)
  })
})

describe('interestDeductionLimits', () => {
  it('says plainly that nothing is disallowed for a small company', () => {
    const r = applied(interestDeductionLimits({ asOf: '2025-12-31', financialChargesCents: eur(12_000), financialIncomeCents: eur(300) }))
    expect(r.nothingDisallowed).toBe(true)
    expect(r.addBackCents).toBe(0)
    expect(r.netCharges.netChargesCents).toBe(eur(11_700))
  })
  it('adds back the art. 212 excess on line XZ and leaves it out of the net charges', () => {
    const r = applied(
      interestDeductionLimits({
        asOf: '2025-12-31',
        limitRate: 0.045,
        loans: [{ lender: 'related', interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 }],
        financialChargesCents: eur(10_000),
        financialIncomeCents: 0,
        liasse: { millesime: 2026, regime: 'normal' },
      }),
    )
    expect(r.nothingDisallowed).toBe(false)
    expect(r.addBackCents).toBe(eur(1500))
    expect(r.netCharges.netChargesCents).toBe(eur(8500))
    expect(r.liasseLine).toEqual({ line: 'XZ', dont: null, addBack: true })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 212', 'CGI, art. 212 bis'])
  })
  it('has no rule before 2019-01-01', () => {
    expect(interestDeductionLimits({ asOf: '2018-12-31', financialChargesCents: 0, financialIncomeCents: 0 }).applicable).toBe(false)
  })
})

const royalties: ForeignExpense = {
  kind: 'royalties',
  amountCents: 250_000_000_000,
  nonCooperativeState: true,
  notTaxable: true,
  realOperationsProven: true,
  mainPurposeProven: true,
}

describe('foreignExpenseDeductibility (CGI art. 238 A)', () => {
  it('needs both proofs in a non-cooperative State', () => {
    expect(applied(foreignExpenseDeductibility({ asOf: '2025-12-31', expense: royalties })).deductible).toBe(true)
    const r = applied(foreignExpenseDeductibility({ asOf: '2025-12-31', expense: { ...royalties, mainPurposeProven: false } }))
    expect([r.thirdParagraph, r.deductible]).toEqual([true, false])
  })
  it('sees a privileged regime at 40 % lower from 2020, more than half before', () => {
    const services: ForeignExpense = { kind: 'services', amountCents: 1_000_000, nonCooperativeState: false, notTaxable: false, taxPaidCents: 60_000, frenchTaxCents: 100_000, realOperationsProven: false, mainPurposeProven: false }
    expect(applied(foreignExpenseDeductibility({ asOf: '2020-01-01', expense: services })).deductible).toBe(false)
    expect(applied(foreignExpenseDeductibility({ asOf: '2019-12-31', expense: services })).privilegedRegime).toBe(false)
  })
})

describe('returnStatements (CGI art. 54 quater)', () => {
  it('asks for the second relevé only for deducted expenses of a non-cooperative State', () => {
    const r = applied(
      returnStatements({
        asOf: '2025-12-31',
        generalExpensesAboveThreshold: true,
        foreignExpenses: [
          { ...royalties, kind: 'services', amountCents: 500_000, mainPurposeProven: false },
          royalties,
          { ...royalties, nonCooperativeState: false, amountCents: 700_000 },
        ],
      }),
    )
    expect(r.generalExpensesStatement).toBe(true)
    expect(r.nonCooperativeStateStatement).toBe(true)
    expect(r.statementExpenseIndices).toEqual([1])
    expect(r.statementTotalCents).toBe(250_000_000_000)
  })
  it('asks for none when nothing is paid there', () => {
    const r = applied(returnStatements({ asOf: '2025-12-31', generalExpensesAboveThreshold: false }))
    expect([r.generalExpensesStatement, r.nonCooperativeStateStatement]).toEqual([false, false])
  })
})
