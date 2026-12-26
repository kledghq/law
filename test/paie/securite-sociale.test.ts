import { describe, expect, it } from 'vitest'
import * as Securite_sociale_d242_19 from '../../src/modules/Securite_sociale_d242_19.js'
import * as Arrete_2025_12_22_143451_1 from '../../src/modules/Arrete_2025_12_22_143451_1.js'
import * as Arrete_2026_11_18_159295_1 from '../../src/modules/Arrete_2026_11_18_159295_1.js'
import { cents, date, int, textInForce } from '../../src/valeurs.js'

// The plafond de la sécurité sociale in force on a day: the values of the
// décret or arrêté of the year (CSS L241-3, D242-17), completed by CSS D242-19.
const pass = (day: string) => Securite_sociale_d242_19.plafondDuJour({ dateAppreciationIn: date(day) })

function values(day: string) {
  const r = pass(day)
  if (!r.applicable) throw new Error(`no PASS on ${day}`)
  return {
    yearlyCents: cents(r.valeurAnnuelle),
    monthlyCents: cents(r.valeurMensuelle),
    dailyCents: cents(r.valeurJournaliere),
    hourlyCents: cents(r.valeurHoraire),
    provisional: r.provisoire,
    year: int(r.anneeDuTexte),
    text: r.texteDuPlafond.tag,
  }
}

describe('socialSecurityCeiling', () => {
  it('gives the PASS of each year', () => {
    expect(values('2026-06-30')).toMatchObject({ yearlyCents: 4_806_000, monthlyCents: 400_500, dailyCents: 22_000, hourlyCents: 3_000, text: 'Plafond2026' })
    expect(values('2025-12-31').yearlyCents).toBe(4_710_000)
    expect(values('2024-01-01').yearlyCents).toBe(4_636_800)
    expect(values('2023-01-01').yearlyCents).toBe(4_399_200)
  })
  it('covers every year from 2014 by its arrêté', () => {
    const monthly: Record<number, number> = { 2014: 3_129, 2015: 3_170, 2016: 3_218, 2017: 3_269, 2018: 3_311, 2019: 3_377, 2020: 3_428, 2021: 3_428, 2022: 3_428, 2023: 3_666, 2024: 3_864, 2025: 3_925, 2026: 4_005, 2027: 4_075 }
    for (const [year, euros] of Object.entries(monthly)) {
      const r = values(`${year}-07-01`)
      expect(r.monthlyCents).toBe(euros * 100)
      expect(r.yearlyCents).toBe(euros * 1_200)
      expect(r.provisional).toBe(false)
      expect(r.text).toBe(`Plafond${year}`)
    }
    expect(values('2014-01-01')).toMatchObject({ monthlyCents: 312_900, dailyCents: 17_200 })
    expect(values('2013-12-31')).toMatchObject({ monthlyCents: 308_600, dailyCents: 17_000 })
  })
  it('covers 2002 to 2013 by the décret or arrêté of each year', () => {
    // monthly, daily, hourly, yearly (euros); yearly set by the text from 2008 to 2012, twelve months before.
    const table: Record<number, [number, number, number, number]> = {
      2002: [2_352, 109, 14, 28_224], 2003: [2_432, 112, 14, 29_184], 2004: [2_476, 114, 15, 29_712], 2005: [2_516, 116, 15, 30_192],
      2006: [2_589, 143, 19, 31_068], 2007: [2_682, 148, 20, 32_184], 2008: [2_773, 153, 21, 33_276], 2009: [2_859, 157, 21, 34_308],
      2010: [2_885, 159, 22, 34_620], 2011: [2_946, 162, 22, 35_352], 2012: [3_031, 167, 23, 36_372], 2013: [3_086, 170, 23, 37_032],
    }
    for (const [year, [monthly, daily, hourly, yearly]] of Object.entries(table)) {
      for (const day of [`${year}-01-01`, `${year}-12-31`]) {
        expect(values(day)).toMatchObject({ monthlyCents: monthly * 100, dailyCents: daily * 100, hourlyCents: hourly * 100, yearlyCents: yearly * 100, provisional: false, text: `Plafond${year}` })
      }
    }
    // 2013: hourly and yearly values from D242-19 (version of 2012).
    expect(pass('2013-06-30').selonCetArticle).toBe(true)
    expect(textInForce(Securite_sociale_d242_19, '2013-06-30')?.text?.source).toBe('LEGIARTI000025103320')
    // 2012: article 2 of the arrêté sets the hourly and yearly values itself.
    expect(pass('2012-06-30').selonCetArticle).toBe(false)
    expect(values('2016-06-30')).toMatchObject({ hourlyCents: 2_400 })
    expect(pass('2001-12-31').applicable).toBe(false)
  })
  it('names the arrêté of the year', () => {
    // Arrêté du 22 décembre 2025 for 2026; arrêté du 18 novembre 2026 for 2027.
    expect(values('2026-01-01').text).toBe('Plafond2026')
    expect(Arrete_2025_12_22_143451_1.plafondSecuriteSociale({ dateAppreciationIn: date('2026-01-01') }).enVigueur).toBe(true)
    expect(values('2027-01-01').text).toBe('Plafond2027')
    expect(Arrete_2026_11_18_159295_1.plafondSecuriteSociale({ dateAppreciationIn: date('2027-01-01') }).enVigueur).toBe(true)
  })
  it('says when a year has no arrêté yet and carries the last value', () => {
    const later = values('2028-03-01')
    expect(later).toMatchObject({ yearlyCents: 4_890_000, provisional: true, year: 2027, text: 'Plafond2027' })
    expect(values('2027-12-31').provisional).toBe(false)
  })
  it('has no value before the first one held', () => {
    expect(pass('1990-01-01').applicable).toBe(false)
    expect(pass('1990-01-01').texteDuPlafond.tag).toBe('AucunPlafond')
  })
})
