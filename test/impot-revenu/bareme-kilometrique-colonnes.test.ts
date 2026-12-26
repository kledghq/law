import { describe, expect, it } from 'vitest'
import * as Cgian4_6_b from '../../src/modules/Cgian4_6_b.js'
import { date, decimal, integer, textInForce } from '../../src/valeurs.js'

type Vehicle = 'Automobile' | 'Motocyclette' | 'Cyclomoteur'

// The scale of the income of a year is the one in force on 31 December of the next year.
const column = (vehicle: Vehicle, fiscalPower: number, year = 2025) =>
  Cgian4_6_b.fraisKilometriques({
    dateAppreciationIn: date(`${year + 1}-12-31`),
    categorieIn: Cgian4_6_b.Categorie[vehicle](null),
    puissanceIn: integer(fiscalPower),
    distanceIn: decimal(1_000),
    electriqueIn: false,
  }).puissanceDeLaLigne.tag

describe('Cgian4_6_b.fraisKilometriques: heading of the row (CGI ann. IV art. 6 B)', () => {
  it('names the power column of a car', () => {
    expect(column('Automobile', 2)).toBe('TroisCVEtMoins')
    expect(column('Automobile', 4)).toBe('QuatreCV')
    expect(column('Automobile', 6)).toBe('SixCV')
    expect(column('Automobile', 11)).toBe('SeptCVEtPlus')
  })
  it('names the column of a motorcycle, none for a moped', () => {
    expect(column('Motocyclette', 2)).toBe('UnOuDeuxCV')
    expect(column('Motocyclette', 5)).toBe('TroisQuatreOuCinqCV')
    expect(column('Motocyclette', 6)).toBe('PlusDeCinqCV')
    expect(column('Cyclomoteur', 0)).toBe('ToutesPuissances')
  })
  it('is the same in the first scale held', () => {
    expect(column('Automobile', 5, 2012)).toBe('CinqCV')
    expect(textInForce(Cgian4_6_b, '2012-12-31')).toBeNull()
  })
})
