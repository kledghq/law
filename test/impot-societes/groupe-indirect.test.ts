import { describe, expect, it } from 'vitest'
import { groupIndirectHolding, groupMemberExercice, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('groupIndirectHolding', () => {
  it('counts an intermediate company held at 95 % as held in full', () => {
    expect(applied(groupIndirectHolding({ asOf: '2026-12-31', chains: [[0.96, 0.96]] }))).toMatchObject({ holdingRate: 0.96, thresholdMet: true })
    expect(applied(groupIndirectHolding({ asOf: '2026-12-31', chains: [[0.94, 0.99]] }))).toMatchObject({ holdingRate: 0.9306, thresholdMet: false })
  })

  it('adds the direct share and the chains', () => {
    const r = applied(groupIndirectHolding({ asOf: '2026-12-31', directShare: 0.5, chains: [[0.95, 0.5]] }))
    expect(r.holdingRate).toBe(1)
    expect(r.sources[0].url).toContain('LEGIARTI000031391602')
  })

  it('multiplies the rates for the capital of the parent since 2015-10-29', () => {
    expect(applied(groupIndirectHolding({ asOf: '2026-12-31', chains: [[0.96, 0.99]], parentCapital: true })).holdingRate).toBeCloseTo(0.9504, 10)
    expect(applied(groupIndirectHolding({ asOf: '2015-10-28', chains: [[0.96, 0.99]], parentCapital: true })).holdingRate).toBe(0.99)
  })

  it('has no rule before 2012-11-16', () => {
    expect(groupIndirectHolding({ asOf: '2012-11-15', chains: [] }).applicable).toBe(false)
  })
})

describe('groupMemberExercice', () => {
  const same = { asOf: '2026-12-31', subjectToCorporateTax: true, opening: '2026-01-01', closing: '2026-12-31', parentOpening: '2026-01-01', parentClosing: '2026-12-31' }
  it('needs the same twelve-month exercice as the parent', () => {
    expect(applied(groupMemberExercice(same)).compliant).toBe(true)
    expect(applied(groupMemberExercice({ ...same, parentOpening: '2025-07-01', parentClosing: '2026-06-30' })).compliant).toBe(false)
    expect(applied(groupMemberExercice({ ...same, subjectToCorporateTax: false })).compliant).toBe(false)
  })

  it('admits another length once per option', () => {
    const short = { ...same, asOf: '2026-09-30', closing: '2026-09-30', parentClosing: '2026-09-30' }
    expect(applied(groupMemberExercice(short))).toMatchObject({ twelveMonths: false, compliant: true })
    expect(applied(groupMemberExercice({ ...short, exceptionAlreadyUsed: true })).compliant).toBe(false)
  })
})
