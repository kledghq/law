import { describe, expect, it } from 'vitest'
import { invoiceNumbering, invoiceVatTotals } from '../../src/index.js'

const applied = <T extends { applicable: boolean }>(r: T) => {
  if (!r.applicable) throw new Error('not applicable')
  return r as Extract<T, { applicable: true }>
}

describe('invoiceNumbering (CGI ann. II art. 242 nonies A, I, 7°)', () => {
  it('accepts a continuous chronological series', () => {
    expect(applied(invoiceNumbering({ asOf: '2026-03-31', numbers: [41, 42, 43], issueDates: ['2026-03-01', '2026-03-01', '2026-03-31'] }))).toMatchObject({ continuous: true, chronological: true })
  })
  it('flags a gap and an earlier issue date', () => {
    expect(applied(invoiceNumbering({ asOf: '2026-03-31', numbers: [41, 43], issueDates: ['2026-03-02', '2026-03-01'] }))).toMatchObject({ continuous: false, chronological: false })
  })
  it('has no rule before 26 April 2013', () => {
    expect(invoiceNumbering({ asOf: '2013-04-25', numbers: [1], issueDates: ['2013-04-25'] }).applicable).toBe(false)
  })
})

describe('invoiceVatTotals (CGI ann. II art. 242 nonies A, I, 10° to 12°)', () => {
  it('computes VAT once per rate, not per line', () => {
    const r = applied(invoiceVatTotals({
      issueDate: '2026-04-02',
      operationDate: '2026-03-31',
      lines: [{ baseCents: 5, rate: 0.2 }, { baseCents: 5, rate: 0.2 }, { baseCents: 1025, rate: 0.055 }, { baseCents: 10000, rate: 0, exempt: true }],
    }))
    expect(r.perRate).toEqual([{ rate: 0.2, totalExclVatCents: 10, vatCents: 2 }, { rate: 0.055, totalExclVatCents: 1025, vatCents: 56 }])
    expect(r.vatCents).toBe(58)
    expect(r.operationDateRequired).toBe(true)
    expect(r.exemptionReferenceRequired).toBe(true)
  })
  it('handles amounts above 2^31 cents and an operation on the issue day', () => {
    const r = applied(invoiceVatTotals({ issueDate: '2026-04-02', operationDate: '2026-04-02', lines: [{ baseCents: 3_000_000_000, rate: 0.2 }, { baseCents: 1_234_567_890, rate: 0.2 }] }))
    expect(r.vatCents).toBe(846_913_578)
    expect(r.operationDateRequired).toBe(false)
    expect(r.exemptionReferenceRequired).toBe(false)
  })
  it('rounds half away from zero', () => {
    expect(applied(invoiceVatTotals({ issueDate: '2026-04-02', lines: [{ baseCents: 250, rate: 0.055 }] })).vatCents).toBe(14)
  })
})
