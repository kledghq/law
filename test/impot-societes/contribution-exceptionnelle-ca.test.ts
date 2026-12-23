import { describe, expect, it } from 'vitest'
import { exceptionalContributionTurnover, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('exceptionalContributionTurnover (loi n° 2025-127, art. 48, II)', () => {
  it('brings the turnover of a short or long exercice to twelve months, amounts above 2^31 cents', () => {
    expect(applied(exceptionalContributionTurnover({ asOf: '2025-02-16', turnoverCents: 120_000_000_000, length: { months: 12 } }))).toMatchObject({ turnoverCents: 120_000_000_000, version: 'Loi202512748_2025_02_16' })
    expect(applied(exceptionalContributionTurnover({ asOf: '2026-12-13', turnoverCents: 60_000_000_000, length: { months: 6 } }))).toMatchObject({ turnoverCents: 120_000_000_000, version: 'Loi202512748_2026_02_21' })
    expect(applied(exceptionalContributionTurnover({ asOf: '2026-12-31', turnoverCents: 73_000_000_000, length: { days: 200 } })).turnoverCents).toBe(133_225_000_000)
  })
  it('has no rule before 16 February 2025', () => {
    expect(exceptionalContributionTurnover({ asOf: '2025-02-15', turnoverCents: 1, length: { months: 12 } }).applicable).toBe(false)
  })
})
