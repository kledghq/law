import { describe, expect, it } from 'vitest'
import * as Cgi_1586_sexies from '../../src/modules/Cgi_1586_sexies.js'
import { cents, date, money, textInForce } from '../../src/valeurs.js'

type Items = Partial<Omit<Cgi_1586_sexies.ValeurAjouteeGeneraleIn, 'dateAppreciationIn'>>
const zero = money(0)
// The items of I, 1 and 4, all zero unless given.
const valueAdded = (year: number, items: Items) =>
  Cgi_1586_sexies.valeurAjouteeGenerale({
    dateAppreciationIn: date(`${year}-01-01`),
    ventesIn: zero, redevancesIn: zero, plusValuesCourantesIn: zero, refacturationsDeFraisIn: zero, autresProduitsDeGestionCouranteIn: zero,
    productionImmobiliseeRetenueIn: zero, subventionsDExploitationIn: zero, variationDesStocksIn: zero, transfertsDeChargesDeductiblesIn: zero,
    rentreesSurCreancesAmortiesIn: zero, achatsNetsIn: zero, servicesExterieursRetenusIn: zero, taxesSurLeChiffreDAffairesEtAssimileesIn: zero,
    autresChargesDeGestionCouranteIn: zero, dotationsBiensDonnesEnLocationIn: zero, moinsValuesCourantesIn: zero,
    ...items,
  })

describe('CVAE value added (CGI art. 1586 sexies, I, 1, 4 and 7)', () => {
  it('sums turnover and value added, above 2^31 cents, with destocking deducted', () => {
    const r = valueAdded(2026, {
      ventesIn: money(5_000_000_000), refacturationsDeFraisIn: money(10_000_000), autresProduitsDeGestionCouranteIn: money(5_000_000), subventionsDExploitationIn: money(25_000_000),
      variationDesStocksIn: money(-20_000_000), achatsNetsIn: money(3_000_000_000), servicesExterieursRetenusIn: money(500_000_000),
      taxesSurLeChiffreDAffairesEtAssimileesIn: money(10_000_000), autresChargesDeGestionCouranteIn: money(10_000_000),
    })
    expect(cents(r.chiffreAffaires)).toBe(5_010_000_000)
    expect(cents(r.valeurAjoutee)).toBe(1_500_000_000)
    expect(r.plafonnee).toBe(false)
    expect(cents(r.valeurAjouteeRetenue)).toBe(1_500_000_000)
  })
  it('caps a services company at 80 % of turnover', () => {
    const r = valueAdded(2026, { ventesIn: money(100_000_000), servicesExterieursRetenusIn: money(10_000_000) })
    expect(cents(r.valeurAjoutee)).toBe(90_000_000)
    expect(r.plafonnee).toBe(true)
    expect(cents(r.valeurAjouteeRetenue)).toBe(80_000_000)
  })
  it('has no rule before 2014', () => {
    expect(textInForce(Cgi_1586_sexies, '2013-01-01')).toBeNull()
  })
})
