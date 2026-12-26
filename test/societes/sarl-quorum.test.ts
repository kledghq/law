import { describe, expect, it } from 'vitest'
import * as Ccom_l223_30 from '../../src/modules/Ccom_l223_30.js'
import { UNIT, date, optional, percentOf } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

describe('sarlStatutesAmendment: legal quorum (C. com. L223-30 al. 3)', () => {
  const amend = (o: { totalParts?: number; presentParts?: number; votesFor?: number; formedOn?: string; secondCall?: boolean } = {}) =>
    Ccom_l223_30.modificationStatuts({
      dateAppreciationIn: date('2026-06-30'),
      decisionIn: Ccom_l223_30.Decision.AutreModification(UNIT),
      dateConstitutionIn: date(o.formedOn ?? '2010-01-01'),
      optionPourLeRegimeDe2005In: false,
      partsTotalesIn: BigInt(o.totalParts ?? 1000),
      partsPresentesIn: BigInt(o.presentParts ?? 300),
      voixPourIn: BigInt(o.votesFor ?? 200),
      deuxiemeConvocationIn: o.secondCall ?? false,
    })
  const quorum = (r: Ccom_l223_30.ModificationStatuts) => {
    const q = optional(r.quorumLegal)
    return q === null ? null : percentOf(q)
  }

  it('is a quarter on first call, a fifth on second call', () => {
    expect(quorum(amend())).toBe(25)
    expect(quorum(amend({ secondCall: true }))).toBe(20)
  })
  it('is null under the rule of al. 2 (companies formed before 2005 that did not opt)', () => {
    expect(quorum(amend({ formedOn: '2000-01-01', presentParts: 800, votesFor: 800 }))).toBeNull()
  })
  it('counts parts above 2^31', () => {
    const big = TWO_POW_31 * 4
    const r = amend({ totalParts: big, presentParts: big / 4, votesFor: big / 4 })
    expect(quorum(r)).toBe(25)
    expect(r.quorumAtteint).toBe(true)
    expect(r.adoptee).toBe(true)
  })
})
