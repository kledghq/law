import { describe, expect, it } from 'vitest'
import * as Cgian2_242_nonies_a from '../../src/modules/Cgian2_242_nonies_a.js'
import { cents, date, decimal, decimalOf, integer, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('invoice numbering (CGI ann. II art. 242 nonies A, I, 7°)', () => {
  const numbering = (day: string, numbers: number[], issueDates: string[]) => {
    const r = Cgian2_242_nonies_a.numerotationDesFactures({ ...on(day), numerosIn: numbers.map((n) => integer(n)), datesEmissionIn: issueDates.map(date) })
    return { applicable: r.applicable, continuous: r.sequenceContinue, chronological: r.chronologique }
  }
  it('accepts a continuous chronological series', () => {
    expect(numbering('2026-03-31', [41, 42, 43], ['2026-03-01', '2026-03-01', '2026-03-31'])).toEqual({ applicable: true, continuous: true, chronological: true })
  })
  it('flags a gap and an earlier issue date', () => {
    expect(numbering('2026-03-31', [41, 43], ['2026-03-02', '2026-03-01'])).toMatchObject({ continuous: false, chronological: false })
  })
  it('has no rule before 26 April 2013', () => {
    expect(textInForce(Cgian2_242_nonies_a, '2013-04-25')).toBeNull()
  })
})

describe('invoice totals (CGI ann. II art. 242 nonies A, I, 10° to 12°)', () => {
  type Line = { baseCents: number; rate: number; exempt?: boolean }
  const totals = (issueDate: string, lines: Line[], operationDate?: string) => {
    const r = Cgian2_242_nonies_a.mentionsDeLaFacture({
      ...on(issueDate),
      lignesIn: lines.map((l) => ({ base: money(l.baseCents), taux: decimal(l.rate), exoneree: l.exempt ?? false })),
      dateOperationDetermineeIn: operationDate !== undefined,
      dateOperationIn: date(operationDate ?? issueDate),
    })
    return {
      perRate: r.totauxParTaux.map((t) => ({ rate: decimalOf(t.taux), totalExclVatCents: cents(t.totalHorsTaxe), vatCents: cents(t.taxe) })),
      vatCents: cents(r.taxeAPayer),
      operationDateRequired: r.dateOperationAMentionner,
      exemptionReferenceRequired: r.referenceExonerationDue,
    }
  }
  it('computes VAT once per rate, not per line', () => {
    const r = totals('2026-04-02', [{ baseCents: 5, rate: 0.2 }, { baseCents: 5, rate: 0.2 }, { baseCents: 1025, rate: 0.055 }, { baseCents: 10000, rate: 0, exempt: true }], '2026-03-31')
    expect(r.perRate).toEqual([{ rate: 0.2, totalExclVatCents: 10, vatCents: 2 }, { rate: 0.055, totalExclVatCents: 1025, vatCents: 56 }])
    expect(r.vatCents).toBe(58)
    expect(r.operationDateRequired).toBe(true)
    expect(r.exemptionReferenceRequired).toBe(true)
  })
  it('handles amounts above 2^31 cents and an operation on the issue day', () => {
    const r = totals('2026-04-02', [{ baseCents: 3_000_000_000, rate: 0.2 }, { baseCents: 1_234_567_890, rate: 0.2 }], '2026-04-02')
    expect(r.vatCents).toBe(846_913_578)
    expect(r.operationDateRequired).toBe(false)
    expect(r.exemptionReferenceRequired).toBe(false)
  })
  it('rounds half away from zero', () => {
    expect(totals('2026-04-02', [{ baseCents: 250, rate: 0.055 }]).vatCents).toBe(14)
  })
})
