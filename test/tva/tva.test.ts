import { describe, expect, it } from 'vitest'
import * as Cgi_278 from '../../src/modules/Cgi_278.js'
import * as Cgi_278_0_bis from '../../src/modules/Cgi_278_0_bis.js'
import * as Cgi_279 from '../../src/modules/Cgi_279.js'
import * as Cgi_293_d from '../../src/modules/Cgi_293_d.js'
import * as Cgi_296 from '../../src/modules/Cgi_296.js'
import * as Cgi_296_bis from '../../src/modules/Cgi_296_bis.js'
import * as Cgi_297 from '../../src/modules/Cgi_297.js'
import * as Cgi_298 from '../../src/modules/Cgi_298.js'
import * as Cgian2_205 from '../../src/modules/Cgian2_205.js'
import * as Cgian2_206 from '../../src/modules/Cgian2_206.js'
import * as Cgian4_39 from '../../src/modules/Cgian4_39.js'
import * as Cibs_a161_29 from '../../src/modules/Cibs_a161_29.js'
import * as Cibs_a161_30 from '../../src/modules/Cibs_a161_30.js'
import * as Cibs_l213_151 from '../../src/modules/Cibs_l213_151.js'
import * as Cibs_l213_167 from '../../src/modules/Cibs_l213_167.js'
import * as Cibs_l213_190 from '../../src/modules/Cibs_l213_190.js'
import * as Cibs_l213_212 from '../../src/modules/Cibs_l213_212.js'
import * as Cibs_l213_230 from '../../src/modules/Cibs_l213_230.js'
import * as Cibs_l221_38 from '../../src/modules/Cibs_l221_38.js'
import * as Cibs_l233_13 from '../../src/modules/Cibs_l233_13.js'
import { CatalaError, cents, date, decimal, int, integer, isoDate, money, optional, percentOf, textInForce, type Decimal } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('coefficient de déduction (CGI ann. II art. 206)', () => {
  const coefficient = (day: string, usage: Cgian2_206.UsageOperations, o: { deductible?: number; taxable?: number; liability?: number; liableDuringYear?: boolean } = {}) =>
    Cgian2_206.coefficientDeduction({
      ...on(day),
      coefficientAssujettissementIn: decimal(o.liability ?? 1),
      usageIn: usage,
      chiffreAffairesOuvrantDroitIn: money(o.deductible ?? 0),
      chiffreAffairesImposableIn: money(o.taxable ?? 0),
      coefficientAdmissionIn: decimal(1),
      redevableEnCoursDAnneeIn: o.liableDuringYear ?? false,
    })
  const mixed = Cgian2_206.UsageOperations.Mixte(null)
  it('rounds the taxation coefficient up to the second decimal', () => {
    const r = coefficient('2025-12-31', mixed, { deductible: 5_333_000, taxable: 10_000_000 })
    expect(percentOf(r.taxation)).toBe(54)
    expect(percentOf(r.coefficient)).toBe(54)
    expect(isoDate(r.dateLimiteArrete)).toBe('2026-04-24')
  })
  it('rounds the product up again', () => {
    expect(percentOf(coefficient('2025-12-31', mixed, { deductible: 8_400_000, taxable: 10_000_000, liability: 0.66 }).coefficient)).toBe(56)
  })
  it('is 1 or 0 for a single use, and gives the later deadline for a new liable', () => {
    expect(percentOf(coefficient('2025-12-31', Cgian2_206.UsageOperations.NonOuvrantDroit(null)).coefficient)).toBe(0)
    const r = coefficient('2025-12-31', Cgian2_206.UsageOperations.OuvrantDroit(null), { liableDuringYear: true })
    expect(percentOf(r.coefficient)).toBe(100)
    expect(isoDate(r.dateLimiteArrete)).toBe('2026-12-30')
  })
  it('handles turnovers above 2^31 cents', () => {
    expect(percentOf(coefficient('2025-12-31', mixed, { deductible: 1, taxable: 2 ** 33 }).taxation)).toBe(1)
  })
  it('has no rule before 2023', () => {
    expect(textInForce(Cgian2_206, '2022-12-31')).toBeNull()
  })
})

describe('VAT deductible (CGI ann. II art. 205)', () => {
  it('applies the coefficient, rounded to the cent', () => {
    const deductible = (vat: number, percent: number) => cents(Cgian2_205.taxeDeductible({ ...on('2025-12-31'), taxeIn: money(vat), coefficientDeductionIn: decimal(percent / 100) }).taxeDeductible)
    expect(deductible(78_400, 45)).toBe(35_280)
    expect(deductible(2 ** 33, 57)).toBe(4_896_262_717)
  })
})

describe('VAT on fuel (CGI art. 298, 4, 1°; CIBS art. L221-38 from 2027)', () => {
  const fuel = (carburant: Cgi_298.Carburant, excluded: boolean, vat: number) =>
    Cgi_298.deductionCarburant({ ...on('2026-06-30'), carburantIn: carburant, vehiculeExcluIn: excluded, horsLimitationIn: false, taxeIn: money(vat) })
  it('keeps 80 % on diesel and petrol of a passenger car, 50 % on gas', () => {
    const r = fuel(Cgi_298.Carburant.Gazole(null), true, 1_235)
    expect(percentOf(r.fractionNonDeductible)).toBe(20)
    expect(cents(r.taxeDeductible)).toBe(988)
    expect(cents(fuel(Cgi_298.Carburant.GazDePetroleLiquefie(null), true, 1_000).taxeDeductible)).toBe(500)
  })
  it('deducts all for a utility vehicle and nothing on lubricants of a car until 2026', () => {
    expect(cents(fuel(Cgi_298.Carburant.Gazole(null), false, 1_000).taxeDeductible)).toBe(1_000)
    expect(cents(fuel(Cgi_298.Carburant.Lubrifiant(null), true, 1_000).taxeDeductible)).toBe(0)
  })
  it('follows CIBS L221-38 from 2027', () => {
    expect(textInForce(Cibs_l221_38, '2027-03-31')?.version).toBe('Cibsl22138_2027_01_01')
    const r = Cibs_l221_38.deductionCarburant({ ...on('2027-03-31'), categorieIn: Cibs_l221_38.CategorieCarburant.Essences(null), vehiculeExcluIn: true, exceptionL221_39In: false, taxeIn: money(2 ** 33) })
    expect(cents(r.taxeDeductible)).toBe(6_871_947_674)
    // CIBS L221-38 names fuels only: no category for lubricants.
    expect(Object.keys(Cibs_l221_38.CategorieCarburant)).not.toContain('Lubrifiants')
  })
})

describe('franchise ceilings of the first year (CGI art. 293 D, III; CIBS art. L233-13)', () => {
  const prorated = (M: typeof Cgi_293_d | typeof Cibs_l233_13, day: string, year: number, start: string, ceiling: number) =>
    cents(M.plafondAjuste({ ...on(day), anneeIn: integer(year), debutActiviteIn: date(start), plafondIn: money(ceiling) }).plafondAjuste)
  it('prorates the ceiling of the first year by days left', () => {
    expect(prorated(Cgi_293_d, '2026-06-30', 2026, '2026-07-01', 3_750_000)).toBe(1_890_411)
    expect(prorated(Cgi_293_d, '2024-12-31', 2024, '2024-03-01', 8_500_000)).toBe(7_106_557)
  })
  it('keeps the whole ceiling the following years', () => {
    expect(prorated(Cgi_293_d, '2026-06-30', 2026, '2025-07-01', 3_750_000)).toBe(3_750_000)
  })
  it('follows CIBS L233-13 from 2027, above 2^31 cents', () => {
    expect(textInForce(Cgi_293_d, '2027-06-30')).toBeNull()
    expect(textInForce(Cibs_l233_13, '2027-06-30')?.version).toBe('Cibsl23313_2027_01_01')
    expect(prorated(Cibs_l233_13, '2027-06-30', 2027, '2027-12-31', 2 ** 33)).toBe(23_534_067)
  })
})

const T = Cibs_l213_151.Territoire
const percents = (rs: readonly Decimal[]) => rs.map(percentOf)
/** The particular rates of a territory, highest first, each once. */
const particular = (rs: readonly { corse: readonly Decimal[]; outreMer: readonly Decimal[] }[], corsica: boolean) =>
  [...new Set(rs.flatMap((r) => percents(corsica ? r.corse : r.outreMer)))].sort((a, b) => b - a)
const particularCibs = (day: string, corsica: boolean) =>
  particular([Cibs_l213_167.tauxParticuliers(on(day)), Cibs_l213_190.tauxParticuliers(on(day)), Cibs_l213_212.tauxParticuliers(on(day)), Cibs_l213_230.tauxParticuliers(on(day))], corsica)

describe('VAT rates (CGI art. 278, 279, 278-0 bis and 296; CIBS art. L213-151 from 2027)', () => {
  it('gives the mainland rates of the CGI until 2026', () => {
    expect(textInForce(Cgi_278, '2026-12-31')?.version).toBe('Cgi278_2014_01_01')
    expect(textInForce(Cibs_l213_151, '2026-12-31')).toBeNull()
    expect(percentOf(Cgi_278.taux(on('2026-12-31')).taux)).toBe(20)
    expect(percentOf(Cgi_279.taux(on('2026-12-31')).taux)).toBe(10)
    expect(percentOf(Cgi_278_0_bis.taux(on('2026-12-31')).taux)).toBe(5.5)
  })
  it('gives the overseas rates of CGI 296', () => {
    const r = Cgi_296.taux(on('2025-06-30'))
    expect(percentOf(r.tauxNormal)).toBe(8.5)
    // The 2,10 % is both the intermediate and the reduced rate overseas.
    expect(percentOf(r.tauxReduit)).toBe(2.1)
  })
  it('reads the CIBS table from 2027', () => {
    const m = Cibs_l213_151.niveauxTaux({ ...on('2027-01-01'), territoireIn: T.Metropole(null) })
    expect([m.normal, m.intermediaire, m.reduit, m.tresReduit, m.nul].map(percentOf)).toEqual([20, 10, 5.5, 2.1, 0])
    const o = Cibs_l213_151.niveauxTaux({ ...on('2030-07-01'), territoireIn: T.GuadeloupeMartiniqueReunion(null) })
    expect([o.normal, o.intermediaire, o.reduit, o.tresReduit].map(percentOf)).toEqual([8.5, 2.1, 2.1, 2.1])
  })
  it('has no rule before 2014', () => {
    expect(textInForce(Cgi_278, '2013-12-31')).toBeNull()
    expect(textInForce(Cibs_l213_151, '2013-12-31')).toBeNull()
  })
})

describe('VAT rates, taux particuliers (CGI art. 296 bis and 297; CIBS art. L213-167, L213-190, L213-212, L213-230)', () => {
  it('gives those of Corsica, CGI 297 then CIBS', () => {
    expect(particular([Cgi_297.tauxParticuliers(on('2026-08-31'))], true)).toEqual([13, 0.9])
    expect(particularCibs('2027-01-01', true)).toEqual([13, 0.9])
  })
  it('keeps CGI 297 in Corsica until 2026-12-31 (ordonnance n° 2025-1247, art. 49)', () => {
    for (const day of ['2026-09-01', '2026-12-31']) {
      expect(textInForce(Cgi_297, day)).not.toBeNull()
      expect(particular([Cgi_297.tauxParticuliers(on(day))], true)).toEqual([13, 0.9])
    }
  })
  it('gives those overseas, CGI 296 bis then CIBS', () => {
    expect(particular([Cgi_296_bis.tauxParticuliers(on('2026-12-31'))], false)).toEqual([1.75, 1.05])
    expect(particularCibs('2027-01-01', false)).toEqual([1.75, 1.05])
  })
})

describe('day of the monthly or quarterly return (CIBS art. A161-29 and A161-30; CGI ann. IV art. 39 until 2024)', () => {
  const L = Cibs_a161_29.LieuDepot
  const F = Cibs_a161_29.FormeJuridique
  type Lieu = keyof typeof L
  type Forme = keyof typeof F
  /** The day by CIBS A161-29, moved by A161-30 to the 24th with import or petroleum VAT. `sirenStart`: the first two digits of the SIREN; `aToH`: the name starts with A to H. */
  const filing = (lieu: Lieu, forme: Forme, o: { sirenStart?: number; aToH?: boolean; on24?: boolean } = {}, day = '2026-12-12') => {
    const base = Cibs_a161_29.jourLimite({ ...on(day), lieuIn: L[lieu](null), formeIn: F[forme](null), nomDeAAHIn: o.aToH ?? false, sirenDeuxPremiersChiffresIn: integer(o.sirenStart ?? 0) })
    return int(Cibs_a161_30.jour({ ...on(day), jourA161_29In: base.jourLimite, tvaImportationOuSortieDeSuspensionIn: o.on24 ?? false }).jourLimite)
  }
  it('follows the SIREN of a company in Paris', () => {
    expect(filing('ParisPetiteCouronne', 'SocieteAutreQueSA', { sirenStart: 68 })).toBe(19)
    expect(filing('ParisPetiteCouronne', 'SocieteAutreQueSA', { sirenStart: 0 })).toBe(19)
    expect(filing('ParisPetiteCouronne', 'SocieteAutreQueSA', { sirenStart: 78 })).toBe(20)
    expect(filing('ParisPetiteCouronne', 'SocieteAutreQueSA', { sirenStart: 90 })).toBe(21)
    expect(filing('ParisPetiteCouronne', 'SocieteAnonyme', { sirenStart: 74 })).toBe(23)
    expect(filing('ParisPetiteCouronne', 'SocieteAnonyme', { sirenStart: 75 })).toBe(24)
  })
  it('gives the 21st to a company elsewhere, the 24th to an SA', () => {
    expect(filing('AutresDepartements', 'SocieteAutreQueSA')).toBe(21)
    expect(filing('AutresDepartements', 'SocieteAnonyme')).toBe(24)
  })
  it('follows the name of a sole trader', () => {
    // Hébert and Élie: A to H; Imbert and Zola: I to Z.
    expect(filing('ParisPetiteCouronne', 'EntrepriseIndividuelle', { aToH: true })).toBe(15)
    expect(filing('ParisPetiteCouronne', 'EntrepriseIndividuelle', { aToH: false })).toBe(17)
    expect(filing('AutresDepartements', 'EntrepriseIndividuelle', { aToH: true })).toBe(16)
    expect(filing('AutresDepartements', 'EntrepriseIndividuelle', { aToH: false })).toBe(19)
  })
  it('is the 24th with import VAT, the 19th for non-residents', () => {
    expect(filing('AutresDepartements', 'SocieteAutreQueSA', { on24: true })).toBe(24)
    expect(filing('NonResidents', 'SocieteAnonyme')).toBe(19)
  })
  it('treats petroleum VAT as import VAT from 2025 (A161-30, 1°)', () => {
    expect(filing('AutresDepartements', 'SocieteAutreQueSA', { on24: true })).toBe(24)
    expect(textInForce(Cibs_a161_29, '2026-12-12')?.text?.source).toBe('LEGIARTI000051359495')
    expect(textInForce(Cibs_a161_30, '2026-12-12')?.text?.source).toBe('LEGIARTI000049803722')
  })

  const CL = Cgian4_39.LieuImposition
  const CF = Cgian4_39.FormeJuridique
  const cgi = (day: string, lieu: keyof typeof CL, forme: keyof typeof CF, o: { sirenStart?: number; aToH?: boolean; importVat?: boolean; petroleumVat?: boolean } = {}) => {
    const r = Cgian4_39.jourLimite({
      ...on(day),
      lieuIn: CL[lieu](null),
      formeIn: CF[forme](null),
      nomDeAAHIn: o.aToH ?? false,
      sirenDeuxPremiersChiffresIn: integer(o.sirenStart ?? 0),
      declarationRecapitulativeGroupeIn: false,
      tvaProduitsPetroliersIn: o.petroleumVat ?? false,
      importationsDeclareesIn: o.importVat ?? false,
    }).jourLimite
    const d = optional(r)
    return d === null ? null : int(d)
  }
  it('uses CGI ann. IV art. 39 until 2024', () => {
    expect(textInForce(Cibs_a161_29, '2024-12-31')).toBeNull()
    expect(textInForce(Cgian4_39, '2024-12-31')).toEqual({ version: 'Cgian439_2022_02_05', text: expect.objectContaining({ source: 'LEGIARTI000045120090' }) })
    expect(cgi('2024-12-31', 'AutresDepartements', 'SocieteAutreQueSA')).toBe(21)
    expect(textInForce(Cibs_a161_29, '2025-01-01')?.version).toBe('Cibsa16129_2025_01_01')
    expect(filing('AutresDepartements', 'SocieteAutreQueSA', {}, '2025-01-01')).toBe(21)
    expect(textInForce(Cgian4_39, '2014-01-01')?.version).toBe('Cgian439_2012_02_23')
    expect(cgi('2014-01-01', 'ParisPetiteCouronne', 'SocieteAutreQueSA', { sirenStart: 69 })).toBe(20)
    expect(textInForce(Cgian4_39, '2019-06-30')?.version).toBe('Cgian439_2015_01_01')
    expect(cgi('2019-06-30', 'ParisPetiteCouronne', 'SocieteAnonyme', { sirenStart: 74 })).toBe(23)
    expect(cgi('2019-06-30', 'ParisPetiteCouronne', 'EntrepriseIndividuelle', { aToH: true })).toBe(15)
    expect(cgi('2019-06-30', 'AutresDepartements', 'EntrepriseIndividuelle', { aToH: false })).toBe(19)
    expect(cgi('2019-06-30', 'NonEtablis', 'SocieteAnonyme')).toBe(19)
    expect(cgi('2019-06-30', 'AutresDepartements', 'Autre')).toBe(24)
  })
  it('gives the 24th to petroleum VAT from 16 January 2021 and to imports from 5 February 2022', () => {
    expect(cgi('2021-01-15', 'AutresDepartements', 'SocieteAutreQueSA', { petroleumVat: true })).toBe(21)
    expect(cgi('2021-01-16', 'AutresDepartements', 'SocieteAutreQueSA', { petroleumVat: true })).toBe(24)
    expect(cgi('2022-02-04', 'AutresDepartements', 'SocieteAutreQueSA', { importVat: true })).toBe(21)
    expect(cgi('2022-02-05', 'AutresDepartements', 'SocieteAutreQueSA', { importVat: true })).toBe(24)
    expect(cgi('2024-12-31', 'AutresDepartements', 'SocieteAutreQueSA', { importVat: true })).toBe(24)
  })
  it('has no rule before 23 February 2012', () => {
    expect(textInForce(Cgian4_39, '2012-02-22')).toBeNull()
    expect(textInForce(Cibs_a161_29, '2012-02-22')).toBeNull()
    expect(textInForce(Cgian4_39, '2012-02-23')?.version).toBe('Cgian439_2012_02_23')
    expect(cgi('2012-02-23', 'AutresDepartements', 'SocieteAutreQueSA')).not.toBeNull()
  })
  it('reads the place from a postal code: 75, 92, 93 and 94 (CGI ann. IV art. 39, b; CIBS art. A161-29)', () => {
    const place = (day: string, postalCode: number) => Cgian4_39.lieuDuCodePostal({ dateAppreciationIn: date(day), codePostalIn: integer(postalCode) })
    for (const day of ['2024-12-31', '2025-01-01', '2026-12-31', '2027-01-01']) {
      expect(place(day, 75008).lieu.tag).toBe('ParisPetiteCouronne')
      expect(place(day, 92100).parisPetiteCouronne).toBe(true)
      expect(place(day, 91000).lieu.tag).toBe('AutresDepartements')
      expect(place(day, 95000).lieu.tag).toBe('AutresDepartements')
    }
    expect(place('2012-02-22', 75008).applicable).toBe(false)
  })
  it('refuses a postal code that has not five digits', () => {
    const place = (postalCode: number) => Cgian4_39.lieuDuCodePostal({ dateAppreciationIn: date('2026-12-31'), codePostalIn: integer(postalCode) })
    expect(() => place(999)).toThrow(CatalaError)
    expect(() => place(100000)).toThrow(CatalaError)
    expect(() => Cibs_a161_29.lieuDuCodePostal({ dateAppreciationIn: date('2026-12-31'), codePostalIn: integer(-75008) })).toThrow(CatalaError)
  })
})
