/**
 * Figures of corporate tax, remuneration, group, payroll tax and local taxes
 * that Kledg read back from the rules (its LAW-MISSING notes), read from the
 * Catala that applies them: the first day in force, the day before, and
 * today (2026-12-13).
 */

import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import { patronageReductionRules } from '../src/api/is-resultat.js'

const TODAY = '2026-12-13'
const E = 100 // one euro in cents

function on<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('corporate tax figures', () => {
  it('patronageReductionRules: 60 %, 40 % above 2 M€, 5 per mille or 20 000 €, declaration above 10 000 €', () => {
    expect(patronageReductionRules({ asOf: '2018-12-30' }).applicable).toBe(false)
    expect(on(patronageReductionRules({ asOf: '2018-12-31' }))).toMatchObject({ ratePercent: 60, secondRatePercent: 60, turnoverCeilingPerMille: 5, amountCeilingCents: 0, declarationProvided: true })
    expect(on(patronageReductionRules({ asOf: '2019-12-31' }))).toMatchObject({ amountCeilingCents: 10_000 * E, secondRatePercent: 60 })
    expect(on(patronageReductionRules({ asOf: '2020-12-30' })).secondRatePercent).toBe(60)
    expect(on(patronageReductionRules({ asOf: '2020-12-31' }))).toMatchObject({ amountCeilingCents: 20_000 * E, secondRatePercent: 40, secondRateFromCents: 2_000_000 * E })
    const today = on(patronageReductionRules({ asOf: TODAY }))
    expect(today).toMatchObject({ ratePercent: 60, secondRatePercent: 40, secondRateFromCents: 2_000_000 * E, turnoverCeilingPerMille: 5, amountCeilingCents: 20_000 * E, declarationProvided: true, declarationAboveCents: 10_000 * E })
    expect(today.sources[0]!.url).toContain('LEGIARTI')
    expect(on(patronageReductionRules({ asOf: '2027-01-01' })).declarationProvided).toBe(false)
  })
})
