import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import { form2067Lines, form2069RciLines, form2573Lines } from '../../src/index.js'

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('form2067Lines', () => {
  it('ranks persons by column 5, totals the columns and fills cadre C', () => {
    const r = held(form2067Lines({
      millesime: 2026,
      closingDate: '2026-12-31',
      employees: 3,
      persons: [
        { payCents: 6_000_000, benefitsInKindCents: 120_050, travelCents: 300_000 },
        { payCents: 3_000_000 },
      ],
      giftsCents: 50_000,
      receptionCents: 25_000,
      taxableResultCents: 10_000_000,
      disposalGainsCents: 1_000_000,
      priorDeficitsSetOffCents: 500_000,
    }))
    expect(r.required).toBe(true)
    expect(r.persons).toBe(5)
    expect(r.lines.map((l) => l.person)).toEqual([0, 1])
    expect(r.lines[0]).toMatchObject({ column1: 60_000, column3: 1_201, column5: 61_201, column6: 3_000, column9: 64_201 })
    expect(r.totals[4]).toBe(91_201)
    expect(r.column10).toBe(750)
    expect(r.expenses).toBe(94_951)
    expect(r.taxableProfit).toBe(95_000)
  })

  it('handles amounts above 2^31 cents and an unheld millésime', () => {
    const r = held(form2067Lines({ millesime: 2026, closingDate: '2026-12-31', employees: 1, persons: [{ payCents: 3_000_000_000 }], taxableResultCents: 0 }))
    expect(r.totals[0]).toBe(30_000_000)
    expect(form2067Lines({ millesime: 2025, closingDate: '2025-12-31', employees: 1, persons: [], taxableResultCents: 0 }).available).toBe(false)
  })
})

describe('form2573Lines', () => {
  it('refunds a carry-back in receivership with legal interest', () => {
    const r = held(form2573Lines({
      millesime: 2026,
      claims: [{
        nature: 'ReportEnArriereDesDeficits', originYear: 2023, procedure: 'receivership', procedureDate: '2026-02-01',
        amountCents: 10_000_000, requestDate: '2026-03-15', optionClosingDate: '2023-12-31', legalInterestRate: 0.03,
      }],
    }))
    expect(r.lines[0]).toMatchObject({
      case: 'immediateRefundInDifficulty', interestFrom: '2026-04-01', interestTo: '2028-12-31',
      interestDays: 1006, legalInterest: 8_268, refund: 91_732, procedureToFill: true,
    })
    expect(r.totalRefund).toBe(91_732)
  })

  it('refunds an SME research credit, not a carry-back still running, and totals cadres II to IV', () => {
    const r = held(form2573Lines({
      millesime: 2026,
      claims: [
        { nature: 'CreditDImpotRecherche', originYear: 2025, reason: 'sme', amountCents: 4_200_050, requestDate: '2026-05-15' },
        { nature: 'ReportEnArriereDesDeficits', originYear: 2024, reason: 'sme', amountCents: 1_000_000, requestDate: '2026-05-15' },
      ],
      imputations: [{ amountCents: 150_000, dueDate: '2026-06-15' }],
      sales: [{ nature: 'ReportEnArriereDesDeficits', closingDate: '2025-12-31', saleDate: '2026-01-01', amountCents: 2_500_000_000 }],
      repayments: [{ nature: 'Famille', closingDate: '2025-12-31', transferDate: '2026-06-30', amountCents: 80_000, lateInterestCents: 1_200 }],
    }))
    expect(r.lines.map((l) => l.case)).toEqual(['immediateRefund', 'notRefundable'])
    expect(r.totalRefund).toBe(42_001)
    expect(r.totalImputed).toBe(1_500)
    expect(r.notRefundable).toBe(1)
    expect(r.salesAllowed).toBe(true)
    expect(r.totalSales).toBe(25_000_000)
    expect(r.totalRepayments).toBe(800)
    expect(r.totalLateInterest).toBe(12)
  })
})

describe('form2069RciLines', () => {
  it('computes patronage and CICE, classes the lines and totals them', () => {
    const r = held(form2069RciLines({
      millesime: 2026,
      closingDate: '2026-12-31',
      amounts: [{ line: 'Recherche', amountCents: 2_500_060 }, { line: 'Famille', amountCents: 100_000 }],
      donationsCents: 1_200_000,
      turnoverCents: 80_000_000,
      ciceLine1Cents: 100_000_000,
      ciceLine2Cents: 9_000_000,
      ciceLine3Cents: 50_000,
      beneficiaries: [{ amountCents: 1_200_000, paymentDate: '2026-03-01' }],
    }))
    expect(r.patronage).toBe(7_200)
    expect(r.cice).toBe(91_400)
    expect(r.lines.map((l) => [l.line, l.amount, l.frame, l.category])).toEqual([
      ['Mecenat', 7_200, 1, 'reportable'],
      ['CompetitiviteEtEmploi', 91_400, 1, 'reportable'],
      ['Recherche', 25_001, 2, 'reportable'],
      ['Famille', 1_000, 2, 'nonReportableRefundable'],
    ])
    expect(r.totals.reportable).toBe(123_601)
    expect(r.total).toBe(124_601)
    expect(r.annexRequired).toBe(true)
    expect(r.annexTotalDonations).toBe(12_000)
  })

  it('rejects an unknown line', () => {
    expect(() => form2069RciLines({ millesime: 2026, closingDate: '2026-12-31', amounts: [{ line: 'Nope' as never, amountCents: 1 }] })).toThrow(RangeError)
  })
})
