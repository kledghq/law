import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import {
  latePaymentDefaultMarginPoints,
  latePaymentPenaltyRate,
} from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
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
