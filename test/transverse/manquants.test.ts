import { describe, expect, it } from 'vitest'
import * as Bpf_2026_cadre_c from '../../src/modules/Bpf_2026_cadre_c.js'
import * as Bpf_2026_cadre_d from '../../src/modules/Bpf_2026_cadre_d.js'
import * as Ccom_a123_61_1 from '../../src/modules/Ccom_a123_61_1.js'
import * as Ccom_a441_2 from '../../src/modules/Ccom_a441_2.js'
import * as Ccom_d441_6 from '../../src/modules/Ccom_d441_6.js'
import * as Ccom_l123_5_1 from '../../src/modules/Ccom_l123_5_1.js'
import * as Ccom_l223_1 from '../../src/modules/Ccom_l223_1.js'
import * as Ccom_l225_37 from '../../src/modules/Ccom_l225_37.js'
import * as Ccom_l227_1 from '../../src/modules/Ccom_l227_1.js'
import * as Ccom_l441_14 from '../../src/modules/Ccom_l441_14.js'
import * as Ccom_r223_36 from '../../src/modules/Ccom_r223_36.js'
import * as Ccom_r225_166 from '../../src/modules/Ccom_r225_166.js'
import * as Ccom_r247_3 from '../../src/modules/Ccom_r247_3.js'
import * as Cgi_158 from '../../src/modules/Cgi_158.js'
import * as Cgi_223_quater from '../../src/modules/Cgi_223_quater.js'
import * as Cgi_234_duodecies from '../../src/modules/Cgi_234_duodecies.js'
import * as Cgi_234_nonies from '../../src/modules/Cgi_234_nonies.js'
import * as Cgi_234_quindecies from '../../src/modules/Cgi_234_quindecies.js'
import * as Cgi_93 from '../../src/modules/Cgi_93.js'
import * as Cibs_l421_110 from '../../src/modules/Cibs_l421_110.js'
import * as Cibs_l421_111 from '../../src/modules/Cibs_l421_111.js'
import * as Cibs_l421_124 from '../../src/modules/Cibs_l421_124.js'
import * as Cibs_l421_126 from '../../src/modules/Cibs_l421_126.js'
import * as Cibs_l421_127 from '../../src/modules/Cibs_l421_127.js'
import * as Cibs_l421_139 from '../../src/modules/Cibs_l421_139.js'
import * as F2050_2026_2052 from '../../src/modules/F2050_2026_2052.js'
import { CatalaError, absent, cents, date, int, integer, money, optional, percentOf, present, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => n * 100
const BIG = 3_000_000_000 // above 2^31 cents

describe('contribution sur les revenus locatifs (CGI 234 nonies to 234 quindecies)', () => {
  it('takes 2,5 % of the base from 2005-12-31 (CGI 234 quindecies, LEGIARTI000006303828)', () => {
    const contribution = (asOf: string, base: number) => Cgi_234_quindecies.contribution({ ...on(asOf), baseIn: money(base) })
    expect(contribution('2005-12-30', eur(1000)).applicable).toBe(false)
    const r = contribution('2005-12-31', eur(1000))
    expect(r.applicable).toBe(true)
    expect(percentOf(r.taux)).toBe(2.5)
    expect(cents(r.contribution)).toBe(eur(25))
    expect(cents(contribution('2026-12-13', BIG).contribution)).toBe(75_000_000)
    expect(textInForce(Cgi_234_quindecies, '2026-12-13')?.text?.source).toBe('LEGIARTI000006303828')
  })

  it('puts a rental of a building of fifteen years in the scope, unless exempt (CGI 234 nonies)', () => {
    const A = Cgi_234_nonies.AutreExoneration
    const scope = (asOf: string, completed: string, rent: number, vat: boolean, other = A.Aucune(null)) =>
      Cgi_234_nonies.location({ ...on(asOf), achevementImmeubleIn: date(completed), loyerAnnuelDuLocalIn: money(rent), soumiseALaTvaIn: vat, autreExonerationIn: other })
    expect(scope('2019-08-31', '2000-01-01', eur(24_000), false).applicable).toBe(false)
    const r = scope('2019-09-01', '2000-01-01', eur(24_000), false)
    expect(r).toMatchObject({ applicable: true, immeubleDeQuinzeAns: true, dansLeChamp: true })
    expect(r.exoneration.tag).toBe('PasExoneree')
    expect(cents(r.seuilParLocal)).toBe(eur(1830))
    const atThreshold = scope('2026-12-13', '2000-01-01', eur(1830), false)
    expect([atThreshold.exoneration.tag, atThreshold.dansLeChamp]).toEqual(['LoyerAuPlusSeuil', false])
    const vat = scope('2026-12-13', '2000-01-01', BIG, true)
    expect([vat.exoneration.tag, vat.dansLeChamp]).toEqual(['SoumiseALaTva', false])
    const holiday = scope('2026-12-13', '2000-01-01', BIG, false, A.VillageDeVacances(null))
    expect(holiday.exoneration.tag).not.toBe('PasExoneree')
    expect(holiday.dansLeChamp).toBe(false)
    expect(scope('2026-12-13', '2015-06-01', BIG, false).dansLeChamp).toBe(false)
  })

  it('pays an instalment of 2,5 % of the net income of the previous exercice (CGI 234 duodecies)', () => {
    const instalment = (asOf: string, previous: number, expected: number | null = null) =>
      Cgi_234_duodecies.acompte({ ...on(asOf), declarationArticle223In: true, tauxArticle219BisIn: false, recettesNettesExercicePrecedentIn: money(previous), contributionPrevueIn: expected === null ? absent : present(money(expected)) })
    expect(instalment('2013-12-31', eur(10_000)).applicable).toBe(false)
    const r = instalment('2014-01-01', eur(10_000))
    expect(r.bailleurDuI).toBe(true)
    expect(percentOf(r.tauxAcompte)).toBe(2.5)
    expect([cents(r.acompte), cents(r.versement)]).toEqual([eur(250), eur(250)])
    expect(cents(instalment('2026-12-13', BIG, eur(100)).versement)).toBe(eur(100))
  })
})

describe('approval of the sumptuary expenses (CGI 223 quater)', () => {
  it('asks the meeting to approve the expenses of 39, 4', () => {
    const approval = (asOf: string, liable: boolean, expenses: number) => Cgi_223_quater.approbation({ ...on(asOf), passibleIsHors206_5In: liable, depensesArticle39_4In: money(expenses) })
    expect(approval('1980-01-18', true, eur(5000)).applicable).toBe(false)
    expect(approval('1980-01-19', true, eur(5000))).toMatchObject({ applicable: true, comptabilisationDistincte: true, approbationParLAssemblee: true })
    expect(approval('2026-12-13', true, 0).approbationParLAssemblee).toBe(false)
    expect(approval('2026-12-13', false, BIG).approbationParLAssemblee).toBe(false)
  })
})

describe('eligibility to the dividend abatement (CGI 158, 3, 2 and 3)', () => {
  it('opens the abatement to distributions of companies at the IS', () => {
    const eligible = (liable: boolean, excluded = false) =>
      Cgi_158.eligibiliteAbattement({ ...on('2026-12-13'), distributricePassibleIsIn: liable, siegeUeOuConventionIn: true, decisionReguliereIn: true, casExcluIn: excluded }).eligible
    expect(eligible(true)).toBe(true)
    expect(eligible(false)).toBe(false)
    expect(eligible(true, true)).toBe(false)
  })
})

describe('vehicle taxes (CIBS L421-110, L421-111, L421-123 to L421-144)', () => {
  it('exempts by ground from 2022', () => {
    expect(textInForce(Cibs_l421_127, '2021-12-31')).toBeNull()
    expect(Cibs_l421_127.exoneration({ ...on('2022-01-01'), personnePhysiqueEnNomPropreIn: true }).exonere).toBe(true)
    expect(textInForce(Cibs_l421_139, '2026-12-13')).not.toBeNull()
    expect(Cibs_l421_139.exoneration({ ...on('2026-12-13'), personnePhysiqueEnNomPropreIn: true }).exonere).toBe(true)
    expect(Cibs_l421_124.exoneration({ ...on('2026-12-13'), electriciteHydrogeneExclusivementIn: true }).exonere).toBe(true)
    expect(textInForce(Cibs_l421_126, '2027-01-01')?.text?.source).toBe('LEGIARTI000053150476')
  })

  it('weighs the vehicles whose costs the company bears by the distance (L421-110)', () => {
    const share = (asOf: string, km: number) => Cibs_l421_110.pourcentage({ ...on(asOf), distanceAnnuelleIn: integer(km) })
    expect(share('2021-12-31', 20_000).applicable).toBe(false)
    expect(percentOf(share('2022-01-01', 20_000).pourcentage)).toBe(25)
    expect(percentOf(share('2026-12-13', 15_000).pourcentage)).toBe(0)
    expect(percentOf(share('2026-12-13', 45_001).pourcentage)).toBe(100)
  })

  it('takes 15 000 € off the cumulated taxes (L421-111)', () => {
    const minoration = (asOf: string, cumulated: number) => Cibs_l421_111.minoration({ ...on(asOf), montantCumuleIn: money(cumulated) })
    expect(minoration('2021-12-31', eur(18_000)).applicable).toBe(false)
    expect(cents(minoration('2022-01-01', eur(18_000)).montantDu)).toBe(eur(3000))
    expect(cents(minoration('2026-12-13', eur(12_000)).montantDu)).toBe(0)
    expect(cents(minoration('2026-12-13', BIG).montantDu)).toBe(BIG - eur(15_000))
  })
})

describe('meal of the exploitant (CGI 93, 1; BOI-BNC-BASE-40-60-60)', () => {
  it('deducts the extra cost of a meal up to the limit', () => {
    const meal = (asOf: string, paid: number) => Cgi_93.repasDeLExploitant({ ...on(asOf), montantPayeIn: money(paid) })
    expect(meal('2021-12-31', 1500).applicable).toBe(false)
    expect(cents(meal('2022-01-01', 1500).partDeductible)).toBe(1000)
    const r = meal('2026-12-13', 2500)
    expect([r.valeurDuRepasAuDomicile, r.limiteDeDepenseExcessive, r.partDeductible, r.partPersonnelle].map(cents)).toEqual([550, 2140, 1590, 910])
    expect(cents(meal('2024-06-30', 2000).partDeductible)).toBe(1465)
    expect(meal('2027-01-01', 2000).applicable).toBe(false)
    expect(cents(meal('2026-12-13', BIG).partPersonnelle)).toBe(BIG - 1590)
  })
})

describe('company law', () => {
  it('payment delays in the management report (L441-14, D441-6)', () => {
    const info = (asOf: string, certified: boolean) => Ccom_l441_14.informations({ ...on(asOf), comptesCertifiesIn: certified })
    const report = (asOf: string, derogation = false, contractual = false) =>
      Ccom_d441_6.rapport({ ...on(asOf), comptesCertifiesIn: true, choixDerogationIn: derogation, delaisContractuelsSpecifiquesIn: contractual })
    expect(info('2019-04-25', true).applicable).toBe(false)
    expect(info('2019-04-26', true)).toMatchObject({ applicable: true, informationsRequises: true })
    // No presentation set by D441-6 on that day yet.
    expect(report('2019-04-26').applicable).toBe(false)
    expect(info('2026-12-13', true)).toMatchObject({ informationsRequises: true, attestationDuCommissaire: true })
    const r = report('2026-12-13')
    expect([r.presentation.tag, r.tranchesDeRetard, r.referenceDesRetards.tag]).toEqual(['FacturesEchuesNonRegleesALaCloture', true, 'DelaisLegaux'])
    const d = report('2026-12-13', true, true)
    expect([d.presentation.tag, d.referenceDesRetards.tag]).toEqual(['FacturesEnRetardAuCoursDeLExercice', 'DelaisContractuels'])
    expect(info('2026-12-13', false).informationsRequises).toBe(false)
  })

  it('delay bands of the model tables (A441-2, annexe 4-1)', () => {
    const band = (asOf: string, days: number) => optional(Ccom_a441_2.trancheDeRetard({ ...on(asOf), retardIn: integer(days) }).colonne)?.tranche.tag ?? null
    expect(textInForce(Ccom_a441_2, '2017-03-21')).toBeNull()
    expect(band('2017-03-21', 45)).toBeNull()
    expect(Ccom_a441_2.tranches(on('2017-03-21')).colonnes).toEqual([])
    const edges = [0, 1, 30, 31, 60, 61, 90, 91, 10_000].map((d) => band('2026-12-31', d))
    expect(edges).toEqual(['ZeroJour', 'De1A30Jours', 'De1A30Jours', 'De31A60Jours', 'De31A60Jours', 'De61A90Jours', 'De61A90Jours', 'De91JoursEtPlus', 'De91JoursEtPlus'])
    // The columns in the order of the tables, as the payment delays tables list them today.
    const columns = Ccom_a441_2.tranches(on('2026-12-31')).colonnes.map((c) => ({ id: c.tranche.tag, from: int(c.premierJour), to: optional(c.dernierJour) === null ? null : int(optional(c.dernierJour)!) }))
    expect(columns).toEqual([
      { id: 'ZeroJour', from: 0, to: 0 },
      { id: 'De1A30Jours', from: 1, to: 30 },
      { id: 'De31A60Jours', from: 31, to: 60 },
      { id: 'De61A90Jours', from: 61, to: 90 },
      { id: 'De91JoursEtPlus', from: 91, to: null },
    ])
    // A delay cannot be negative.
    expect(() => band('2026-12-31', -1)).toThrow(CatalaError)
  })

  it('report on corporate governance (L225-37)', () => {
    expect(textInForce(Ccom_l225_37, '2017-07-13')).toBeNull()
    expect(Ccom_l225_37.rapportGouvernement({ ...on('2017-07-14'), conseilDAdministrationIn: true })).toMatchObject({ rapportRequis: true, sectionDuRapportDeGestionPossible: true })
    expect(Ccom_l225_37.rapportGouvernement({ ...on('2026-12-13'), conseilDAdministrationIn: false }).rapportRequis).toBe(false)
  })

  it('publicity of equity below half the capital (R223-36, R225-166)', () => {
    expect(Ccom_r223_36.publicite({ ...on('2020-02-11'), capitauxPropresInferieursALaMoitieIn: true }).applicable).toBe(false)
    expect(Ccom_r223_36.publicite({ ...on('2020-02-12'), capitauxPropresInferieursALaMoitieIn: true })).toMatchObject({ applicable: true, annonceLegale: true, depotAuGreffe: true, inscriptionAuRcs: true })
    expect(Ccom_r225_166.publicite({ ...on('2026-12-13'), capitauxPropresInferieursALaMoitieIn: true }).applicable).toBe(true)
  })

  it('missing filing of the accounts (R247-3, C. pen. 131-13, L123-5-1)', () => {
    const sanction = (asOf: string, recidivism = false) => Ccom_r247_3.defautDeDepot({ ...on(asOf), depotManquantIn: true, recidiveIn: recidivism })
    expect(sanction('2007-03-26').applicable).toBe(false)
    const r = sanction('2007-03-27')
    expect(r.contraventionDeCinquiemeClasse).toBe(true)
    expect(cents(r.amendeMaximale)).toBe(eur(1500))
    expect(Ccom_l123_5_1.injonction({ ...on('2007-03-27'), depotManquantIn: true }).injonctionSousAstreintePossible).toBe(true)
    expect(cents(sanction('2026-12-13', true).amendeMaximale)).toBe(eur(3000))
  })

  it('declaration of confidentiality of the accounts (A123-61-1)', () => {
    const C = Ccom_a123_61_1.CategorieDEntreprise
    const model = (asOf: string, category: Ccom_a123_61_1.CategorieDEntreprise) => Ccom_a123_61_1.modeleDeDeclaration({ ...on(asOf), categorieIn: category })
    expect(textInForce(Ccom_a123_61_1, '2014-10-17')).toBeNull()
    const micro = model('2014-10-18', C.MicroEntreprise(null))
    expect(micro).toMatchObject({ comptesAnnuelsNonPublies: true, attesteActiviteAutreQueGestionDeTitres: true, attesteHorsGroupeL233_16: false })
    expect(micro.modele.tag).toBe('Annexe1_5')
    expect(model('2015-06-30', C.PetiteEntreprise(null)).modele.tag).not.toMatch(/^Annexe/)
    const small = model('2026-12-13', C.PetiteEntreprise(null))
    expect(small).toMatchObject({ compteDeResultatNonPublie: true, attesteHorsGroupeL233_16: true })
    expect(small.modele.tag).toBe('Annexe1_5_1')
    const medium = model('2026-12-13', C.MoyenneEntreprise(null))
    expect(medium.bilanEtAnnexeSimplifies).toBe(true)
    expect(medium.modele.tag).toBe('Annexe1_5_2')
  })

  it('sole associate (L223-1, L227-1)', () => {
    const sarl = (asOf: string, n: number) => Ccom_l223_1.associeUnique({ ...on(asOf), nombreDAssociesIn: integer(n) })
    const sas = (asOf: string, n: number) => Ccom_l227_1.associeUnique({ ...on(asOf), nombreDAssociesIn: integer(n) })
    expect(sarl('2008-12-31', 1).applicable).toBe(false)
    expect(sarl('2009-01-01', 1)).toMatchObject({ applicable: true, associeUnique: true, pouvoirsExercesParLAssocieUnique: true })
    expect(sas('2026-12-13', 2).associeUnique).toBe(false)
    expect(sas('2026-12-13', 1).associeUnique).toBe(true)
    expect(textInForce(Ccom_l227_1, '2026-12-13')?.text?.source).toBe('LEGIARTI000048535177')
  })
})

describe('forms', () => {
  it('cadre C of the BPF 2026', () => {
    const m = (c: number) => money(c)
    const r = Bpf_2026_cadre_c.cadreC({
      ligne1In: m(1_200_040), ligneAIn: m(0), ligneBIn: m(100_050), ligneCIn: m(0), ligneDIn: m(0), ligneEIn: m(299_949), ligneFIn: m(0), ligneGIn: m(0), ligneHIn: m(50_000),
      ligne3In: m(0), ligne4In: m(0), ligne5In: m(0), ligne6In: m(0), ligne7In: m(0), ligne8In: m(0), ligne9In: m(30_000), ligne10In: m(BIG), ligne11In: m(0),
      chiffreDAffairesGlobalIn: m(2 * BIG),
    })
    // Whole euros on the form.
    expect([r.case1, r.caseB, r.caseE, r.case2, r.case10].map(cents)).toEqual([12_000, 1001, 2999, 4500, 30_000_000].map(eur))
    expect(cents(r.total)).toBe(eur(30_016_800))
    expect(int(r.partDuChiffreDAffaires)).toBe(50)
  })

  it('cadre D of the BPF 2026', () => {
    const r = Bpf_2026_cadre_d.cadreD({ chargesDeFormationIn: money(BIG + 49), salairesDesFormateurs6411In: money(2_000_050), achatsDeFormation604In: money(100_030), honorairesDeFormation6226In: money(200_030) })
    expect([r.totalDesCharges, r.dontSalairesDesFormateurs, r.dontAchatsEtHonoraires].map(cents)).toEqual([30_000_000, 20_001, 3001].map(eur))
  })

  it('heading of works sold (2052 / 2033-B 2026)', () => {
    const r = (supplies: boolean) => F2050_2026_2052.classementDesTravaux({ fournitMainDOeuvreEtMateriauxIn: supplies })
    expect(r(true).rubrique.tag).toBe('ProductionVendueDeBiens')
    expect(r(false).rubrique.tag).not.toBe('ProductionVendueDeBiens')
    expect(r(true).cases.map((c) => c.tag)).toEqual(['FD', 'FE'])
    expect(r(false).cases.map((c) => c.tag)).toEqual(['FG', 'FH'])
  })
})
