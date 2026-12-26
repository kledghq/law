import { describe, expect, it } from 'vitest'
import * as Cgi_1695 from '../../src/modules/Cgi_1695.js'
import * as Cgi_258_a from '../../src/modules/Cgi_258_a.js'
import * as Cgi_259 from '../../src/modules/Cgi_259.js'
import * as Cgi_259_d from '../../src/modules/Cgi_259_d.js'
import * as Cgi_283 from '../../src/modules/Cgi_283.js'
import * as Cgi_298_sexdecies_g from '../../src/modules/Cgi_298_sexdecies_g.js'
import * as Cibs_l211_30 from '../../src/modules/Cibs_l211_30.js'
import * as Cibs_l211_31 from '../../src/modules/Cibs_l211_31.js'
import * as Cibs_l211_92 from '../../src/modules/Cibs_l211_92.js'
import * as Cibs_l211_93 from '../../src/modules/Cibs_l211_93.js'
import * as Cibs_l215_5 from '../../src/modules/Cibs_l215_5.js'
import * as Cibs_l217_3 from '../../src/modules/Cibs_l217_3.js'
import * as Cibs_l217_7 from '../../src/modules/Cibs_l217_7.js'
import * as Cibs_l231_38 from '../../src/modules/Cibs_l231_38.js'
import * as Cibs_l232_16 from '../../src/modules/Cibs_l232_16.js'
import * as Cibs_l232_18 from '../../src/modules/Cibs_l232_18.js'
import * as Ordonnance_2025_1247_49 from '../../src/modules/Ordonnance_2025_1247_49.js'
import { cents, date, integer, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

// Person liable for the VAT (CGI art. 283; CIBS art. L215-5 and L231-38 from 2027)

interface Parties { supplierFr: boolean; taxable?: boolean; identified?: boolean; establishedFr?: boolean }
const french: Parties = { supplierFr: true }
const foreign: Parties = { supplierFr: false }

const cgi283 = (day: string, op: (v: null) => Cgi_283.Operation, p: Parties) =>
  Cgi_283.redevable({
    dateAppreciationIn: date(day),
    operationIn: op(null),
    fournisseurEtabliEnFranceIn: p.supplierFr,
    destinataireAssujettiIn: p.taxable ?? true,
    destinataireIdentifieEnFranceIn: p.identified ?? true,
    destinataireEtabliEnFranceIn: p.establishedFr ?? true,
  })
const O = Cgi_283.Operation

const cibs2155 = (day: string, supplierFr: boolean, recipient: (v: null) => Cibs_l215_5.Destinataire, small = false) =>
  Cibs_l215_5.redevable({
    dateAppreciationIn: date(day),
    operationAssimileeIn: false,
    situeeSurUnTerritoireDeTaxationIn: true,
    siegeFournisseurSurUnTerritoireDeTaxationIn: supplierFr,
    etablissementFournisseurSurUnTerritoireDeTaxationIn: false,
    destinataireIn: recipient(null),
    petitAcquereurNonIdentifieIn: small,
  })
const D = Cibs_l215_5.Destinataire

describe('person liable (CGI art. 283)', () => {
  it('reverse-charges a B2B service of a supplier not established in France (CGI 283, 2)', () => {
    expect(cgi283('2026-06-30', O.PrestationArticle259_1, foreign)).toMatchObject({ enVigueur: true, destinataireRedevable: true, fournisseurSolidaire: false })
    expect(textInForce(Cgi_283, '2026-06-30')?.version).toBe('Cgi283_2026_03_14')
    expect(textInForce(Cgi_283, '2026-06-30')?.text?.source).toBe('LEGIARTI000051214570')
  })
  it('leaves the French supplier liable (283, 1)', () => {
    expect(cgi283('2026-06-30', O.PrestationArticle259_1, french).destinataireRedevable).toBe(false)
  })
  it('needs a French VAT number of the customer for goods of a foreign supplier (283, 1, second paragraph)', () => {
    expect(cgi283('2026-06-30', O.LivraisonDeBiens, foreign).destinataireRedevable).toBe(true)
    expect(cgi283('2026-06-30', O.LivraisonDeBiens, { ...foreign, identified: false }).destinataireRedevable).toBe(false)
  })
  it('reverse-charges intra-EU acquisitions, the seller jointly liable when the acquirer is abroad (2 bis)', () => {
    expect(cgi283('2026-06-30', O.AcquisitionIntracommunautaire, foreign)).toMatchObject({ destinataireRedevable: true, fournisseurSolidaire: false })
    expect(cgi283('2026-06-30', O.AcquisitionIntracommunautaire, { ...foreign, establishedFr: false }).fournisseurSolidaire).toBe(true)
  })
  it('reverse-charges construction subcontracting between French businesses (2 nonies)', () => {
    expect(cgi283('2014-01-01', O.TravauxImmobiliersSousTraites, french).destinataireRedevable).toBe(true)
    expect(textInForce(Cgi_283, '2014-01-01')?.version).toBe('Cgi283_2014_01_01')
    expect(cgi283('2026-06-30', O.TravauxImmobiliersSousTraites, { ...french, taxable: false }).destinataireRedevable).toBe(false)
  })
  it('follows the versions of 2 septies', () => {
    expect(cgi283('2019-12-31', O.GarantiesDOrigine, french).destinataireRedevable).toBe(false)
    expect(cgi283('2020-01-01', O.GarantiesDOrigine, french).destinataireRedevable).toBe(true)
    expect(cgi283('2026-03-13', O.GarantiesDeCapacite, french).destinataireRedevable).toBe(true)
    expect(cgi283('2026-03-14', O.GarantiesDeCapacite, french).destinataireRedevable).toBe(false)
  })
  it('has no rule before 2014', () => {
    expect(textInForce(Cgi_283, '2013-12-31')).toBeNull()
    expect(textInForce(Cibs_l215_5, '2013-12-31')).toBeNull()
  })
})

describe('person liable from 2027 (CIBS art. L215-5 and L231-38; CGI 283, 2 septies)', () => {
  it('moves to the CIBS on 1 January 2027 (L215-5)', () => {
    expect(textInForce(Cibs_l215_5, '2026-12-31')).toBeNull()
    expect(textInForce(Cibs_l215_5, '2027-01-01')?.version).toBe('Cibsl2155_2027_01_01')
    expect(textInForce(Cibs_l215_5, '2027-01-01')?.text?.source).toBe('LEGIARTI000054525595')
    // A B2B service, and goods: no French VAT number of the customer needed any more (no such input).
    expect(cibs2155('2027-01-01', false, D.Assujetti).destinataireRedevable).toBe(true)
    expect(cibs2155('2027-01-01', false, D.Assujetti, true).destinataireRedevable).toBe(false)
    expect(cibs2155('2027-01-01', false, D.Particulier).destinataireRedevable).toBe(false)
    expect(cibs2155('2027-01-01', false, D.PersonneMoraleNonAssujettie).destinataireRedevable).toBe(true)
  })
  it('keeps construction subcontracting (L231-38) and 283, 2 septies in 2027, and nothing for the cases not held', () => {
    // From France: L231-38 decides.
    expect(cibs2155('2027-06-30', true, D.Assujetti).fournieDepuisLEtranger).toBe(false)
    const r = Cibs_l231_38.redevable({ dateAppreciationIn: date('2027-06-30'), travauxImmobiliersIn: true, fournisseurSousTraitantIn: true, destinataireAssujettiIn: true, fournieDepuisLEtrangerIn: false })
    expect(r.destinataireRedevable).toBe(true)
    expect(textInForce(Cibs_l231_38, '2027-06-30')?.version).toBe('Cibsl23138_2027_01_01')
    // From abroad: L215-5 decides.
    expect(cibs2155('2027-06-30', false, D.Assujetti).fournieDepuisLEtranger).toBe(true)
    // 283, 2 septies stays in force; the other cases of 283 are not.
    expect(cgi283('2027-06-30', O.QuotasDEmission, french)).toMatchObject({ enVigueur: true, destinataireRedevable: true })
    expect(textInForce(Cgi_283, '2027-06-30')?.version).toBe('Cgi283_2026_03_14')
    expect(cgi283('2027-06-30', O.DechetsEtMatieresDeRecuperation, french).enVigueur).toBe(false)
    expect(cgi283('2027-06-30', O.AcquisitionIntracommunautaire, foreign).enVigueur).toBe(false)
  })
})

describe('joint liability of the principal of a processor (CGI art. 283, 5; CIBS L217-7)', () => {
  const cgi = (day: string, total: number, part: number, knew: boolean) =>
    Cgi_283.solidariteFacon({ dateAppreciationIn: date(day), chiffreAffairesFaconnierIn: money(total), chiffreAffairesAvecDonneurOrdreIn: money(part), donneurOrdreSansConnaissanceIn: !knew })
  it('needs more than half of the turnover', () => {
    expect(cgi('2026-06-30', 10_000_000, 5_000_000, true)).toMatchObject({ seuilDepasse: false, donneurOrdreSolidaire: false })
    expect(cgi('2026-06-30', 10_000_000, 5_000_001, true)).toMatchObject({ seuilDepasse: true, donneurOrdreSolidaire: true })
  })
  it('spares the principal that did not know', () => {
    expect(cgi('2026-06-30', 10_000_000, 8_000_000, false).donneurOrdreSolidaire).toBe(false)
  })
  it('handles turnovers above 2^31 cents, and moves to L217-7 in 2027', () => {
    expect(cgi('2026-12-31', 2 ** 33, 2 ** 32 + 1, true).donneurOrdreSolidaire).toBe(true)
    expect(textInForce(Cgi_283, '2026-12-31')?.version).toBe('Cgi283_2026_03_14')
    expect(textInForce(Cibs_l217_7, '2026-12-31')).toBeNull()
    const r = Cibs_l217_7.solidariteFacon({ dateAppreciationIn: date('2027-01-01'), volumeAffairesFournisseurIn: money(2 ** 33), volumeAffairesAvecDestinataireIn: money(2 ** 32 + 1), destinataireSavaitIn: true })
    expect(r.destinataireSolidaire).toBe(true)
    expect(textInForce(Cibs_l217_7, '2027-01-01')?.version).toBe('Cibsl2177_2027_01_01')
  })
})

describe('import VAT (CGI art. 1695, I)', () => {
  const collection = (day: string, taxable: boolean, identified: boolean, option = false) =>
    Cgi_1695.perceptionImportation({ dateAppreciationIn: date(day), redevableAssujettiIn: taxable, redevableIdentifieIn: identified, optionOuAutorisationIn: option })
  it('is paid at customs until 2014', () => {
    expect(collection('2014-12-31', true, true)).toMatchObject({ porteeSurLaDeclaration: false, percueCommeEnDouane: true })
    expect(textInForce(Cgi_1695, '2014-12-31')?.version).toBe('Cgi1695_2011_01_01')
  })
  it('is self-assessed on option or authorisation from 2015 to 2021', () => {
    expect(collection('2021-12-31', true, true).porteeSurLaDeclaration).toBe(false)
    expect(collection('2021-12-31', true, true, true).porteeSurLaDeclaration).toBe(true)
  })
  it('is self-assessed by every identified importer from 2022', () => {
    expect(collection('2022-01-01', true, true)).toMatchObject({ porteeSurLaDeclaration: true, percueCommeEnDouane: false })
    expect(textInForce(Cgi_1695, '2022-01-01')).toMatchObject({ version: 'Cgi1695_2022_01_01', text: { source: 'LEGIARTI000044983717' } })
    expect(collection('2026-12-12', false, false)).toMatchObject({ porteeSurLaDeclaration: false, percueCommeEnDouane: true })
    expect(textInForce(Cgi_1695, '2026-12-12')?.version).toBe('Cgi1695_2023_12_31')
  })
  it('still holds in 2027', () => {
    expect(collection('2027-06-30', true, true).porteeSurLaDeclaration).toBe(true)
  })
  it('has no rule before 2011', () => {
    expect(textInForce(Cgi_1695, '2010-12-31')).toBeNull()
  })
})

describe('option or authorisation to self-assess import VAT and its period (CGI art. 1695, II)', () => {
  const eligible = (day: string, o: { eu: boolean; imports?: number; conditions?: boolean; aeo?: boolean }) =>
    Cgi_1695.eligibiliteOption({
      dateAppreciationIn: date(day),
      etabliDansLUnionIn: o.eu,
      agrementDomiciliationUniqueIn: false,
      nombreImportationsDouzeMoisIn: integer(o.imports ?? 0),
      systemeDeGestionIn: o.conditions ?? false,
      absenceDInfractionsIn: o.conditions ?? false,
      solvabiliteIn: o.conditions ?? false,
      operateurEconomiqueAgreeIn: o.aeo ?? false,
    }).eligible
  it('asks four imports and three other conditions from 2017, or the AEO status', () => {
    expect(eligible('2019-06-30', { eu: true, imports: 4, conditions: true })).toBe(true)
    expect(eligible('2019-06-30', { eu: true, imports: 3, conditions: true })).toBe(false)
    expect(eligible('2019-06-30', { eu: true, aeo: true })).toBe(true)
  })
  it('opened the option to every EU importer on 22 June 2016, and has none from 2022', () => {
    expect(eligible('2016-06-21', { eu: true })).toBe(false)
    expect(eligible('2016-06-22', { eu: true })).toBe(true)
    expect(eligible('2022-01-01', { eu: true, aeo: true })).toBe(false)
  })
  it('runs from the first day of the next month to 31 December of the third year after', () => {
    const period = (day: string) => Cgi_1695.periodeOption({ dateAppreciationIn: date(day), dateDemandeOuDecisionIn: date(day) })
    const p2015 = period('2015-03-15')
    expect([p2015.prevue, isoDate(p2015.debut), isoDate(p2015.fin)]).toEqual([true, '2015-04-01', '2018-12-31'])
    const p2019 = period('2019-12-31')
    expect([p2019.prevue, isoDate(p2019.debut), isoDate(p2019.fin)]).toEqual([true, '2020-01-01', '2023-12-31'])
    expect(period('2022-01-01').prevue).toBe(false)
    expect(period('2014-12-31').prevue).toBe(false)
  })
})

describe('threshold of EU distance sales (CGI art. 259 D; CIBS L232-16)', () => {
  const cgi = (day: string, previous: number, current: number) => Cgi_259_d.seuil({ dateAppreciationIn: date(day), valeurAnneePrecedenteIn: money(previous), valeurAnneeEnCoursIn: money(current) })
  it('is 10 000 EUR, exceeded by one cent more in either year', () => {
    const r = cgi('2026-12-12', 1_000_000, 1_000_000)
    expect([r.prevu, cents(r.seuil), r.depasse]).toEqual([true, 1_000_000, false])
    expect(textInForce(Cgi_259_d, '2026-12-12')?.version).toBe('Cgi259d2025_01_01')
    expect(cgi('2026-12-12', 0, 1_000_001).depasse).toBe(true)
    expect(cgi('2026-12-12', 2 ** 33, 0).depasse).toBe(true)
  })
  it('starts with the text of 31 December 2018 and moves to L232-16 in 2027', () => {
    expect(cgi('2018-12-30', 0, 0).prevu).toBe(false)
    expect(cgi('2018-12-31', 0, 0).prevu).toBe(true)
    expect(textInForce(Cgi_259_d, '2018-12-31')?.version).toBe('Cgi259d2018_12_31')
    const r = Cibs_l232_16.petitVendeurADistance({ dateAppreciationIn: date('2027-01-01'), etabliDansUnSeulEtatMembreIn: true, contrevaleursAnneePrecedenteIn: money(1_000_001), contrevaleursAnneeEnCoursIn: money(0), renonciationIn: false })
    expect([cents(r.plafond), r.plafondDepasse]).toEqual([1_000_000, true])
    expect(textInForce(Cibs_l232_16, '2027-01-01')).toMatchObject({ version: 'Cibsl23216_2027_01_01', text: { source: 'LEGIARTI000054524622' } })
  })
})

describe('place of an EU distance sale of goods (CGI art. 258 A; CIBS L232-18)', () => {
  interface Sale { day?: string; toFrance?: boolean; current?: number; previous?: number; option?: boolean; oneState?: boolean; excluded?: boolean; arrival?: number }
  const cgi = (s: Sale) =>
    Cgi_258_a.lieuVenteADistance({
      dateAppreciationIn: date(s.day ?? '2026-12-12'),
      sensIn: (s.toFrance ? Cgi_258_a.Sens.VersLaFrance : Cgi_258_a.Sens.DepuisLaFrance)(null),
      valeurAnneePrecedenteIn: money(s.previous ?? 300_000),
      valeurAnneeEnCoursIn: money(s.current ?? 900_000),
      seuilEtatDArriveeIn: money(s.arrival ?? 0),
      optionIn: s.option ?? false,
      etabliDansUnSeulEtatMembreIn: s.oneState ?? true,
      exclueIn: s.excluded ?? false,
    })
  it('taxes in France under the threshold, at arrival above it or on option', () => {
    const r = cgi({})
    expect([r.regleApplicable, r.situeEnFrance, cents(r.seuil), r.seuilDepasse]).toEqual([true, true, 1_000_000, false])
    expect(textInForce(Cgi_258_a, '2026-12-12')?.version).toBe('Cgi258a2021_07_01')
    expect(cgi({ current: 1_000_001 })).toMatchObject({ situeEnFrance: false, seuilDepasse: true })
    expect(cgi({ option: true }).situeEnFrance).toBe(false)
    expect(cgi({ oneState: false }).situeEnFrance).toBe(false)
  })
  it('taxes sales to France there above the threshold', () => {
    expect(cgi({ toFrance: true }).situeEnFrance).toBe(false)
    expect(cgi({ toFrance: true, current: 2 ** 33 }).situeEnFrance).toBe(true)
  })
  it('does not decide an excluded sale, nor a sale to France before 1 July 2021 (CGI 258 B)', () => {
    expect(cgi({ excluded: true }).regleApplicable).toBe(false)
    expect(cgi({ day: '2021-06-30', toFrance: true }).regleApplicable).toBe(false)
  })
  it('used the threshold of the member state of arrival before 1 July 2021', () => {
    const old: Sale = { day: '2021-06-30', previous: 6_000_000, current: 10_000_000, arrival: 10_000_000 }
    const r = cgi(old)
    expect([r.regleApplicable, r.situeEnFrance, cents(r.seuil)]).toEqual([true, true, 10_000_000])
    expect(textInForce(Cgi_258_a, '2021-06-30')?.version).toBe('Cgi258a2015_06_20')
    expect(cgi({ ...old, current: 10_000_001 }).situeEnFrance).toBe(false)
  })
  it('moves to L232-18 in 2027: taxed in the seller member state under the threshold, else at destination (L211-142)', () => {
    const args = (current: number) => ({ dateAppreciationIn: date('2027-01-01'), etabliDansUnSeulEtatMembreIn: true, contrevaleursAnneePrecedenteIn: money(300_000), contrevaleursAnneeEnCoursIn: money(current), renonciationIn: false })
    expect(Cibs_l232_18.lieuOperation(args(900_000)).situeeDansLEtatDuVendeur).toBe(true)
    expect(cents(Cibs_l232_16.petitVendeurADistance(args(900_000)).plafond)).toBe(1_000_000)
    expect(textInForce(Cibs_l232_18, '2027-01-01')?.version).toBe('Cibsl23218_2027_01_01')
    // Above the threshold: a sale from France is taxed at arrival, a sale to France is taxed in France.
    expect(Cibs_l232_18.lieuOperation(args(1_000_001)).situeeDansLEtatDuVendeur).toBe(false)
    expect(Cibs_l232_16.petitVendeurADistance(args(1_000_001)).plafondDepasse).toBe(true)
  })
})

describe('place of digital services to consumers (CGI art. 259 D)', () => {
  const P = Cgi_259_d.Prestataire
  const C = Cgi_259_d.Preneur
  const place = (o: { day?: string; supplier?: (v: null) => Cgi_259_d.Prestataire; customer?: (v: null) => Cgi_259_d.Preneur; current?: number; option?: boolean }) =>
    Cgi_259_d.lieuServiceNumerique({
      dateAppreciationIn: date(o.day ?? '2026-12-12'),
      prestataireIn: (o.supplier ?? P.UniquementEnFrance)(null),
      preneurIn: (o.customer ?? C.DansUnAutreEtatMembre)(null),
      valeurAnneePrecedenteIn: money(0),
      valeurAnneeEnCoursIn: money(o.current ?? 999_999),
      optionIn: o.option ?? false,
    }).situeEnFrance
  it('stays in France for a French supplier under the threshold', () => {
    expect(place({})).toBe(true)
    expect(place({ current: 1_000_001 })).toBe(false)
    expect(place({ option: true })).toBe(false)
  })
  it('is in France for a customer living there, but for a small supplier of one other member state', () => {
    expect(place({ supplier: P.PrestataireHorsUnion, customer: C.EnFrance })).toBe(true)
    expect(place({ supplier: P.DansUnSeulAutreEtatMembre, customer: C.EnFrance })).toBe(false)
    expect(place({ day: '2016-06-30', supplier: P.DansUnSeulAutreEtatMembre, customer: C.EnFrance })).toBe(true)
  })
  it('has no rule held from 2027', () => {
    expect(textInForce(Cgi_259_d, '2027-01-01')).toBeNull()
  })
})

describe('place of supply of services, general rule (CGI art. 259; CIBS L211-92 and L211-93)', () => {
  const I = Cgi_259.Implantation
  const cgi = (taxable: boolean, seat: (v: null) => Cgi_259.Implantation, establishment: (v: null) => Cgi_259.Implantation = I.Aucune, home = false) =>
    Cgi_259.lieuPrestation({ dateAppreciationIn: date('2026-12-12'), preneurAssujettiIn: taxable, siegeIn: seat(null), etablissementStableIn: establishment(null), domicileEnFranceIn: home })
  it('locates a B2B service at the customer (CGI 259, 1°)', () => {
    const r = cgi(true, I.EnFrance)
    expect([r.situeEnFrance, r.partieDeterminante.tag]).toEqual([true, 'LePreneur'])
    expect(textInForce(Cgi_259, '2026-12-12')).toMatchObject({ version: 'Cgi259_2010_01_01', text: { source: 'LEGIARTI000021642728' } })
    expect(cgi(true, I.EnFrance, I.HorsDeFrance).situeEnFrance).toBe(false)
    expect(cgi(true, I.HorsDeFrance, I.EnFrance).situeEnFrance).toBe(true)
  })
  it('locates a B2C service at the supplier (CGI 259, 2°)', () => {
    const r = cgi(false, I.HorsDeFrance)
    expect(r.situeEnFrance).toBe(false)
    expect(r.partieDeterminante.tag).toBe('LePrestataire')
    expect(cgi(false, I.Aucune, I.Aucune, true).situeEnFrance).toBe(true)
  })
  it('moves to L211-92 and L211-93 in 2027', () => {
    const J = Cibs_l211_31.Implantation
    const b2b = Cibs_l211_92.lieuPrestation({ dateAppreciationIn: date('2027-01-01'), siegeIn: J.SurLeTerritoireDeTaxation(null), etablissementStableIn: J.Aucune(null), residenceSurLeTerritoireIn: false })
    expect(b2b.situeSurLeTerritoireDeTaxation).toBe(true)
    expect(textInForce(Cibs_l211_92, '2027-01-01')?.version).toBe('Cibsl21192_2027_01_01')
    const K = Cibs_l211_30.Implantation
    const b2c = Cibs_l211_93.lieuPrestation({ dateAppreciationIn: date('2027-01-01'), siegeIn: K.HorsDuTerritoireDeTaxation(null), etablissementStableIn: K.SurLeTerritoireDeTaxation(null), residenceSurLeTerritoireIn: false })
    expect(b2c.situeSurLeTerritoireDeTaxation).toBe(true)
    expect(textInForce(Cibs_l211_93, '2027-01-01')?.version).toBe('Cibsl21193_2027_01_01')
  })
  it('has no rule before 2010', () => {
    expect(textInForce(Cgi_259, '2009-12-31')).toBeNull()
  })
})

describe('one-stop shop of the Union (CGI art. 298 sexdecies G, I and V)', () => {
  const Op = Cgi_298_sexdecies_g.Operation
  const oss = (day: string, op: (v: null) => Cgi_298_sexdecies_g.Operation, o: { electronic?: boolean; inConsumptionState?: boolean; nonTaxable?: boolean; sameState?: boolean } = {}) => {
    const r = Cgi_298_sexdecies_g.regimeParticulier({
      dateAppreciationIn: date(day),
      operationIn: op(null),
      etabliEnFranceIn: true,
      destinataireNonAssujettiIn: o.nonTaxable ?? true,
      imposableDansUnAutreEtatMembreIn: true,
      etabliDansLEtatDeConsommationIn: o.inConsumptionState ?? false,
      serviceDeLArticle259DIn: o.electronic ?? false,
      departEtArriveeDansLeMemeEtatIn: o.sameState ?? false,
    })
    return { eligible: r.peutSePrevaloir, periodStart: isoDate(r.debutPeriode), periodEnd: isoDate(r.finPeriode) }
  }
  it('has no rule before 2015-01-01', () => {
    expect(textInForce(Cgi_298_sexdecies_g, '2014-12-31')).toBeNull()
  })
  it('takes only the electronic services until 2021-06-30', () => {
    expect(oss('2015-01-01', Op.PrestationDeServices, { electronic: true })).toEqual({ eligible: true, periodStart: '2015-01-01', periodEnd: '2015-03-31' })
    expect(textInForce(Cgi_298_sexdecies_g, '2015-01-01')).toMatchObject({ version: 'Cgi298sexdeciesg2015_01_01', text: { source: 'LEGIARTI000021642665' } })
    expect(oss('2018-05-15', Op.PrestationDeServices).eligible).toBe(false)
    expect(oss('2021-06-30', Op.VenteADistanceIntracommunautaire).eligible).toBe(false)
  })
  it('takes the distance sales and every service to consumers from 2021-07-01', () => {
    expect(oss('2021-07-01', Op.VenteADistanceIntracommunautaire)).toEqual({ eligible: true, periodStart: '2021-07-01', periodEnd: '2021-09-30' })
    expect(textInForce(Cgi_298_sexdecies_g, '2021-07-01')).toMatchObject({ version: 'Cgi298sexdeciesg2021_07_01', text: { source: 'LEGIARTI000041471209' } })
    expect(oss('2027-11-30', Op.PrestationDeServices)).toEqual({ eligible: true, periodStart: '2027-10-01', periodEnd: '2027-12-31' })
    expect(oss('2026-12-31', Op.PrestationDeServices, { inConsumptionState: true }).eligible).toBe(false)
    expect(oss('2026-12-31', Op.PrestationDeServices, { nonTaxable: false }).eligible).toBe(false)
    expect(oss('2024-02-29', Op.LivraisonFaciliteeParUneInterface, { sameState: true })).toMatchObject({ eligible: true, periodEnd: '2024-03-31' })
    expect(oss('2024-02-29', Op.LivraisonFaciliteeParUneInterface).eligible).toBe(false)
  })
})

describe('correction of a one-stop shop return (CGI art. 298 sexdecies G, VI)', () => {
  const correction = (day: string, due: string) => {
    const r = Cgi_298_sexdecies_g.modificationDeclaration({ dateAppreciationIn: date(day), dateLimiteInitialeIn: date(due) })
    return { provided: r.modificationPrevue, lastDay: isoDate(r.dateLimiteModification), inTime: r.dansLeDelai }
  }
  it('allows corrections for three years after the due date from 2021-07-01', () => {
    expect(correction('2027-04-30', '2024-04-30')).toEqual({ provided: true, lastDay: '2027-04-30', inTime: true })
    expect(correction('2027-05-01', '2024-04-30').inTime).toBe(false)
    expect(correction('2027-02-28', '2024-02-29')).toMatchObject({ lastDay: '2027-02-28', inTime: true })
  })
  it('provides none in the version of 2015', () => {
    expect(correction('2021-06-30', '2021-04-30')).toMatchObject({ provided: false, inTime: false })
    expect(textInForce(Cgi_298_sexdecies_g, '2014-12-31')).toBeNull()
  })
})

describe('payment of the one-stop shop return (CGI art. 298 sexdecies G, VIII; CIBS L217-3; ordonnance 2025-1247 art. 15)', () => {
  const day = (d: ReturnType<typeof Cgi_298_sexdecies_g.delaiDePaiement>['dernierJour']) => {
    const x = optional(d)
    return x === null ? null : isoDate(x)
  }
  const pay = (periodEnd: string) => Ordonnance_2025_1247_49.paiementGuichetUnique({ dateAppreciationIn: date(periodEnd) })
  it('pays by the end of the month after the quarter, under the CGI until 2026 and CIBS L217-3 from 2027', () => {
    expect([pay('2026-12-31').code.tag, day(pay('2026-12-31').dernierJour)]).toEqual(['CodeGeneralDesImpots', '2027-01-31'])
    expect([pay('2027-03-31').code.tag, day(pay('2027-03-31').dernierJour)]).toEqual(['CodeDesImpositionsSurLesBiensEtServices', '2027-04-30'])
    expect(day(Cgi_298_sexdecies_g.delaiDePaiement({ dateAppreciationIn: date('2021-09-30') }).dernierJour)).toBe('2021-10-31')
    // Version of 2015: twenty days after the quarter.
    expect(day(Cgi_298_sexdecies_g.delaiDePaiement({ dateAppreciationIn: date('2021-03-31') }).dernierJour)).toBe('2021-04-20')
    expect(Cibs_l217_3.paiementAuGuichet({ dateAppreciationIn: date('2027-01-01'), guichetMisEnOeuvreParLaFranceIn: false }).dispositionsFrancaises).toBe(false)
  })
  it('no rule before 2015', () => {
    expect(pay('2014-12-31').code.tag).toBe('AucunCode')
    expect(day(pay('2014-12-31').dernierJour)).toBeNull()
  })
})
