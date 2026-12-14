import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import {
  latePaymentDefaultMarginPoints,
  latePaymentPenaltyRate,
  vatRefund3519,
} from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

function held<T extends { available: boolean }>(r: T): Extract<T, { available: true }> {
  if (!r.available) throw new Error('no form for this millésime')
  return r as Extract<T, { available: true }>
}

describe('latePaymentDefaultMarginPoints (C. com. L441-10, II)', () => {
  it('is 10 points from the first day of L441-10, in both versions', () => {
    for (const asOf of ['2019-04-26', '2026-12-31', '2027-01-01']) {
      const r = applied(latePaymentDefaultMarginPoints({ asOf }))
      expect(r.marginPoints).toBe(10)
      expect(r.margin).toBeCloseTo(0.1, 12)
    }
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2026-12-31' })).version).toBe('Ccom2019')
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2027-01-01' })).version).toBe('Ccom2027')
  })

  it('cites L441-10, II', () => {
    const r = applied(latePaymentDefaultMarginPoints({ asOf: '2027-01-01' }))
    expect(r.sources[0].label).toContain('L441-10, II')
    expect(r.sources[0].url).toContain('LEGIARTI000054567689')
  })

  it('is not applicable before L441-10', () => {
    expect(latePaymentDefaultMarginPoints({ asOf: '2019-04-25' }).applicable).toBe(false)
  })

  it('does not need the legal interest rate of the semester', () => {
    // No arrêté of the legal interest rate is held this far ahead: the penalty rate is not applicable, the margin is.
    expect(latePaymentPenaltyRate({ asOf: '2030-03-15', ecbRate: 0.02 }).applicable).toBe(false)
    expect(applied(latePaymentDefaultMarginPoints({ asOf: '2030-03-15' })).marginPoints).toBe(10)
  })

  it('is the margin latePaymentPenaltyRate adds to the ECB rate', () => {
    const r = applied(latePaymentPenaltyRate({ asOf: '2026-03-15', ecbRate: 0.0215 }))
    expect(r.rate - 0.0215).toBeCloseTo(applied(latePaymentDefaultMarginPoints({ asOf: '2026-03-15' })).margin, 12)
  })
})

describe('vatRefund3519: the notarised mandate threshold', () => {
  it('prints 5 300 €: a mandate for more is an acte authentique', () => {
    const at = held(vatRefund3519({ millesime: 2017, filing: 'interim', refundRequestedCents: 530_000, creditCents: 1_000_000 }))
    expect(at.notarisedMandateAbove).toBe(5300)
    expect(at.notarisedMandateRequired).toBe(false)
    const above = held(vatRefund3519({ millesime: 2017, filing: 'interim', refundRequestedCents: 530_100, creditCents: 1_000_000 }))
    expect(above.notarisedMandateRequired).toBe(true)
  })

  it('handles amounts above 2^31 cents', () => {
    const r = held(vatRefund3519({ millesime: 2017, filing: 'yearEnd', refundRequestedCents: 3_000_000_000, creditCents: 3_000_000_000 }))
    expect(r.boxR).toBe(30_000_000)
    expect(r.notarisedMandateRequired).toBe(true)
  })
})
