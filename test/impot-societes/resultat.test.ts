import { describe, expect, it } from 'vitest'
import * as Cgi_8 from '../../src/modules/Cgi_8.js'
import * as Cgi_38 from '../../src/modules/Cgi_38.js'
import * as Cgi_39 from '../../src/modules/Cgi_39.js'
import * as Cgi_39_a from '../../src/modules/Cgi_39_a.js'
import * as Cgi_39_duodecies from '../../src/modules/Cgi_39_duodecies.js'
import * as Cgi_42_septies from '../../src/modules/Cgi_42_septies.js'
import * as Cgi_145 from '../../src/modules/Cgi_145.js'
import * as Cgi_206 from '../../src/modules/Cgi_206.js'
import * as Cgi_216 from '../../src/modules/Cgi_216.js'
import * as Cgi_217_octies from '../../src/modules/Cgi_217_octies.js'
import * as Cgi_223_a from '../../src/modules/Cgi_223_a.js'
import * as Cgi_223_b from '../../src/modules/Cgi_223_b.js'
import * as Cgi_235_ter_c from '../../src/modules/Cgi_235_ter_c.js'
import * as Cgi_238_bis from '../../src/modules/Cgi_238_bis.js'
import * as Cgi_239_bis_aa from '../../src/modules/Cgi_239_bis_aa.js'
import * as Cgi_244_quater_w from '../../src/modules/Cgi_244_quater_w.js'
import * as Cgi_1649_undecies from '../../src/modules/Cgi_1649_undecies.js'
import * as Cgi_1668_d from '../../src/modules/Cgi_1668_d.js'
import * as Cgian3_366_l from '../../src/modules/Cgian3_366_l.js'
import * as Loi_2008_1443_29 from '../../src/modules/Loi_2008_1443_29.js'
import * as Loi_2026_103_7 from '../../src/modules/Loi_2026_103_7.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const source = (m: Parameters<typeof textInForce>[0], day: string) => textInForce(m, day)?.text?.source

// Sociétés de personnes (CGI art. 8)
describe('partners taxation (CGI art. 8)', () => {
  type Input = { form: Cgi_8.Forme; optedForCorporateTax?: boolean; optedForPartnershipRegime?: boolean; soleNaturalPersonPartner?: boolean; commercialActivity?: boolean; unlimitedPartnersKnown?: boolean }
  const partners = (i: Input, day = '2026-12-31') =>
    Cgi_8.impositionDesAssocies({
      ...on(day),
      formeIn: i.form,
      optionSocietesDeCapitauxIn: i.optedForCorporateTax ?? false,
      optionSocietesDePersonnesIn: i.optedForPartnershipRegime ?? false,
      associeUniquePersonnePhysiqueIn: i.soleNaturalPersonPartner ?? false,
      activiteDesArticles34Et35In: i.commercialActivity ?? false,
      membresIndefinimentResponsablesConnusIn: i.unlimitedPartnersKnown ?? false,
    })
  const { SocieteEnNomCollectif: snc, SocieteEnCommanditeSimple: scs, SocieteCivile: civil, SocieteEnParticipation: participation, SocieteAResponsabiliteLimitee: sarl, SocieteParActionsSimplifiee: sas } = Cgi_8.Forme
  it('has no rule before 2012-05-07', () => {
    expect(textInForce(Cgi_8, '2012-05-06')).toBeNull()
  })
  it('taxes the partners of an SNC, unless it opted for corporate tax', () => {
    const r = partners({ form: snc(null) })
    expect(r.associesSoumisALImpotSurLeRevenu).toBe(true)
    expect(r.unePartieDesAssociesSeulement).toBe(false)
    expect(textInForce(Cgi_8, '2026-12-31')?.version).toBe('Cgi8_2012_05_07')
    expect(source(Cgi_8, '2026-12-31')).toBe('LEGIARTI000025842591')
    expect(partners({ form: snc(null), optedForCorporateTax: true }).associesSoumisALImpotSurLeRevenu).toBe(false)
  })
  it('reads each form', () => {
    const r = partners({ form: scs(null) })
    expect([r.associesSoumisALImpotSurLeRevenu, r.unePartieDesAssociesSeulement]).toEqual([true, true])
    expect(partners({ form: civil(null) }).associesSoumisALImpotSurLeRevenu).toBe(true)
    expect(partners({ form: civil(null), commercialActivity: true }).associesSoumisALImpotSurLeRevenu).toBe(false)
    expect(partners({ form: sarl(null) }).associesSoumisALImpotSurLeRevenu).toBe(false)
    expect(partners({ form: sarl(null), soleNaturalPersonPartner: true }).associesSoumisALImpotSurLeRevenu).toBe(true)
    expect(partners({ form: sarl(null), optedForPartnershipRegime: true }).associesSoumisALImpotSurLeRevenu).toBe(true)
    expect(partners({ form: sas(null), soleNaturalPersonPartner: true }).associesSoumisALImpotSurLeRevenu).toBe(false)
    expect(partners({ form: participation(null) }).associesSoumisALImpotSurLeRevenu).toBe(false)
    const known = partners({ form: participation(null), unlimitedPartnersKnown: true })
    expect([known.associesSoumisALImpotSurLeRevenu, known.unePartieDesAssociesSeulement]).toEqual([true, true])
  })
})

// Bénéfice net (CGI art. 38, 2)
describe('net profit (CGI art. 38, 2)', () => {
  type Input = { closingAssets: number; closingLiabilities: number; openingAssets: number; openingLiabilities: number; contributions?: number; withdrawals?: number; mergerIncorporations?: number }
  const net = (day: string, i: Input) =>
    Cgi_38.beneficeNet({
      ...on(day),
      valeursActifClotureIn: money(i.closingAssets),
      passifTiersClotureIn: money(i.closingLiabilities),
      valeursActifOuvertureIn: money(i.openingAssets),
      passifTiersOuvertureIn: money(i.openingLiabilities),
      supplementsApportIn: money(i.contributions ?? 0),
      prelevementsIn: money(i.withdrawals ?? 0),
      incorporationsFusionSansEchangeIn: money(i.mergerIncorporations ?? 0),
    })
  const base = { closingAssets: eur(500_000), closingLiabilities: 0, openingAssets: eur(300_000), openingLiabilities: 0 }
  it('has no rule before 2019-01-01', () => {
    expect(textInForce(Cgi_38, '2018-12-31')).toBeNull()
  })
  it('is the change in net assets less contributions plus withdrawals', () => {
    const r = net('2026-12-31', { closingAssets: eur(400_000), closingLiabilities: eur(240_000), openingAssets: eur(300_000), openingLiabilities: eur(200_000), contributions: eur(20_000), withdrawals: eur(15_000) })
    expect(cents(r.actifNetCloture)).toBe(eur(160_000))
    expect(cents(r.actifNetOuverture)).toBe(eur(100_000))
    expect(cents(r.beneficeNet)).toBe(eur(55_000))
    expect(source(Cgi_38, '2026-12-31')).toBe('LEGIARTI000051203585')
  })
  it('deducts merger incorporations from 2019-12-30 only', () => {
    expect(cents(net('2019-12-29', { ...base, mergerIncorporations: eur(50_000) }).beneficeNet)).toBe(eur(200_000))
    expect(cents(net('2019-12-30', { ...base, mergerIncorporations: eur(50_000) }).beneficeNet)).toBe(eur(150_000))
  })
  it('handles amounts above 2^31 cents and losses', () => {
    expect(cents(net('2026-12-31', { closingAssets: 2 ** 33, closingLiabilities: 0, openingAssets: 0, openingLiabilities: 0 }).beneficeNet)).toBe(2 ** 33)
    expect(cents(net('2026-12-31', { closingAssets: 0, closingLiabilities: 0, openingAssets: eur(20_000), openingLiabilities: 0 }).beneficeNet)).toBe(-eur(20_000))
  })
})

// Charges plafonnées (CGI art. 39, 4, a)
describe('vehicle depreciation cap (CGI art. 39, 4, a)', () => {
  type Car = { acquiredOn: string; co2: number; wltp: boolean; price: number; depreciation: number }
  const cap = (day: string, c: Car) =>
    Cgi_39.plafondAmortissementVehicule({
      ...on(day),
      dateAcquisitionIn: date(c.acquiredOn),
      emissionsIn: integer(c.co2),
      methodeWltpIn: c.wltp,
      prixAcquisitionIn: money(c.price),
      amortissementExerciceIn: money(c.depreciation),
    })
  it('has no rule before 2014-01-01', () => {
    expect(textInForce(Cgi_39, '2013-12-31')).toBeNull()
  })
  it('caps at 18 300 €, or 9 900 € above 200 g, until 2016', () => {
    const car = { acquiredOn: '2015-03-01', wltp: false, price: eur(40_000), depreciation: eur(8_000) }
    expect(cents(cap('2016-12-31', { ...car, co2: 10 }).plafond)).toBe(eur(18_300))
    expect(textInForce(Cgi_39, '2016-12-31')?.version).toBe('Cgi39_2016_08_10')
    expect(source(Cgi_39, '2016-12-31')).toBe('LEGIARTI000033021566')
    expect(cents(cap('2014-01-01', { ...car, co2: 201 }).plafond)).toBe(eur(9_900))
    expect(cents(cap('2017-01-01', { ...car, co2: 10, acquiredOn: '2017-01-01' }).plafond)).toBe(eur(30_000))
  })
  it('caps at 9 900 € above 140 g for a car bought in 2019', () => {
    const r = cap('2019-12-31', { acquiredOn: '2019-03-01', co2: 145, wltp: true, price: eur(40_000), depreciation: eur(8_000) })
    expect(cents(r.plafond)).toBe(eur(9_900))
    expect(decimalOf(r.fractionNonDeductible)).toBe(0.7525)
    expect(cents(r.amortissementNonDeductible)).toBe(eur(6_020))
    expect(cents(r.amortissementDeductible)).toBe(eur(1_980))
    expect(textInForce(Cgi_39, '2019-12-31')?.version).toBe('Cgi39_2019_11_29')
    expect(source(Cgi_39, '2019-12-31')).toBe('LEGIARTI000039427637')
  })
  it('uses the WLTP thresholds from the version of 2020-03-01', () => {
    const car = { acquiredOn: '2024-02-01', co2: 55, price: eur(40_600), depreciation: eur(8_120) }
    const nedc = cap('2026-12-31', { ...car, wltp: false })
    expect(cents(nedc.plafond)).toBe(eur(20_300))
    expect(cents(nedc.amortissementNonDeductible)).toBe(eur(4_060))
    expect(cents(cap('2026-12-31', { ...car, wltp: true }).plafond)).toBe(eur(18_300))
    const high = cap('2026-12-31', { acquiredOn: '2023-06-15', co2: 161, wltp: true, price: eur(50_000), depreciation: eur(10_000) })
    expect(cents(high.plafond)).toBe(eur(9_900))
    expect(cents(high.amortissementNonDeductible)).toBe(eur(8_020))
    const at160 = cap('2026-12-31', { acquiredOn: '2021-01-01', co2: 160, wltp: true, price: eur(18_300), depreciation: eur(3_660) })
    expect(cents(at160.plafond)).toBe(eur(18_300))
    expect(cents(at160.amortissementNonDeductible)).toBe(0)
  })
  it('caps an electric car at 30 000 €, above 2^31 cents', () => {
    const r = cap('2027-01-01', { acquiredOn: '2026-05-01', co2: 0, wltp: true, price: 2 ** 33, depreciation: 2 ** 32 })
    expect(cents(r.plafond)).toBe(eur(30_000))
    expect(cents(r.amortissementNonDeductible)).toBe(4_293_467_296)
    expect(textInForce(Cgi_39, '2027-01-01')?.version).toBe('Cgi39_2027_01_01')
    expect(source(Cgi_39, '2027-01-01')).toBe('LEGIARTI000053154402')
  })
})

// CGI art. 39, 1, 2°, third paragraph
describe('goodwill amortisation (CGI art. 39, 1, 2°)', () => {
  const goodwill = (day: string, acquiredOn: string, related: boolean) => Cgi_39.amortissementFondsCommercial({ ...on(day), dateAcquisitionIn: date(acquiredOn), acquisAupresEntrepriseLieeIn: related })
  it('has no temporary rule before the version of 2022-01-01', () => {
    const r = goodwill('2021-12-31', '2021-06-01', false)
    expect(r.reglePrevue).toBe(false)
    expect(r.deductible).toBe(false)
  })
  it('excludes goodwill bought from a related company from 2022-08-18', () => {
    expect(goodwill('2022-08-17', '2022-01-01', true).deductible).toBe(true)
    expect(goodwill('2022-08-18', '2022-01-01', true).deductible).toBe(false)
  })
  it('extends the window from 2025-12-31 to 2029-12-31 on 2026-02-21', () => {
    const before = goodwill('2026-02-20', '2026-01-15', false)
    expect(isoDate(before.finPeriodeAcquisition)).toBe('2025-12-31')
    expect(before.deductible).toBe(false)
    const r = goodwill('2026-12-31', '2026-01-15', false)
    expect([isoDate(r.debutPeriodeAcquisition), isoDate(r.finPeriodeAcquisition), r.deductible]).toEqual(['2022-01-01', '2029-12-31', true])
    expect(textInForce(Cgi_39, '2026-12-31')?.version).toBe('Cgi39_2026_02_21')
    expect(source(Cgi_39, '2026-12-31')).toBe('LEGIARTI000053542680')
  })
})

// CGI art. 39, 1, 3°
describe('partner interest limit (CGI art. 39, 1, 3°)', () => {
  const base = { interestPaid: eur(6_000), sumsLent: eur(100_000), limitRate: 0.045, yearFraction: 1, capitalFullyPaidUp: true }
  const limit = (i: typeof base) =>
    Cgi_39.interetsComptesAssocies({
      ...on('2026-12-31'),
      interetsServisIn: money(i.interestPaid),
      sommesMisesADispositionIn: money(i.sumsLent),
      tauxLimiteIn: decimal(i.limitRate),
      fractionAnneeIn: decimal(i.yearFraction),
      capitalEntierementLibereIn: i.capitalFullyPaidUp,
    })
  it('limits the interest to the limit rate', () => {
    const r = limit(base)
    expect([cents(r.interetsAuTauxLimite), cents(r.interetsDeductibles), cents(r.interetsNonDeductibles)]).toEqual([eur(4_500), eur(4_500), eur(1_500)])
  })
  it('prorates by the part of the year', () => {
    expect(cents(limit({ ...base, yearFraction: 0.5 }).interetsDeductibles)).toBe(eur(2_250))
  })
  it('deducts nothing while the capital is not fully paid up', () => {
    const r = limit({ ...base, capitalFullyPaidUp: false })
    expect([cents(r.interetsDeductibles), cents(r.interetsNonDeductibles)]).toEqual([0, eur(6_000)])
  })
  it('keeps the interest paid when it is under the limit, above 2^31 cents', () => {
    const r = limit({ ...base, interestPaid: eur(1_000), sumsLent: 2 ** 33 })
    expect([cents(r.interetsAuTauxLimite), cents(r.interetsDeductibles), cents(r.interetsNonDeductibles)]).toEqual([386_547_057, eur(1_000), 0])
  })
})

// CGI art. 39, 5
describe('highest paid headcount (CGI art. 39, 5)', () => {
  const persons = (day: string, employees: number) => int(Cgi_39.personnesLesMieuxRemunerees({ ...on(day), effectifIn: integer(employees) }).nombreDePersonnes)
  it('is 5 up to 200 employees and 10 above', () => {
    expect(persons('2026-12-31', 200)).toBe(5)
    expect(persons('2026-12-31', 201)).toBe(10)
    expect(persons('2014-01-01', 201)).toBe(10)
    expect(textInForce(Cgi_39, '2013-12-31')).toBeNull()
  })
})

// Provisions (CGI art. 39, 1, 5° and 2)
describe('provision deductibility (CGI art. 39, 1, 5° and 2)', () => {
  type Input = { nature: Cgi_39.NatureProvision; allowance?: number; preciseAndProbable?: boolean; booked?: boolean; workCost?: number; workPrice?: number; artworkCost?: number; expertFinding?: boolean; realValue?: number; correctedCost?: number; earlierNonDeductible?: number }
  const provision = (i: Input, day = '2026-12-31') =>
    Cgi_39.provisionDeductible({
      ...on(day),
      natureIn: i.nature,
      dotationIn: money(i.allowance ?? eur(10_000)),
      nettementPreciseeEtProbableIn: i.preciseAndProbable ?? true,
      constateeDansLesEcrituresIn: i.booked ?? true,
      coutDeRevientDesTravauxIn: money(i.workCost ?? 0),
      prixDeVenteDesTravauxIn: money(i.workPrice ?? 0),
      coutAcquisitionOeuvreIn: money(i.artworkCost ?? 0),
      constateeParUnExpertIn: i.expertFinding ?? false,
      valeurReelleEnsembleIn: money(i.realValue ?? 0),
      prixDeRevientEnsembleIn: money(i.correctedCost ?? 0),
      provisionsNonAdmisesAnterieuresIn: money(i.earlierNonDeductible ?? 0),
    })
  const N = Cgi_39.NatureProvision
  it('deducts a provision for a probable loss booked in the accounts', () => {
    const r = provision({ nature: N.PertesOuChargesProbables(null) })
    expect([cents(r.dotationDeductible), cents(r.dotationNonDeductible)]).toEqual([eur(10_000), 0])
    expect(textInForce(Cgi_39, '2026-12-31')?.version).toBe('Cgi39_2026_02_21')
    expect(source(Cgi_39, '2026-12-31')).toBe('LEGIARTI000053542680')
    expect(textInForce(Cgi_39, '2014-01-01')?.version).toBe('Cgi39_2014_01_01')
    expect(cents(provision({ nature: N.PertesOuChargesProbables(null) }, '2014-01-01').dotationDeductible)).toBe(eur(10_000))
    expect(cents(provision({ nature: N.PertesOuChargesProbables(null), preciseAndProbable: false }).dotationNonDeductible)).toBe(eur(10_000))
    expect(cents(provision({ nature: N.PertesOuChargesProbables(null), booked: false }).dotationNonDeductible)).toBe(eur(10_000))
  })
  it('adds back retirement allowances and fines, above 2^31 cents', () => {
    for (const nature of [N.DepartALaRetraite, N.SanctionsEtPenalites, N.LicenciementPourMotifEconomique, N.RisqueDeChangeDesPretsSurOption, N.DepreciationTitresPretesEnPensionOuEnGarantie, N.CommercialisationDeProduitsEnStock]) {
      const r = provision({ nature: nature(null), allowance: 2 ** 33 }, '2027-01-01')
      expect([cents(r.dotationDeductible), cents(r.dotationNonDeductible)]).toEqual([0, 2 ** 33])
    }
  })
  it('limits a loss on a contract in progress to the excess of its cost over its price', () => {
    const r = provision({ nature: N.PertesSurOperationsEnCours(null), allowance: eur(50_000), workCost: eur(130_000), workPrice: eur(100_000) })
    expect([cents(r.dotationDeductible), cents(r.dotationNonDeductible)]).toEqual([eur(30_000), eur(20_000)])
  })
  it('asks for an expert above 7 600 € for a work of art', () => {
    const art = (artworkCost: number, expertFinding = false) => cents(provision({ nature: N.DepreciationOeuvreDArt(null), artworkCost, expertFinding }).dotationDeductible)
    expect(art(eur(7_600))).toBe(eur(10_000))
    expect(art(eur(7_600) + 1)).toBe(0)
    expect(art(eur(7_600) + 1, true)).toBe(eur(10_000))
  })
  it('adds back investment property impairment up to the latent gains', () => {
    const set = { realValue: eur(30_000_000), correctedCost: eur(20_000_000), earlierNonDeductible: eur(4_000_000) }
    const r = provision({ nature: N.DepreciationImmeublesDePlacement(null), allowance: eur(25_000_000), ...set })
    expect([cents(r.dotationDeductible), cents(r.dotationNonDeductible)]).toEqual([eur(19_000_000), eur(6_000_000)])
    expect(cents(provision({ nature: N.DepreciationTitresDeSocietesAPreponderanceImmobiliere(null), allowance: eur(5_000_000), ...set }).dotationNonDeductible)).toBe(eur(5_000_000))
  })
})

describe('provision reversal (CGI art. 39, 1, 5°)', () => {
  const reversal = (day: string, reprise: number, nonAdmise: number) => Cgi_39.repriseDeProvision({ ...on(day), repriseIn: money(reprise), partNonAdmiseIn: money(nonAdmise) })
  it('does not tax the part already added back, above 2^31 cents', () => {
    const r = reversal('2026-12-31', 2 ** 33, 2 ** 32)
    expect([cents(r.repriseImposable), cents(r.repriseNonImposable)]).toEqual([2 ** 32, 2 ** 32])
    const s = reversal('2014-01-01', eur(1_000), eur(5_000))
    expect([cents(s.repriseImposable), cents(s.repriseNonImposable)]).toEqual([0, eur(1_000)])
  })
})

// Amortissement dégressif (CGI art. 39 A, 1, and loi n° 2008-1443, art. 29, II)
describe('declining balance (CGI art. 39 A, 1; loi n° 2008-1443, art. 29)', () => {
  /**
   * The coefficient is read from loi n° 2008-1443, art. 29 (which raises it for the assets acquired from
   * 2008-12-04 to 2009-12-31, read on `readOn`), and art. 39 A, 1 at the acquisition day, or at the start of the
   * period of the loi for an asset it covers.
   */
  const declining = (acquired: string, years: number, readOn = acquired) => {
    const loi = Loi_2008_1443_29.biensConcernes({ ...on(readOn), dateAcquisitionIn: date(acquired), dureeNormaleIn: decimal(years) })
    const readAt = loi.bienConcerne ? loi.debutPeriode : date(acquired)
    const art = Cgi_39_a.amortissementDegressif({ dateAppreciationIn: readAt, dureeNormaleIn: decimal(years) })
    const version = textInForce(Cgi_39_a, readAt)?.version
    return {
      coefficientExists: loi.coefficientPrevu,
      coefficient: decimalOf(loi.coefficient),
      straightLineRate: decimalOf(art.tauxLineaire),
      decliningRate: decimalOf(loi.tauxDegressif),
      raised: loi.bienConcerne || version === 'Cgi39a2008_12_04',
      version,
    }
  }
  it('has no rule before 2000-12-31, the version of 2003 the day before 2006-12-31', () => {
    expect(textInForce(Cgi_39_a, '2000-12-30')).toBeNull()
    expect(declining('2006-12-30', 5).version).toBe('Cgi39a2003_12_31')
  })
  it('reads the versions of 2006, 2009 and 2018', () => {
    expect(declining('2006-12-31', 5)).toMatchObject({ coefficient: 1.75, raised: false, version: 'Cgi39a2006_12_31' })
    expect(declining('2010-01-01', 10)).toMatchObject({ coefficient: 2.25, raised: false, version: 'Cgi39a2009_12_31' })
    expect(source(Cgi_39_a, '2010-01-01')).toBe('LEGIARTI000039094794')
    expect(declining('2018-12-30', 4).version).toBe('Cgi39a2009_12_31')
  })
  it('raises the coefficients by 0,5 for assets acquired from 2008-12-04 to 2009-12-31', () => {
    expect(declining('2008-12-03', 5)).toMatchObject({ coefficient: 1.75, raised: false })
    expect(declining('2008-12-04', 3, '2009-12-31')).toMatchObject({ coefficient: 1.75, raised: true, version: 'Cgi39a2008_12_04' })
    expect(source(Loi_2008_1443_29, '2009-12-31')).toBe('LEGIARTI000020042283')
    expect(declining('2009-06-30', 5)).toMatchObject({ coefficient: 2.25, decliningRate: 0.45 })
    // Acquired on 2009-12-31: LEGI ends the raised version that day, the loi still covers it
    expect(declining('2009-12-31', 10, '2010-12-31')).toMatchObject({ coefficient: 2.75, decliningRate: 0.275, raised: true, version: 'Cgi39a2008_12_04' })
    expect(declining('2010-01-01', 10).coefficient).toBe(2.25)
  })
  it('gives 1,25 for three and four years, 1,75 for five and six, 2,25 above', () => {
    const at = (years: number) => declining('2026-12-31', years)
    expect(at(3).coefficient).toBe(1.25)
    expect(at(4)).toMatchObject({ coefficient: 1.25, decliningRate: 0.3125 })
    expect(at(5)).toMatchObject({ coefficient: 1.75, straightLineRate: 0.2, decliningRate: 0.35 })
    expect(at(6).coefficient).toBe(1.75)
    expect(at(6.5).coefficient).toBe(2.25)
    expect(at(10)).toMatchObject({ coefficient: 2.25, decliningRate: 0.225 })
    expect(source(Cgi_39_a, '2026-12-31')).toBe('LEGIARTI000037987291')
  })
  it('gives no coefficient under three years', () => {
    expect(declining('2026-12-31', 2)).toMatchObject({ coefficientExists: false, decliningRate: 0.5 })
  })
})

// Plus-values et moins-values (CGI art. 39 duodecies)
describe('disposal gain regime (CGI art. 39 duodecies)', () => {
  const regime = (day: string, acquiredOn: string, result: number, depreciable = false, depreciationDeducted = 0) =>
    Cgi_39_duodecies.regimePlusOuMoinsValue({ ...on(day), dateAcquisitionIn: date(acquiredOn), bienAmortissableIn: depreciable, resultatDeCessionIn: money(result), amortissementsDeduitsIn: money(depreciationDeducted) })
  const split = (r: ReturnType<typeof regime>) => [cents(r.courtTerme), cents(r.longTerme)]
  it('has no rule before 2018-12-01', () => {
    expect(textInForce(Cgi_39_duodecies, '2018-11-30')).toBeNull()
  })
  it('is short term under two years, long term from two years day for day', () => {
    const short = regime('2026-03-14', '2024-03-15', eur(10_000))
    expect(short.detenuDeuxAns).toBe(false)
    expect(split(short)).toEqual([eur(10_000), 0])
    const r = regime('2026-03-15', '2024-03-15', eur(10_000))
    expect(isoDate(r.finDesDeuxAns)).toBe('2026-03-15')
    expect(r.detenuDeuxAns).toBe(true)
    expect(split(r)).toEqual([0, eur(10_000)])
    expect(textInForce(Cgi_39_duodecies, '2026-03-15')?.version).toBe('Cgi39duodecies2025_02_16')
    expect(source(Cgi_39_duodecies, '2026-03-15')).toBe('LEGIARTI000051203546')
  })
  it('counts two years from 29 February to 28 February', () => {
    const r = regime('2026-02-28', '2024-02-29', eur(500))
    expect(isoDate(r.finDesDeuxAns)).toBe('2026-02-28')
    expect(r.detenuDeuxAns).toBe(true)
  })
  it('keeps the gain short term up to the depreciation deducted', () => {
    expect(split(regime('2026-06-30', '2019-01-01', eur(50_000), true, eur(30_000)))).toEqual([eur(30_000), eur(20_000)])
    expect(split(regime('2019-06-30', '2015-01-01', eur(5_000), true, eur(30_000)))).toEqual([eur(5_000), 0])
  })
  it('sorts losses, above 2^31 cents', () => {
    expect(split(regime('2026-06-30', '2019-01-01', -eur(8_000), true, eur(30_000)))).toEqual([-eur(8_000), 0])
    expect(split(regime('2026-06-30', '2019-01-01', -(2 ** 33)))).toEqual([0, -(2 ** 33)])
    expect(cents(regime('2026-06-30', '2025-01-01', -eur(1_000)).courtTerme)).toBe(-eur(1_000))
  })
})

// Subventions d'équipement (CGI art. 42 septies, 1)
describe('investment grant share (CGI art. 42 septies, 1)', () => {
  type Input = { grant: number; asset: Cgi_42_septies.Immobilisation; cost?: number; depreciation?: number; grantYear: number; exerciceYear: number; disposed?: boolean; alreadyTaxed: number }
  const share = (day: string, i: Input) =>
    cents(
      Cgi_42_septies.subventionRapportee({
        ...on(day),
        subventionIn: money(i.grant),
        immobilisationIn: i.asset,
        prixDeRevientIn: money(i.cost ?? 0),
        dotationExerciceIn: money(i.depreciation ?? 0),
        millesimeAttributionIn: integer(i.grantYear),
        millesimeExerciceIn: integer(i.exerciceYear),
        cedeePendantExerciceIn: i.disposed ?? false,
        dejaRapporteIn: money(i.alreadyTaxed),
      }).partExercice,
    )
  const { Amortissable: depreciable, NonAmortissableSansClause: nonDepreciable, NonAmortissableInalienable: inalienable } = Cgi_42_septies.Immobilisation
  it('has no rule before 2006-01-06', () => {
    expect(textInForce(Cgi_42_septies, '2006-01-05')).toBeNull()
  })
  it('follows the depreciation of a depreciable asset', () => {
    expect(share('2026-12-31', { grant: eur(30_000), asset: depreciable(null), cost: eur(100_000), depreciation: eur(20_000), grantYear: 2025, exerciceYear: 2026, alreadyTaxed: eur(6_000) })).toBe(eur(6_000))
    expect(source(Cgi_42_septies, '2026-12-31')).toBe('LEGIARTI000046868472')
    expect(share('2019-12-31', { grant: eur(10_000), asset: depreciable(null), cost: eur(20_000), depreciation: eur(3_333.33), grantYear: 2019, exerciceYear: 2019, alreadyTaxed: 0 })).toBe(eur(1_666.67))
  })
  it('spreads over the ten years after the grant year without a clause', () => {
    const at = (year: number, grant: number, alreadyTaxed: number) => share(`${year}-12-31`, { grant, asset: nonDepreciable(null), grantYear: 2025, exerciceYear: year, alreadyTaxed })
    expect(at(2025, eur(50_000), 0)).toBe(0)
    expect(at(2026, eur(50_000), 0)).toBe(eur(5_000))
    expect(at(2035, eur(100_000.01), eur(90_000))).toBe(eur(100_000.01) - eur(90_000))
    expect(at(2036, eur(50_000), eur(50_000))).toBe(0)
  })
  it('spreads over the years of an inalienability clause from the grant year', () => {
    expect(share('2023-06-30', { grant: eur(40_000), asset: inalienable(integer(5)), grantYear: 2023, exerciceYear: 2023, alreadyTaxed: 0 })).toBe(eur(8_000))
  })
  it('adds back the rest on disposal, above 2^31 cents', () => {
    expect(share('2026-12-31', { grant: 2 ** 33, asset: depreciable(null), cost: eur(200_000_000), depreciation: eur(20_000_000), grantYear: 2024, exerciceYear: 2026, disposed: true, alreadyTaxed: 1_717_986_918 })).toBe(6_871_947_674)
  })
})

// Régime des sociétés mères (CGI art. 145, 1)
describe('parent-subsidiary regime (CGI art. 145, 1)', () => {
  const base = { capitalShare: 0.05, votingShare: 0.05, nonProfit: false, registered: true, fullOrBare: true, acquiredOn: '2025-03-31' }
  const regime = (day: string, i: typeof base) =>
    Cgi_145.regimeSocietesMeres({
      ...on(day),
      partDuCapitalIn: decimal(i.capitalShare),
      partDesDroitsDeVoteIn: decimal(i.votingShare),
      controleeParOrganismesSansButLucratifIn: i.nonProfit,
      titresNominatifsOuDeposesIn: i.registered,
      pleineOuNueProprieteIn: i.fullOrBare,
      dateAcquisitionIn: date(i.acquiredOn),
    })
  it('has no rule before 2019-01-01', () => {
    expect(textInForce(Cgi_145, '2018-12-31')).toBeNull()
  })
  it('requires 5 % of the capital and a two-year holding', () => {
    const r = regime('2026-06-30', base)
    expect([r.eligible, r.seuilDeDroitCommun, int(r.delaiDeConservationEnAnnees), isoDate(r.finDuDelaiDeConservation), r.delaiAccompli]).toEqual([true, true, 2, '2027-03-31', false])
    expect(textInForce(Cgi_145, '2026-06-30')?.version).toBe('Cgi145_2025_02_16')
    expect(source(Cgi_145, '2026-06-30')).toBe('LEGIARTI000051203497')
    expect(regime('2019-06-30', { ...base, capitalShare: 0.0499, votingShare: 0.1 }).eligible).toBe(false)
  })
  it('accepts 2,5 % and 5 % of the votes under non-profit control, held five years', () => {
    const holding = { ...base, capitalShare: 0.025, votingShare: 0.05, acquiredOn: '2021-06-30' }
    const r = regime('2026-06-30', { ...holding, nonProfit: true })
    expect([r.eligible, r.seuilDerogatoire, int(r.delaiDeConservationEnAnnees), isoDate(r.finDuDelaiDeConservation), r.delaiAccompli]).toEqual([true, true, 5, '2026-06-30', true])
    expect(regime('2026-06-30', holding).eligible).toBe(false)
  })
  it('excludes usufruct and bearer securities', () => {
    expect(regime('2026-06-30', { ...base, capitalShare: 0.6, fullOrBare: false }).eligible).toBe(false)
    expect(regime('2026-06-30', { ...base, registered: false }).eligible).toBe(false)
  })
})

// Quote-part de frais et charges (CGI art. 216, I)
describe('dividend cost share (CGI art. 216, I)', () => {
  type Input = { dividends: number; sameTaxGroup?: boolean; members?: boolean; european?: boolean }
  const costShare = (day: string, i: Input) =>
    Cgi_216.quotePartFraisEtCharges({
      ...on(day),
      produitsDesParticipationsIn: money(i.dividends),
      societesDuMemeGroupeIn: i.sameTaxGroup ?? false,
      membresDepuisPlusDUnExerciceIn: i.members ?? false,
      filialeEuropeenneEligibleIn: i.european ?? false,
    })
  it('has no rule before 2011-01-01', () => {
    expect(textInForce(Cgi_216, '2010-12-31')).toBeNull()
  })
  it('is 5 % within a group before 2016, 1 % from 2016-01-01', () => {
    const group = { dividends: eur(100_000), sameTaxGroup: true }
    const r2015 = costShare('2015-12-31', group)
    expect([decimalOf(r2015.taux), r2015.tauxReduitApplicable]).toEqual([0.05, false])
    expect(textInForce(Cgi_216, '2015-12-31')?.version).toBe('Cgi216_2014_12_30')
    expect(source(Cgi_216, '2015-12-31')).toBe('LEGIARTI000030062246')
    expect(decimalOf(costShare('2016-01-01', group).taux)).toBe(0.01)
    expect(textInForce(Cgi_216, '2016-01-01')?.version).toBe('Cgi216_2016_01_01')
    const big = costShare('2014-06-30', { dividends: 2 ** 33 })
    expect([decimalOf(big.taux), cents(big.quotePart)]).toEqual([0.05, 429_496_730])
    expect(textInForce(Cgi_216, '2014-06-30')?.version).toBe('Cgi216_2011_01_01')
  })
  it('is 5 % of the dividends', () => {
    const r = costShare('2026-12-31', { dividends: eur(100_000) })
    expect([r.tauxReduitApplicable, decimalOf(r.taux), cents(r.quotePart), cents(r.produitsRetranches)]).toEqual([false, 0.05, eur(5_000), eur(95_000)])
    expect(source(Cgi_216, '2026-12-31')).toBe('LEGIARTI000048831340')
  })
  it('is 1 % within a group, after more than one exercice from 2023-12-31', () => {
    const group = { dividends: eur(100_000), sameTaxGroup: true }
    const r = costShare('2026-12-31', { ...group, members: true })
    expect([decimalOf(r.taux), cents(r.quotePart)]).toEqual([0.01, eur(1_000)])
    expect(decimalOf(costShare('2023-12-31', group).taux)).toBe(0.05)
    expect(decimalOf(costShare('2023-12-30', group).taux)).toBe(0.01)
    expect(textInForce(Cgi_216, '2023-12-30')?.version).toBe('Cgi216_2020_07_25')
    expect(source(Cgi_216, '2023-12-30')).toBe('LEGIARTI000042159298')
  })
  it('is 1 % for an eligible European subsidiary, above 2^31 cents', () => {
    const r = costShare('2019-01-01', { dividends: 2 ** 33, european: true })
    expect([cents(r.quotePart), cents(r.produitsRetranches)]).toEqual([85_899_346, 8_504_035_246])
    expect(textInForce(Cgi_216, '2019-01-01')?.version).toBe('Cgi216_2019_01_01')
  })
})

// Sociétés passibles de l'IS (CGI art. 206)
describe('corporate tax liability (CGI art. 206)', () => {
  type Input = { form?: Cgi_206.Forme; optedForCorporateTax?: boolean; optedForPartnershipRegime?: boolean; soleNaturalPersonPartner?: boolean; commercialActivity?: boolean }
  const F = Cgi_206.Forme
  const liability = (i: Input, day = '2026-12-31') =>
    Cgi_206.assujettissementImpotSocietes({
      ...on(day),
      formeIn: i.form ?? F.SocieteAResponsabiliteLimitee(null),
      optionImpotSurLesSocietesIn: i.optedForCorporateTax ?? false,
      optionSocietesDePersonnesIn: i.optedForPartnershipRegime ?? false,
      associeUniquePersonnePhysiqueIn: i.soleNaturalPersonPartner ?? false,
      activiteDesArticles34Et35In: i.commercialActivity ?? false,
    }).assujettissement.tag
  it('has no rule before 2018-06-23', () => {
    expect(textInForce(Cgi_206, '2018-06-22')).toBeNull()
  })
  it('is by law for companies with share capital', () => {
    expect(liability({ form: F.SocieteAnonyme(null) })).toBe('DePleinDroit')
    expect(textInForce(Cgi_206, '2026-12-31')?.version).toBe('Cgi206_2026_07_01')
    expect(source(Cgi_206, '2026-12-31')).toBe('LEGIARTI000054373514')
    expect(liability({ form: F.SocieteParActionsSimplifiee(null) })).toBe('DePleinDroit')
    expect(liability({ form: F.SocieteParActionsSimplifiee(null), optedForPartnershipRegime: true })).toBe('NonPassible')
    expect(liability({})).toBe('DePleinDroit')
    expect(liability({ optedForPartnershipRegime: true })).toBe('NonPassible')
    expect(textInForce(Cgi_206, '2019-01-01')?.version).toBe('Cgi206_2018_06_23')
    expect(liability({}, '2019-01-01')).toBe('DePleinDroit')
  })
  it('is by option for partnerships', () => {
    expect(liability({ soleNaturalPersonPartner: true })).toBe('NonPassible')
    expect(liability({ soleNaturalPersonPartner: true, optedForCorporateTax: true })).toBe('SurOption')
    expect(liability({ form: F.SocieteEnNomCollectif(null) })).toBe('NonPassible')
    expect(liability({ form: F.SocieteCivile(null), optedForCorporateTax: true })).toBe('SurOption')
    expect(liability({ form: F.SocieteCivile(null), commercialActivity: true })).toBe('DePleinDroit')
  })
  it('covers the limited partners of an SCS without option', () => {
    expect(liability({ form: F.SocieteEnCommanditeSimple(null) })).toBe('PartDesCommanditaires')
    expect(liability({ form: F.SocieteEnCommanditeSimple(null), optedForCorporateTax: true })).toBe('SurOption')
  })
})

// Amortissement exceptionnel des titres de PME innovantes (CGI art. 217 octies)
describe('innovative SME amortisation (CGI art. 217 octies)', () => {
  const amortisation = (day: string, paid: number, securitiesValue: number, totalAssets: number, shareHeld: number) =>
    Cgi_217_octies.amortissementExceptionnel({ ...on(day), sommesVerseesIn: money(paid), valeurDesTitresIn: money(securitiesValue), totalDeLActifIn: money(totalAssets), partDetenueIn: decimal(shareHeld) })
  it('has no rule before 2016-01-01', () => {
    expect(textInForce(Cgi_217_octies, '2015-12-31')).toBeNull()
  })
  it('amortises over five years within 1 % of the assets and 20 % of the SME', () => {
    const r = amortisation('2026-12-31', eur(100_000), eur(100_000), eur(10_000_000), 0.2)
    expect([int(r.dureeEnAnnees), cents(r.annuite), cents(r.plafondDesTitres), r.plafondRespecte, r.detentionRespectee, r.amortissementAdmis]).toEqual([5, eur(20_000), eur(100_000), true, true, true])
    expect(source(Cgi_217_octies, '2026-12-31')).toBe('LEGIARTI000031817157')
  })
  it('refuses above either limit, above 2^31 cents', () => {
    const over = amortisation('2019-01-01', eur(100_000), eur(100_000) + 1, eur(10_000_000), 0.1)
    expect([over.plafondRespecte, over.amortissementAdmis]).toEqual([false, false])
    const r = amortisation('2026-12-31', eur(500_000), eur(500_000), 2 ** 33, 0.2001)
    expect([cents(r.plafondDesTitres), r.plafondRespecte, r.detentionRespectee, r.amortissementAdmis]).toEqual([85_899_346, true, false, false])
  })
})

// Groupe fiscal (CGI art. 223 A)
describe('group holding (CGI art. 223 A)', () => {
  const holding = (day: string, capital: number, held: number, employees = 0) =>
    Cgi_223_a.detentionGroupe({ ...on(day), titresDuCapitalIn: integer(capital), titresDetenusIn: integer(held), titresDesSalariesIn: integer(employees) })
  it('has no rule before 2014-01-01', () => {
    expect(textInForce(Cgi_223_a, '2013-12-31')).toBeNull()
  })
  it('holds the versions of 2014, at the same 95 % threshold', () => {
    const r = holding('2014-01-01', 1000, 950)
    expect([decimalOf(r.seuil), r.seuilAtteint]).toEqual([0.95, true])
    expect(textInForce(Cgi_223_a, '2014-01-01')?.version).toBe('Cgi223a2014_01_01')
    expect(source(Cgi_223_a, '2014-01-01')).toBe('LEGIARTI000021781788')
    expect(holding('2015-08-07', 1000, 949).seuilAtteint).toBe(false)
    expect(textInForce(Cgi_223_a, '2015-08-07')?.version).toBe('Cgi223a2014_12_30')
  })
  it('requires 95 % at least', () => {
    const r = holding('2026-12-31', 1000, 950)
    expect([decimalOf(r.tauxDeDetention), r.seuilAtteint, int(r.dureeOptionEnExercices)]).toEqual([0.95, true, 5])
    expect(textInForce(Cgi_223_a, '2026-12-31')?.version).toBe('Cgi223a2023_12_31')
    expect(source(Cgi_223_a, '2026-12-31')).toBe('LEGIARTI000048834056')
    expect(holding('2019-12-31', 1000, 949).seuilAtteint).toBe(false)
    expect(textInForce(Cgi_223_a, '2019-12-31')?.version).toBe('Cgi223a2015_08_08')
    expect(textInForce(Cgi_223_a, '2022-12-31')?.version).toBe('Cgi223a2021_01_01')
  })
  it('sets aside employees securities up to 10 % of the capital', () => {
    const r = holding('2022-12-31', 1000, 920, 40)
    expect([decimalOf(r.titresEcartes), r.seuilAtteint]).toEqual([40, true])
    const s = holding('2026-12-31', 1000, 850, 150)
    expect([decimalOf(s.titresEcartes), s.seuilAtteint]).toEqual([100, false])
  })
})

// Taxe sur les actifs non professionnels (CGI art. 235 ter C; loi n° 2026-103, art. 7, II)
describe('non-professional assets tax (CGI art. 235 ter C)', () => {
  const base = { assets: eur(5_000_000), naturalPersonShare: 0.5, decisionPowerInFact: false, passiveIncome: eur(600_000), operatingAndFinancialIncome: eur(1_000_000), base: eur(800_000) }
  const tax = (day: string, i: typeof base) =>
    Cgi_235_ter_c.taxeActifsNonProfessionnels({
      ...on(day),
      valeurVenaleDesActifsIn: money(i.assets),
      partDetenueParUnePersonnePhysiqueIn: decimal(i.naturalPersonShare),
      pouvoirDeDecisionEnFaitIn: i.decisionPowerInFact,
      revenusPassifsIn: money(i.passiveIncome),
      produitsExploitationEtFinanciersIn: money(i.operatingAndFinancialIncome),
      assietteIn: money(i.base),
    })
  it('has no rule before 2026-02-21', () => {
    expect(textInForce(Cgi_235_ter_c, '2026-02-20')).toBeNull()
  })
  it('is due for exercices closed from 2026-12-31 only (loi n° 2026-103, art. 7, II)', () => {
    expect(isoDate(Loi_2026_103_7.exercicesConcernes(on('2026-12-30')).premiereCloture)).toBe('2026-12-31')
    const before = tax('2026-12-30', base)
    expect([before.exerciceConcerne, before.conditionActifs, before.taxeDue, cents(before.taxe)]).toEqual([false, true, false, 0])
    const r = tax('2026-12-31', base)
    expect([r.exerciceConcerne, r.taxeDue]).toEqual([true, true])
    expect(source(Loi_2026_103_7, '2026-12-31')).toBe('LEGIARTI000053511615')
  })
  it('is 20 % of the base when the three conditions are met', () => {
    const r = tax('2026-12-31', base)
    expect([r.conditionActifs, r.conditionDetention, r.conditionRevenusPassifs, r.taxeDue, decimalOf(r.taux), cents(r.taxe)]).toEqual([true, true, true, true, 0.2, eur(160_000)])
    expect(source(Cgi_235_ter_c, '2026-12-31')).toBe('LEGIARTI000053542687')
  })
  it('is not due under 5 M€ of assets, at 50 % of passive income, or under 50 % held', () => {
    const small = tax('2026-12-31', { ...base, assets: eur(5_000_000) - 1 })
    expect([small.conditionActifs, cents(small.taxe)]).toEqual([false, 0])
    const passive = tax('2026-12-31', { ...base, passiveIncome: eur(500_000) })
    expect([passive.conditionRevenusPassifs, passive.taxeDue]).toEqual([false, false])
    const held = tax('2026-12-31', { ...base, naturalPersonShare: 0.4999 })
    expect([held.conditionDetention, held.taxeDue]).toEqual([false, false])
  })
  it('counts decision power in fact, above 2^31 cents', () => {
    const r = tax('2027-06-30', { ...base, naturalPersonShare: 0.4999, decisionPowerInFact: true, base: 2 ** 33 })
    expect([r.taxeDue, cents(r.taxe)]).toEqual([true, 1_717_986_918])
  })
})

// Mécénat (CGI art. 238 bis)
describe('patronage reduction (CGI art. 238 bis)', () => {
  const reduction = (day: string, gifts: number, turnover: number, aid = 0) => Cgi_238_bis.reductionMecenat({ ...on(day), versementsIn: money(gifts), versementsAideAuxPersonnesIn: money(aid), chiffreAffairesIn: money(turnover) })
  it('has no rule before 2018-12-31', () => {
    expect(textInForce(Cgi_238_bis, '2018-12-30')).toBeNull()
  })
  it('is 60 % of the gifts within 20 000 € or 5 per mille of the turnover', () => {
    const r = reduction('2026-12-31', eur(5_000), eur(800_000))
    expect([cents(r.plafond), cents(r.reduction), cents(r.excedentReportable), r.declarationRequise]).toEqual([eur(20_000), eur(3_000), 0, false])
    expect(textInForce(Cgi_238_bis, '2026-12-31')?.version).toBe('Cgi238bis2026_07_10')
    expect(source(Cgi_238_bis, '2026-12-31')).toBe('LEGIARTI000054402913')
    const big = reduction('2022-01-01', eur(40_000), eur(10_000_000), eur(10_000))
    expect([cents(big.plafond), cents(big.reduction)]).toEqual([eur(50_000), eur(30_000)])
  })
  it('carries the excess forward', () => {
    const r = reduction('2026-12-31', eur(30_000), eur(800_000))
    expect([cents(r.versementsRetenus), cents(r.reduction), cents(r.excedentReportable), r.declarationRequise]).toEqual([eur(20_000), eur(12_000), eur(10_000), true])
  })
  it('had no floor in the version of 2018, 10 000 € in that of 2019', () => {
    const r2018 = reduction('2019-12-30', eur(5_000), eur(800_000))
    expect([cents(r2018.plafond), cents(r2018.reduction), cents(r2018.excedentReportable)]).toEqual([eur(4_000), eur(2_400), eur(1_000)])
    expect(textInForce(Cgi_238_bis, '2019-12-30')?.version).toBe('Cgi238bis2018_12_31')
    const r2019 = reduction('2019-12-31', eur(15_000), eur(800_000))
    expect([cents(r2019.plafond), cents(r2019.reduction)]).toEqual([eur(10_000), eur(6_000)])
    expect(textInForce(Cgi_238_bis, '2019-12-31')?.version).toBe('Cgi238bis2019_12_31')
  })
  it('drops to 40 % above 2 M€ from 2020-12-31, aid bodies aside', () => {
    expect(cents(reduction('2020-12-30', eur(3_000_000), eur(2_000_000_000), eur(500_000)).reduction)).toBe(eur(2_100_000))
    const r = reduction('2020-12-31', eur(3_000_000), eur(2_000_000_000), eur(500_000))
    expect([cents(r.plafond), cents(r.reduction)]).toEqual([eur(10_000_000), eur(1_900_000)])
  })
  it('drops the declaration in the version of 2027-01-01', () => {
    const r = reduction('2027-12-31', eur(15_000), eur(800_000))
    expect([cents(r.reduction), r.declarationRequise]).toEqual([eur(9_000), false])
    expect(textInForce(Cgi_238_bis, '2027-12-31')?.version).toBe('Cgi238bis2027_01_01')
    expect(source(Cgi_238_bis, '2027-12-31')).toBe('LEGIARTI000054140350')
  })
})

// SARL de famille (CGI art. 239 bis AA)
describe('family company option (CGI art. 239 bis AA)', () => {
  const base = { isSarl: true, eligibleActivity: true, allPartnersFamily: true, allPartnersAgree: true }
  const option = (i: typeof base) =>
    Cgi_239_bis_aa.optionSocieteDeFamille({
      ...on('2026-12-31'),
      societeAResponsabiliteLimiteeIn: i.isSarl,
      activiteIndustrielleCommercialeArtisanaleOuAgricoleIn: i.eligibleActivity,
      associesTousDeLaFamilleIn: i.allPartnersFamily,
      accordDeTousLesAssociesIn: i.allPartnersAgree,
    }).optionPossible
  it('has no rule before 2005-01-01', () => {
    expect(textInForce(Cgi_239_bis_aa, '2004-12-31')).toBeNull()
  })
  it('needs a family SARL with an eligible activity and the agreement of all', () => {
    expect(option(base)).toBe(true)
    expect(source(Cgi_239_bis_aa, '2026-12-31')).toBe('LEGIARTI000006309269')
    expect(option({ ...base, allPartnersFamily: false })).toBe(false)
    expect(option({ ...base, eligibleActivity: false })).toBe(false)
    expect(option({ ...base, allPartnersAgree: false })).toBe(false)
    expect(option({ ...base, isSarl: false })).toBe(false)
  })
})

// Crédit d'impôt outre-mer (CGI art. 244 quater W, III)
describe('overseas investment credit (CGI art. 244 quater W, III)', () => {
  type Input = { base: number; corporateTax: boolean; guyaneOrMayotte?: boolean; excluded?: boolean; fishingVessel?: boolean }
  const credit = (day: string, i: Input) =>
    Cgi_244_quater_w.creditImpotOutreMer({
      ...on(day),
      assietteIn: money(i.base),
      soumiseALImpotSurLesSocietesIn: i.corporateTax,
      realiseEnGuyaneOuAMayotteIn: i.guyaneOrMayotte ?? false,
      excluDeLaMajorationIn: i.excluded ?? false,
      navireDePecheATauxReduitIn: i.fishingVessel ?? false,
    })
  it('has no rule before 2018-12-31', () => {
    expect(textInForce(Cgi_244_quater_w, '2018-12-30')).toBeNull()
  })
  it('is 35 % under corporate tax, in Guyane too', () => {
    const r = credit('2026-12-31', { base: eur(100_000), corporateTax: true, guyaneOrMayotte: true })
    expect([decimalOf(r.taux), cents(r.credit)]).toEqual([0.35, eur(35_000)])
    expect(textInForce(Cgi_244_quater_w, '2026-12-31')?.version).toBe('Cgi244quaterw2026_01_01')
    expect(source(Cgi_244_quater_w, '2026-12-31')).toBe('LEGIARTI000053544344')
  })
  it('is 38,25 % under income tax, 45,9 % in Guyane and Mayotte', () => {
    const r = credit('2019-01-01', { base: 2 ** 33, corporateTax: false })
    expect([decimalOf(r.taux), cents(r.credit)]).toEqual([0.3825, 3_285_649_981])
    expect(textInForce(Cgi_244_quater_w, '2019-01-01')?.version).toBe('Cgi244quaterw2018_12_31')
    expect(cents(credit('2022-06-30', { base: eur(100_000), corporateTax: false, guyaneOrMayotte: true }).credit)).toBe(eur(45_900))
    expect(cents(credit('2022-06-30', { base: eur(100_000), corporateTax: false, guyaneOrMayotte: true, excluded: true }).credit)).toBe(eur(38_250))
  })
  it('is 25 % for some fishing vessels from 2024-03-29', () => {
    const vessel = { base: eur(100_000), corporateTax: true, fishingVessel: true }
    expect(decimalOf(credit('2024-03-28', vessel).taux)).toBe(0.35)
    const r = credit('2024-03-29', vessel)
    expect([decimalOf(r.taux), cents(r.credit)]).toEqual([0.25, eur(25_000)])
    expect(source(Cgi_244_quater_w, '2024-03-29')).toBe('LEGIARTI000049333125')
  })
})

// Versements anticipés de la contribution sociale (CGI art. 1668 D, I)
describe('social contribution instalments (CGI art. 1668 D, I)', () => {
  const instalments = (previousTax: number, alreadyPaid = 0, expected = 0) =>
    Cgi_1668_d.versementsAnticipes({ ...on('2026-12-31'), impotSocietesPrecedentIn: money(previousTax), abattementIn: money(eur(763_000)), versementsDejaPayesIn: money(alreadyPaid), contributionPrevueIn: money(expected) })
  it('has no rule before 2010-05-01', () => {
    expect(textInForce(Cgi_1668_d, '2010-04-30')).toBeNull()
  })
  it('is 3,3 % of the previous corporate tax above the allowance', () => {
    const r = instalments(eur(1_763_000), eur(16_500), eur(30_000))
    expect([cents(r.base), cents(r.montantDesVersements), int(r.nombreDeVersements), r.dispenseDeNouveauxVersements]).toEqual([eur(1_000_000), eur(33_000), 4, false])
    expect(source(Cgi_1668_d, '2026-12-31')).toBe('LEGIARTI000022178453')
    expect(cents(instalments(eur(763_000)).montantDesVersements)).toBe(0)
  })
  it('lets the company stop once the expected contribution is paid, above 2^31 cents', () => {
    const r = instalments(2 ** 33, eur(16_500), eur(16_500))
    expect([cents(r.montantDesVersements), r.dispenseDeNouveauxVersements]).toEqual([280_949_942, true])
  })
})

// Produits de participation du groupe (CGI art. 223 B, second paragraph)
describe('group dividend deduction (CGI art. 223 B)', () => {
  const deduction = (day: string, dividends = eur(100_000), parentSubsidiaryRegime = false, payerMember = true) =>
    Cgi_223_b.produitsDeParticipationDuGroupe({ ...on(day), produitsIn: money(dividends), regimeDesSocietesMeresIn: parentSubsidiaryRegime, versanteMembreDepuisPlusDUnExerciceIn: payerMember })
  it('has no rule before 2014-01-01', () => {
    expect(textInForce(Cgi_223_b, '2013-12-31')).toBeNull()
  })
  it('takes off all the dividends outside the parent-subsidiary regime to 2018, 99 % from 2019', () => {
    const r2018 = deduction('2018-12-31')
    expect([decimalOf(r2018.tauxRetranche), cents(r2018.montantRetranche)]).toEqual([1, eur(100_000)])
    expect(textInForce(Cgi_223_b, '2018-12-31')?.version).toBe('Cgi223b2016_01_01')
    const r = deduction('2019-01-01')
    expect([decimalOf(r.tauxRetranche), cents(r.montantRetranche)]).toEqual([0.99, eur(99_000)])
    expect(textInForce(Cgi_223_b, '2019-01-01')?.version).toBe('Cgi223b2019_01_01')
    expect(source(Cgi_223_b, '2019-01-01')).toBe('LEGIARTI000037987511')
    expect(textInForce(Cgi_223_b, '2026-12-31')?.version).toBe('Cgi223b2023_12_31')
  })
  it('takes off the 5 % quote-part of the parent-subsidiary regime in 2014 and 2015 only', () => {
    const r2015 = deduction('2015-12-31', eur(100_000), true)
    expect([cents(r2015.quotePartRetranchee), cents(r2015.montantRetranche)]).toEqual([eur(5_000), eur(5_000)])
    const r2016 = deduction('2016-01-01', eur(100_000), true)
    expect([cents(r2016.quotePartRetranchee), cents(r2016.montantRetranche)]).toEqual([0, 0])
  })
  it('takes off nothing when the payer is not a member for more than one exercice, above 2^31 cents', () => {
    expect(cents(deduction('2026-12-31', eur(100_000), false, false).montantRetranche)).toBe(0)
    expect(cents(deduction('2026-12-31', 2 ** 33).montantRetranche)).toBe(8_504_035_246)
  })
})

// Versement anticipé de la contribution sociale (CGI ann. III, art. 366 L)
describe('social contribution advance payment (CGI ann. III, art. 366 L)', () => {
  const advance = (day: string, referenceTax: number, months = 12) =>
    Cgian3_366_l.versementAnticipe({ ...on(day), impotDeReferenceIn: money(referenceTax), dureeExerciceEnMoisIn: integer(months), abattementIn: money(eur(763_000)) })
  it('has no rule before 2005-01-01', () => {
    expect(textInForce(Cgian3_366_l, '2004-12-31')).toBeNull()
  })
  it('dispenses the versements when the contribution is 3 000 € or less', () => {
    const r = advance('2026-03-15', eur(853_000))
    expect([cents(r.base), cents(r.contributionDeReference), r.dispense, cents(r.versement)]).toEqual([eur(90_000), eur(2_970), true, 0])
    const at3000 = advance('2026-03-15', eur(853_909.09))
    expect([cents(at3000.contributionDeReference), at3000.dispense]).toEqual([eur(3_000), true])
    const s = advance('2026-06-15', eur(1_063_000))
    expect([cents(s.contributionDeReference), s.dispense, cents(s.versement)]).toEqual([eur(9_900), false, eur(2_475)])
    expect(textInForce(Cgian3_366_l, '2026-06-15')?.version).toBe('Cgian3366l2005_01_01')
    expect(source(Cgian3_366_l, '2026-06-15')).toBe('LEGIARTI000006299617')
  })
  it('brings the reference tax to twelve months, above 2^31 cents', () => {
    const r = advance('2026-06-15', eur(1_500_000), 15)
    expect([cents(r.impotDouzeMois), cents(r.base), cents(r.versement)]).toEqual([eur(1_200_000), eur(437_000), 360_525])
    expect(cents(advance('2026-12-15', 2 ** 33).versement)).toBe(70_237_485)
  })
})

// Arrondi des bases d'imposition (CGI art. 1649 undecies)
describe('tax base rounding (CGI art. 1649 undecies)', () => {
  const rounded = (day: string, amount: number) => cents(Cgi_1649_undecies.arrondiDeLaBase({ ...on(day), montantIn: money(amount) }).montantArrondi)
  it('has no rule before 2002-03-31', () => {
    expect(textInForce(Cgi_1649_undecies, '2002-03-30')).toBeNull()
  })
  it('rounds to the nearest euro, 0,50 counting for one, negative amounts like their absolute value', () => {
    expect(rounded('2026-12-31', 123_449)).toBe(123_400)
    expect(rounded('2002-03-31', 123_450)).toBe(123_500)
    expect(textInForce(Cgi_1649_undecies, '2002-03-31')?.version).toBe('Cgi1649undecies2002_03_31')
    expect(source(Cgi_1649_undecies, '2002-03-31')).toBe('LEGIARTI000006306979')
    expect(rounded('2026-12-31', -250)).toBe(-300)
    expect(rounded('2026-12-31', -249)).toBe(-200)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(rounded('2026-12-31', 2 ** 33)).toBe(8_589_934_600)
  })
})
