import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { carryBackEarlyRefundInterest } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('carryBackEarlyRefundInterest (CGI art. 220 quinquies, I)', () => {
  it('counts whole months from the month after the request to the end of the five years', () => {
    const r = applied(carryBackEarlyRefundInterest({ asOf: '2022-12-31', claimCents: eur(100_000), requestOn: '2025-03-31', legalInterestPercent: 4 }))
    expect(r).toMatchObject({ from: '2025-04-01', to: '2027-12-31', months: 33, interestCents: eur(11_000), refundCents: eur(89_000) })
  })
  it('takes one month for a request in November of the last year, and amounts above 2^31 cents', () => {
    const r = applied(carryBackEarlyRefundInterest({ asOf: '2020-12-31', claimCents: eur(30_000_000), requestOn: '2025-11-15', legalInterestPercent: 3.71 }))
    expect(r.months).toBe(1)
    expect(r.interestCents).toBe(eur(92_750))
    expect(r.refundCents).toBeGreaterThan(TWO_POW_31)
  })
  it('gives no interest after the term', () => {
    expect(applied(carryBackEarlyRefundInterest({ asOf: '2020-12-31', claimCents: eur(1_000), requestOn: '2026-01-10', legalInterestPercent: 4 })).interestCents).toBe(0)
  })
  it('has no rule before the wording of 2013', () => {
    expect(carryBackEarlyRefundInterest({ asOf: '2013-06-06', claimCents: 1, requestOn: '2014-01-01', legalInterestPercent: 1 }).applicable).toBe(false)
    expect(() => carryBackEarlyRefundInterest({ asOf: '2022-12-31', claimCents: 1, requestOn: '2025-01-01', legalInterestPercent: 4.123456 })).toThrow(RangeError)
  })
})
