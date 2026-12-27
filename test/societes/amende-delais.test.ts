import { describe, expect, it } from 'vitest'
import * as Ccom_l441_16 from '../../src/modules/Ccom_l441_16.js'
import { absent, cents, date, present, textInForce } from '../../src/valeurs.js'

const fine = (day: string, legalPerson: boolean, repeatOf?: string) =>
  Ccom_l441_16.amende({
    dateAppreciationIn: date(day),
    personneMoraleIn: legalPerson,
    manquementIn: Ccom_l441_16.Manquement.DelaiL441_10(null),
    premiereSanctionDefinitiveIn: repeatOf ? present(date(repeatOf)) : absent,
  })

describe('administrative fine of the payment terms (C. com. L441-16)', () => {
  it('caps the fine at 2 M€ for a company and 75 000 € for a natural person', () => {
    expect(cents(fine('2026-12-27', true).plafond)).toBe(200_000_000)
    expect(cents(fine('2026-12-27', false).plafond)).toBe(7_500_000)
  })
  it('doubles the cap on a repeat within two years of the first final decision', () => {
    expect(cents(fine('2026-06-30', true, '2025-03-15').plafond)).toBe(400_000_000)
    expect(cents(fine('2027-03-16', true, '2025-03-15').plafond)).toBe(200_000_000)
    expect(cents(fine('2026-06-30', false, '2025-03-15').plafond)).toBe(15_000_000)
  })
  it('has no rule before 26 April 2019', () => {
    expect(textInForce(Ccom_l441_16, '2019-04-25')).toBeNull()
    expect(fine('2019-04-25', true).applicable).toBe(false)
  })
})
