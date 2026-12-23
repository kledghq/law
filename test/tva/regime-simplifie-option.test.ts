import { describe, expect, it } from 'vitest'
import { simplifiedRegimeOption, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('simplifiedRegimeOption (CIBS art. L162-1)', () => {
  it('applies by right, one return per exercice, renunciation possible: first day and today', () => {
    for (const asOf of ['2022-01-01', '2026-12-13']) {
      expect(applied(simplifiedRegimeOption({ asOf, conditionsMet: true }))).toMatchObject({ simplifiedRegime: true, renunciationPossible: true, returnPerExercice: true, version: 'Cibsl1621_2022_01_01' })
    }
    expect(applied(simplifiedRegimeOption({ asOf: '2026-12-13', conditionsMet: true, renounced: true })).simplifiedRegime).toBe(false)
    expect(applied(simplifiedRegimeOption({ asOf: '2026-12-13', conditionsMet: false })).simplifiedRegime).toBe(false)
  })
  it('no renunciation in the 2027 version', () => {
    expect(applied(simplifiedRegimeOption({ asOf: '2027-01-01', conditionsMet: true, renounced: true }))).toMatchObject({ simplifiedRegime: true, renunciationPossible: false, returnPerExercice: false })
  })
  it('has no rule before 2022', () => {
    expect(simplifiedRegimeOption({ asOf: '2021-12-31', conditionsMet: true }).applicable).toBe(false)
  })
})
