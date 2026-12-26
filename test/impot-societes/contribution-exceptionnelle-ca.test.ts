import { describe, expect, it } from 'vitest'
import * as Loi_2025_127_48 from '../../src/modules/Loi_2025_127_48.js'
import { cents, date, integer, money, textInForce } from '../../src/valeurs.js'

const turnover = (asOf: string, turnoverCents: number, length: Loi_2025_127_48.DureeExercice) =>
  cents(Loi_2025_127_48.chiffreDAffaires({ dateAppreciationIn: date(asOf), chiffreAffairesIn: money(turnoverCents), dureeExerciceIn: length }).chiffreAffairesDouzeMois)

describe('turnover brought to twelve months (loi n° 2025-127, art. 48, II)', () => {
  it('brings the turnover of a short or long exercice to twelve months, amounts above 2^31 cents', () => {
    expect(textInForce(Loi_2025_127_48, '2025-02-16')?.version).toBe('Loi202512748_2025_02_16')
    expect(turnover('2025-02-16', 120_000_000_000, Loi_2025_127_48.DureeExercice.MoisEntiers(integer(12)))).toBe(120_000_000_000)
    expect(textInForce(Loi_2025_127_48, '2026-12-13')?.version).toBe('Loi202512748_2026_02_21')
    expect(turnover('2026-12-13', 60_000_000_000, Loi_2025_127_48.DureeExercice.MoisEntiers(integer(6)))).toBe(120_000_000_000)
    expect(turnover('2026-12-31', 73_000_000_000, Loi_2025_127_48.DureeExercice.Jours(integer(200)))).toBe(133_225_000_000)
  })
  it('has no rule before 16 February 2025', () => {
    expect(textInForce(Loi_2025_127_48, '2025-02-15')).toBeNull()
  })
})
