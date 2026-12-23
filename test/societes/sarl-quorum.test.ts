import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { sarlStatutesAmendment } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('sarlStatutesAmendment: legal quorum (C. com. L223-30 al. 3)', () => {
  const base = { asOf: '2026-06-30', decision: 'other' as const, totalParts: 1000, presentParts: 300, votesFor: 200, formedOn: '2010-01-01' }
  it('is a quarter on first call, a fifth on second call', () => {
    expect(applied(sarlStatutesAmendment(base)).legalQuorumPercent).toBe(25)
    expect(applied(sarlStatutesAmendment({ ...base, secondCall: true })).legalQuorumPercent).toBe(20)
  })
  it('is null under the rule of al. 2 (companies formed before 2005 that did not opt)', () => {
    expect(applied(sarlStatutesAmendment({ ...base, formedOn: '2000-01-01', presentParts: 800, votesFor: 800 })).legalQuorumPercent).toBeNull()
  })
  it('counts parts above 2^31', () => {
    const big = TWO_POW_31 * 4
    const r = applied(sarlStatutesAmendment({ ...base, totalParts: big, presentParts: big / 4, votesFor: big / 4 }))
    expect(r).toMatchObject({ legalQuorumPercent: 25, quorumMet: true, adopted: true })
  })
})
