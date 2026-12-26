import { describe, expect, it } from 'vitest'
import * as Cibs_l162_1 from '../../src/modules/Cibs_l162_1.js'
import { date, textInForce } from '../../src/valeurs.js'

const regime = (day: string, conditionsMet: boolean, renounced = false) =>
  Cibs_l162_1.regime({ dateAppreciationIn: date(day), conditionsRempliesIn: conditionsMet, renonciationIn: renounced })

describe('régime simplifié: application and renunciation (CIBS art. L162-1)', () => {
  it('applies by right, one return per exercice, renunciation possible: first day and today', () => {
    for (const day of ['2022-01-01', '2026-12-13']) {
      expect(textInForce(Cibs_l162_1, day)?.version).toBe('Cibsl1621_2022_01_01')
      expect(regime(day, true)).toMatchObject({ regimeSimplifie: true, renonciationPossible: true, declarationParExercice: true })
    }
    expect(regime('2026-12-13', true, true).regimeSimplifie).toBe(false)
    expect(regime('2026-12-13', false).regimeSimplifie).toBe(false)
  })
  it('no renunciation in the 2027 version', () => {
    expect(textInForce(Cibs_l162_1, '2027-01-01')?.version).toBe('Cibsl1621_2027_01_01')
    expect(regime('2027-01-01', true, true)).toMatchObject({ regimeSimplifie: true, renonciationPossible: false, declarationParExercice: false })
  })
  it('has no rule before 2022', () => {
    expect(textInForce(Cibs_l162_1, '2021-12-31')).toBeNull()
  })
})
