import { describe, expect, it } from 'vitest'
import * as Cgi_1519_d from '../../src/modules/Cgi_1519_d.js'
import * as Cgi_1519_e from '../../src/modules/Cgi_1519_e.js'
import * as Cgi_1519_f from '../../src/modules/Cgi_1519_f.js'
import * as Cgi_1519_g from '../../src/modules/Cgi_1519_g.js'
import * as Cgi_1519_h from '../../src/modules/Cgi_1519_h.js'
import { UNIT, cents, date, decimal, int, integer, isoDate, percentOf, textInForce, type Decimal } from '../../src/valeurs.js'

// The IFER of a year is read on 31 December of that year (each version published in the year holds that year's tariff).
const endOf = (year: number) => date(`${year}-12-31`)
// A tariff in euros per unit with cents, as cents.
const tariffCents = (d: Decimal) => percentOf(d)
const wind = (year: number, kw: number) => Cgi_1519_d.impositionEolienne({ dateAppreciationIn: endOf(year), puissanceKwIn: decimal(kw) })
const photovoltaic = (year: number, kw: number, commissionedOn: string) =>
  Cgi_1519_f.impositionCentrale({
    dateAppreciationIn: endOf(year), origineIn: Cgi_1519_f.Origine.Photovoltaique(UNIT), puissanceKwIn: decimal(kw),
    dateMiseEnServiceIn: date(commissionedOn), autoconsommationIn: false, concessionResilieeAnneePrecedenteIn: false,
  })
const transformer = (year: number, kv: number) => Cgi_1519_g.impositionTransformateur({ dateAppreciationIn: endOf(year), reseauPublicIn: true, tensionAmontKvIn: decimal(kv) })

describe('ifer', () => {
  it('has no rule before the versions of May 2017 (CGI art. 1519 D)', () => {
    expect(textInForce(Cgi_1519_d, '2016-12-31')).toBeNull()
  })

  it('wind turbines: tariff per kW of the year, declaration on the second working day after 1 May (CGI art. 1519 D)', () => {
    const r = wind(2026, 12000)
    expect(r.assujetti).toBe(true)
    expect(tariffCents(r.tarif)).toBe(862)
    expect(int(r.anneeDuTarif)).toBe(2026)
    expect(cents(r.montant)).toBe(10344000)
    expect(isoDate(r.dateLimiteDeclaration)).toBe('2026-05-05')
    expect(textInForce(Cgi_1519_d, '2026-12-31')?.version).toBe('Cgi1519d2026_07_01')
  })

  it('tariff year: the last version published in the year (CGI art. 1519 D)', () => {
    const r = wind(2018, 100)
    expect(tariffCents(r.tarif)).toBe(747)
    expect(int(r.anneeDuTarif)).toBe(2018)
  })

  it('below 100 kW nothing is due (CGI art. 1519 F)', () => {
    const r = photovoltaic(2024, 99, '2015-01-01')
    expect(r.assujetti).toBe(false)
    expect(cents(r.montant)).toBe(0)
  })

  it('photovoltaic plant commissioned after 2021: reduced tariff (CGI art. 1519 F)', () => {
    expect(photovoltaic(2024, 500, '2022-06-01').tarifReduit).toBe(true)
  })

  it('adds the installations, a total above 2^31 cents (CGI art. 1519 D, E, G and H)', () => {
    const d = endOf(2026)
    const amounts = [
      cents(wind(2026, 3_000_000).montant),
      cents(transformer(2026, 400).montant),
      cents(
        Cgi_1519_h.impositionStation({
          dateAppreciationIn: d, categorieIn: Cgi_1519_h.Categorie.Station(UNIT), nouvelleIn: false, rangAnneeImpositionIn: integer(1),
          zoneBlancheIn: false, zoneSansHautDebitIn: false, montagne2017_2020In: false, amenagementNumeriqueIn: false, radioLocaleIn: false, nombreUtilisateursIn: integer(1),
        }).montant,
      ),
      cents(Cgi_1519_e.impositionThermique({ dateAppreciationIn: d, puissanceMwIn: decimal(100), autoconsommationIn: false }).montant),
    ]
    expect(amounts[0]).toBe(862 * 3_000_000)
    expect(amounts[1]).toBe(17058700)
    expect(amounts.reduce((s, a) => s + a, 0)).toBeGreaterThan(2 ** 31)
  })

  it('a transformer of 50 kV or less owes nothing (CGI art. 1519 G)', () => {
    expect(cents(transformer(2026, 50).montant)).toBe(0)
  })
})
