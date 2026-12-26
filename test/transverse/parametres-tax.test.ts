/**
 * Figures of corporate tax, remuneration, group, payroll tax and local taxes
 * that Kledg read back from the rules (its LAW-MISSING notes), read from the
 * Catala that applies them: the first day in force, the day before, and
 * today (2026-12-13).
 */

import { describe, expect, it } from 'vitest'
import * as Ccom_l233_2 from '../../src/modules/Ccom_l233_2.js'
import * as Cgi_1478 from '../../src/modules/Cgi_1478.js'
import * as Cgi_1586_quater from '../../src/modules/Cgi_1586_quater.js'
import * as Cgi_1586_ter from '../../src/modules/Cgi_1586_ter.js'
import * as Cgi_1668 from '../../src/modules/Cgi_1668.js'
import * as Cgi_1679_a from '../../src/modules/Cgi_1679_a.js'
import * as Cgi_1679_quinquies from '../../src/modules/Cgi_1679_quinquies.js'
import * as Cgi_1679_septies from '../../src/modules/Cgi_1679_septies.js'
import * as Cgi_200_a from '../../src/modules/Cgi_200_a.js'
import * as Cgi_209 from '../../src/modules/Cgi_209.js'
import * as Cgi_216 from '../../src/modules/Cgi_216.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_223_a from '../../src/modules/Cgi_223_a.js'
import * as Cgi_223_b from '../../src/modules/Cgi_223_b.js'
import * as Cgi_231 from '../../src/modules/Cgi_231.js'
import * as Cgi_231_a from '../../src/modules/Cgi_231_a.js'
import * as Cgi_235_ter_c from '../../src/modules/Cgi_235_ter_c.js'
import * as Cgi_238_bis from '../../src/modules/Cgi_238_bis.js'
import * as Cgi_39 from '../../src/modules/Cgi_39.js'
import * as Cgian3_369 from '../../src/modules/Cgian3_369.js'
import * as Cgian4_199_0 from '../../src/modules/Cgian4_199_0.js'
import * as Cibs_l421_111 from '../../src/modules/Cibs_l421_111.js'
import * as Cibs_l421_129 from '../../src/modules/Cibs_l421_129.js'
import * as Cibs_l421_141 from '../../src/modules/Cibs_l421_141.js'
import * as Loi_2026_103_7 from '../../src/modules/Loi_2026_103_7.js'
import * as Pcg_1221_64 from '../../src/modules/Pcg_1221_64.js'
import * as Pcg_1221_69 from '../../src/modules/Pcg_1221_69.js'
import * as Securite_sociale_d136_5 from '../../src/modules/Securite_sociale_d136_5.js'
import * as Securite_sociale_d621_1 from '../../src/modules/Securite_sociale_d621_1.js'
import * as Securite_sociale_l136_3 from '../../src/modules/Securite_sociale_l136_3.js'
import * as Travail_l6331_48 from '../../src/modules/Travail_l6331_48.js'
import { PCG_ACCOUNT_LIST } from '../../src/plan-comptable.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const TODAY = '2026-12-13'
const E = 100 // one euro in cents
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const jan1 = (year: number) => `${year}-01-01`

describe('corporate tax figures', () => {
  it('CGI 1668, 1: 250 M€ and 95 %, 1 Md€ and 98 %, 84 000 €', () => {
    expect(textInForce(Cgi_1668, '2019-12-31')).toBeNull()
    for (const day of ['2020-01-01', TODAY]) {
      const last = Cgi_1668.dernierAcompte({ ...on(day), chiffreAffairesDouzeMoisIn: money(0), impotEstimeIn: money(0), acomptesVersesIn: money(0) })
      const exemption = Cgi_1668.dispenseAcomptes({ ...on(day), premierExerciceIn: false, organismeSansButLucratifIn: false, chiffreAffairesDernierExerciceIn: money(0), tauxArticle219BisIn: false, acomptesCouvrentLImpotIn: false })
      expect([cents(last.seuilA), percentOf(last.fractionA), cents(last.seuilB), percentOf(last.fractionB), cents(exemption.seuilOrganismes)]).toEqual([250_000_000 * E, 95, 1_000_000_000 * E, 98, 84_000 * E])
    }
  })

  it('CGI 209, I: the waivers of art. 39, 1, 9° raise the limit from 2020-04-26 to 2023-12-30', () => {
    expect(textInForce(Cgi_209, '2012-12-31')).toBeNull()
    const waivers = (day: string) => {
      const r = Cgi_209.parametresImputationDeficits(on(day))
      return [r.majorationAbandonsProcedure, r.majorationAbandonsArticle39]
    }
    expect(waivers('2013-01-01')).toEqual([true, false])
    expect(waivers('2020-04-25')).toEqual([true, false])
    expect(waivers('2020-04-26')).toEqual([true, true])
    expect(waivers('2020-12-31')).toEqual([true, true])
    expect(waivers('2023-12-30')).toEqual([true, true])
    expect(waivers('2023-12-31')).toEqual([true, false])
    expect(waivers(TODAY)[1]).toBe(false)
  })

  it('CGI 219, I, b: 75 % held by natural persons for the reduced rate', () => {
    for (const day of ['2023-01-01', TODAY]) {
      const r = Cgi_219.detentionCapital({ ...on(day), capitalSouscritNonAppeleIn: money(0), capitalAppeleNonVerseIn: money(0), partPersonnesPhysiquesIn: decimal(0), societesIn: [], partCapitalRisqueSansDependanceIn: decimal(0) })
      expect(percentOf(r.partMinimalePersonnesPhysiques)).toBe(75)
    }
  })

  it('CGI 238 bis: 60 %, 40 % above 2 M€, 5 per mille or 20 000 €, declaration above 10 000 €', () => {
    const rules = (day: string) => Cgi_238_bis.reductionMecenat({ ...on(day), versementsIn: money(0), versementsAideAuxPersonnesIn: money(0), chiffreAffairesIn: money(0) })
    expect(textInForce(Cgi_238_bis, '2018-12-30')).toBeNull()
    const first = rules('2018-12-31')
    expect([percentOf(first.taux), percentOf(first.tauxAuDelaDuSeuil), percentOf(first.fractionChiffreAffaires) * 10, cents(first.plancherDuPlafond), first.declarationPrevue]).toEqual([60, 60, 5, 0, true])
    const y2019 = rules('2019-12-31')
    expect([cents(y2019.plancherDuPlafond), percentOf(y2019.tauxAuDelaDuSeuil)]).toEqual([10_000 * E, 60])
    expect(percentOf(rules('2020-12-30').tauxAuDelaDuSeuil)).toBe(60)
    const y2020 = rules('2020-12-31')
    expect([cents(y2020.plancherDuPlafond), percentOf(y2020.tauxAuDelaDuSeuil), cents(y2020.seuilSecondTaux)]).toEqual([20_000 * E, 40, 2_000_000 * E])
    const today = rules(TODAY)
    expect([percentOf(today.taux), percentOf(today.tauxAuDelaDuSeuil), cents(today.seuilSecondTaux), percentOf(today.fractionChiffreAffaires) * 10, cents(today.plancherDuPlafond), today.declarationPrevue, cents(today.seuilDeclaration)]).toEqual([60, 40, 2_000_000 * E, 5, 20_000 * E, true, 10_000 * E])
    expect(textInForce(Cgi_238_bis, TODAY)?.text?.source).toContain('LEGIARTI')
    expect(rules('2027-01-01').declarationPrevue).toBe(false)
  })

  it('CGI 39, 4: 30 000, 20 300, 18 300 and 9 900 € by CO2 band', () => {
    const caps = (day: string, acquiredOn: string, wltp: boolean) => {
      const r = Cgi_39.plafondAmortissementVehicule({ ...on(day), dateAcquisitionIn: date(acquiredOn), emissionsIn: integer(0), methodeWltpIn: wltp, prixAcquisitionIn: money(0), amortissementExerciceIn: money(0) })
      const bands = !r.ancienPlafond
      return {
        lowEmissionCapCents: bands ? cents(r.plafondFaiblesEmissions) : null,
        lowEmissionBelowGrams: bands ? int(r.seuilFaiblesEmissions) : null,
        intermediateCapCents: bands ? cents(r.plafondIntermediaire) : null,
        intermediateBelowGrams: bands ? int(r.seuilPlafondIntermediaire) : null,
        generalCapCents: cents(r.plafondGeneral),
        reducedCapCents: r.plafondReduitPrevu ? cents(r.plafondReduit) : null,
        reducedAboveGrams: r.plafondReduitPrevu ? int(r.seuilPlafondReduit) : null,
      }
    }
    expect(textInForce(Cgi_39, '2013-12-31')).toBeNull()
    expect(caps('2014-01-01', '2013-01-01', false)).toMatchObject({ lowEmissionCapCents: null, intermediateCapCents: null, generalCapCents: 18_300 * E, reducedCapCents: 9_900 * E, reducedAboveGrams: 200 })
    expect(caps('2019-12-31', '2016-06-01', false)).toMatchObject({ lowEmissionBelowGrams: 20, intermediateBelowGrams: 60, reducedCapCents: null, reducedAboveGrams: null })
    expect(caps('2019-12-31', '2019-03-01', false).reducedAboveGrams).toBe(140)
    expect(caps(TODAY, '2020-06-01', true).reducedAboveGrams).toBe(165)
    expect(caps(TODAY, '2026-03-01', true)).toMatchObject({ lowEmissionCapCents: 30_000 * E, lowEmissionBelowGrams: 20, intermediateCapCents: 20_300 * E, intermediateBelowGrams: 50, generalCapCents: 18_300 * E, reducedCapCents: 9_900 * E, reducedAboveGrams: 160 })
    expect(caps(TODAY, '2026-03-01', false).reducedAboveGrams).toBe(130)
  })

  it('CGI 235 ter C and loi 2026-103, art. 7, II: 5 M€, 50 %, more than 50 %, 20 %', () => {
    expect(textInForce(Cgi_235_ter_c, '2026-02-20')).toBeNull()
    for (const day of ['2026-02-21', TODAY]) {
      const r = Cgi_235_ter_c.taxeActifsNonProfessionnels({ ...on(day), valeurVenaleDesActifsIn: money(0), partDetenueParUnePersonnePhysiqueIn: decimal(0), pouvoirDeDecisionEnFaitIn: false, revenusPassifsIn: money(0), produitsExploitationEtFinanciersIn: money(0), assietteIn: money(0) })
      expect(isoDate(Loi_2026_103_7.exercicesConcernes(on(day)).premiereCloture)).toBe('2026-12-31')
      expect([cents(r.seuilActifs), percentOf(r.seuilDetention), percentOf(r.seuilRevenusPassifs), percentOf(r.taux)]).toEqual([5_000_000 * E, 50, 50, 20])
    }
  })
})

describe('remuneration figures', () => {
  it('CGI 200 A, 1, B, 1°: 12,8 %, the option for the scale irrevocable until 2026-02-20', () => {
    const r = (day: string) => Cgi_200_a.impositionForfaitaire({ ...on(day), revenusBrutsIn: money(0) })
    expect(textInForce(Cgi_200_a, '2018-12-30')).toBeNull()
    expect([percentOf(r('2018-12-31').taux), r('2018-12-31').optionBaremeIrrevocable]).toEqual([12.8, true])
    expect(r('2026-02-20').optionBaremeIrrevocable).toBe(true)
    expect([percentOf(r(TODAY).taux), r(TODAY).optionBaremeIrrevocable]).toEqual([12.8, false])
  })
})

describe('local taxes figures', () => {
  it('CGI 1679 quinquies: 31 May, 15 June from 2019, balance from 1 December', () => {
    const r = (year: number) => Cgi_1679_quinquies.acompteCfe({ ...on(jan1(year)), cotisationAnneePrecedenteIn: money(0) })
    const dueOn = (year: number) => (r(year).dateLimiteConnue ? isoDate(r(year).dateLimiteAcompte) : null)
    expect(textInForce(Cgi_1679_quinquies, jan1(2010))).toBeNull()
    expect([isoDate(r(2011).dateExigibiliteAcompte), dueOn(2011), isoDate(r(2011).dateExigibiliteSolde)]).toEqual(['2011-05-31', null, '2011-12-01'])
    expect(dueOn(2018)).toBeNull()
    expect(dueOn(2019)).toBe('2019-06-15')
    const y2026 = r(2026)
    expect([percentOf(y2026.fractionAcompte), cents(y2026.seuil), isoDate(y2026.dateExigibiliteAcompte), dueOn(2026), isoDate(y2026.dateExigibiliteSolde)]).toEqual([50, 3_000 * E, '2026-05-31', '2026-06-15', '2026-12-01'])
  })

  it('CGI 1478, II: half the base the year after the creation', () => {
    expect(textInForce(Cgi_1478, jan1(2011))).toBeNull()
    for (const year of [2012, 2025, 2026]) expect(percentOf(Cgi_1478.situationAnnee({ ...on(jan1(year)), anneeCreationIn: integer(year - 1) }).reductionPremiereAnnee)).toBe(50)
  })

  it('CGI 1586 ter: above 152 500 €, last year 2029', () => {
    expect(textInForce(Cgi_1586_ter, jan1(2013))).toBeNull()
    for (const year of [2014, 2026, 2029]) {
      const r = Cgi_1586_ter.assujettissement({ ...on(jan1(year)), chiffreAffairesIn: money(0) })
      expect([cents(r.seuil), int(r.derniereAnnee)]).toEqual([152_500 * E, 2029])
    }
    expect(textInForce(Cgi_1586_ter, jan1(2030))).toBeNull()
  })

  it('CGI 1679 septies: above 3 000 € then 1 500 €, 50 % on 15 June and 15 September', () => {
    const r = (year: number) => Cgi_1679_septies.acomptesCvae({ ...on(jan1(year)), cotisationAnneePrecedenteIn: money(0), cotisationDeReferenceIn: money(0) })
    expect(textInForce(Cgi_1679_septies, jan1(2013))).toBeNull()
    expect(cents(r(2020).seuil)).toBe(3_000 * E)
    expect(cents(r(2021).seuil)).toBe(1_500 * E)
    const y2026 = r(2026)
    expect([cents(y2026.seuil), percentOf(y2026.fractionAcompte), isoDate(y2026.datePremierAcompte), isoDate(y2026.dateSecondAcompte), isoDate(y2026.dateLiquidation)]).toEqual([1_500 * E, 50, '2026-06-15', '2026-09-15', '2027-05-04'])
    expect(textInForce(Cgi_1679_septies, jan1(2030))).toBeNull()
  })

  it('CGI 1586 quater, I, e: the maximum rate from 50 M€', () => {
    const r = Cgi_1586_quater.tauxCvae({ ...on(jan1(2026)), chiffreAffairesIn: money(0) })
    expect(cents(r.seuilD)).toBe(50_000_000 * E)
    // The rate of band e is the rate the rule gives above the threshold.
    expect(decimalOf(Cgi_1586_quater.tauxCvae({ ...on(jan1(2026)), chiffreAffairesIn: money(60_000_000 * E) }).taux)).toBe(decimalOf(r.tauxE))
  })
})

describe('group figures', () => {
  it('C. com. L233-2: from 10 % to 50 % of the capital', () => {
    expect(textInForce(Ccom_l233_2, '2015-12-31')).toBeNull()
    for (const day of ['2016-01-01', TODAY]) {
      const r = Ccom_l233_2.participation({ ...on(day), fractionDuCapitalIn: decimal(0) })
      expect([percentOf(r.seuilBas), percentOf(r.seuilHaut)]).toEqual([10, 50])
    }
  })

  it('CGI 216, I: 5 %, 1 % within a group from 2016, more than one exercice from 2023-12-31', () => {
    const r = (day: string) => {
      const q = Cgi_216.quotePartFraisEtCharges({ ...on(day), produitsDesParticipationsIn: money(0), societesDuMemeGroupeIn: false, membresDepuisPlusDUnExerciceIn: false, filialeEuropeenneEligibleIn: false })
      return [percentOf(q.tauxNormal), q.tauxReduitPrevu, percentOf(q.tauxReduit), q.dureeDansLeGroupeRequise]
    }
    expect(textInForce(Cgi_216, '2010-12-31')).toBeNull()
    expect(r('2015-12-31')).toEqual([5, false, 5, false])
    expect(r('2016-01-01').slice(1)).toEqual([true, 1, false])
    expect(r('2023-12-30')[3]).toBe(false)
    expect(r('2023-12-31')[3]).toBe(true)
    expect(r(TODAY)).toEqual([5, true, 1, true])
  })

  it('CGI 223 A: 95 %, five exercices, twelve months, one exception per option', () => {
    expect(textInForce(Cgi_223_a, '2013-12-31')).toBeNull()
    for (const day of ['2014-01-01', TODAY]) {
      const d = date(day)
      const h = Cgi_223_a.detentionGroupe({ ...on(day), titresDuCapitalIn: integer(1), titresDetenusIn: integer(0), titresDesSalariesIn: integer(0) })
      const e = Cgi_223_a.exercicesDuGroupe({ ...on(day), soumiseALImpotSurLesSocietesIn: true, ouvertureIn: d, clotureIn: d, ouvertureSocieteMereIn: d, clotureSocieteMereIn: d, exceptionDejaUtiliseeIn: false })
      expect([percentOf(h.seuil), int(h.dureeOptionEnExercices), int(e.dureeEnMois), int(e.exceptionsParOption)]).toEqual([95, 5, 12, 1])
    }
  })

  it('CGI 223 B: 100 % until 2018, 99 % since 2019', () => {
    const rate = (day: string) => percentOf(Cgi_223_b.produitsDeParticipationDuGroupe({ ...on(day), produitsIn: money(0), regimeDesSocietesMeresIn: false, versanteMembreDepuisPlusDUnExerciceIn: true }).tauxHorsRegimeDesSocietesMeres)
    expect(textInForce(Cgi_223_b, '2013-12-31')).toBeNull()
    expect(rate('2014-01-01')).toBe(100)
    expect(rate('2018-12-31')).toBe(100)
    expect(rate('2019-01-01')).toBe(99)
    expect(rate(TODAY)).toBe(99)
  })
})

describe('payroll tax figures', () => {
  it('CGI 231 A: in force from 16 February 2025', () => {
    const r = (day: string) => Cgi_231_a.exonerationMembre({ ...on(day), redevableHorsAssujettiUniqueIn: false, chiffreAffairesOuvrantDroitADeductionIn: money(100), chiffreAffairesImposableIn: money(100) })
    expect(r('2025-02-15').texte.tag).toBe('AucunTexte')
    for (const day of ['2025-02-16', TODAY, '2027-01-01']) expect([percentOf(r(day).partMinimale), isoDate(r(day).premierJour)]).toEqual([90, '2025-02-16'])
  })

  it('CGI 1679 A: the abatement of the year', () => {
    const r = (year: number) => Cgi_1679_a.abattement({ millesimeIn: integer(year), taxeIn: money(0) })
    expect(r(2017).montantConnu).toBe(false)
    expect(cents(r(2018).abattement)).toBe(20_507 * E)
    expect(cents(r(2026).abattement)).toBe(24_256 * E)
    expect(r(2027).montantConnu).toBe(false)
  })

  it('CGI ann. III 369, 1: fifteen days', () => {
    expect(textInForce(Cgian3_369, '2012-12-31')).toBeNull()
    for (const day of ['2013-01-01', TODAY]) expect(int(Cgian3_369.dateLimiteVersement({ ...on(day), finPeriodeIn: date(day) }).joursDePaiement)).toBe(15)
  })
})

describe('PCG accounts', () => {
  it('PCG 1221-69: 695 France and abroad, 696, 6981 and 6989, 699', () => {
    const r = Pcg_1221_69.impotsSurLesBenefices({})
    expect([r.compteImpot, r.compteSupplementDistributions, r.compteIntegrationFiscale, r.compteIntegrationFiscaleCharges, r.compteIntegrationFiscaleProduits, r.compteReportEnArriere].map(String)).toEqual(['695', '696', '698', '6981', '6989', '699'])
    expect(new Map(PCG_ACCOUNT_LIST).get(String(r.compteSupplementDistributions))).toBe("Suppléments d'impôt sur les sociétés liés aux distributions")
    expect(r.subdivisionsExercicesAnterieurs).toBe(true)
  })

  it('PCG 1221-64: 641 for a company, 644 by choice for a sole trader', () => {
    const pay = (entrepriseIndividuelleIn: boolean, travailDeLExploitantIn: boolean, choixDuCompte644In: boolean) => Pcg_1221_64.remuneration({ entrepriseIndividuelleIn, travailDeLExploitantIn, choixDuCompte644In })
    expect(pay(false, true, true).compte).toBe(641n)
    expect(pay(true, true, true)).toEqual({ compte: 644n, informationsAIndiquer: true })
    expect(pay(true, true, false).compte).toBe(641n)
    expect(Pcg_1221_64.remboursements({}).compteRemboursements).toBe(649n)
  })
})

describe('payment deadlines', () => {
  it('CGI ann. IV 199-0: moved past weekends and public holidays from 2004', () => {
    const r = (day: string) => {
      const p = Cgian4_199_0.prorogation({ dateLimiteIn: date(day) })
      return { dueOn: isoDate(p.dateLimiteProrogee), moved: p.prorogee }
    }
    expect(r('2025-12-15')).toEqual({ dueOn: '2025-12-15', moved: false })
    expect(r('2024-12-15')).toEqual({ dueOn: '2024-12-16', moved: true })
    expect(r('2027-05-15').dueOn).toBe('2027-05-18')
    expect(r('2003-12-14')).toEqual({ dueOn: '2003-12-14', moved: false })
  })
})

describe('self-employed figures', () => {
  const rules = (day: string) => {
    const health = Securite_sociale_d621_1.cotisationMaladie({ ...on(day), assietteIn: money(0), plafondIn: money(0), tauxSousLeSeuilIn: decimal(0) })
    const c = Securite_sociale_l136_3.assietteContribution({ ...on(day), montantIn: money(0), plancherIn: money(0), plafondAbattementIn: money(0) })
    const b = Securite_sociale_d136_5.bornesAbattement({ ...on(day), plafondIn: money(0) })
    const t = Travail_l6331_48.contributionFormation({ ...on(day), categorieIn: Travail_l6331_48.Categorie.Artisan(null), conjointCollaborateurIn: false, plafondIn: money(0) })
    return {
      health: textInForce(Securite_sociale_d621_1, day) === null ? null : { baseRatePercent: percentOf(health.tauxBase), rateAboveThresholdPercent: percentOf(health.tauxAuDela), thresholdCeilings: decimalOf(health.nombreDePlafonds), minimumBaseCeilingPercent: percentOf(health.fractionAssietteMinimale) },
      csgAbatement: c.abattementApplicable && b.applicable ? { ratePercent: percentOf(c.tauxAbattement), floorCeilingPercent: percentOf(b.fractionPlancher), capCeilingPercent: percentOf(b.fractionPlafond) } : null,
      training: textInForce(Travail_l6331_48, day) === null ? null : { otherPercent: percentOf(t.tauxAutres), collaboratingSpousePercent: percentOf(t.tauxConjointCollaborateur), craftPercent: percentOf(t.tauxArtisan) },
    }
  }
  it('CSS D621-1, L136-3, D136-5 and C. trav. L6331-48: 2025 reform of the health rate and the single base', () => {
    expect(rules('2025-01-01')).toMatchObject({
      health: { baseRatePercent: 8.5, rateAboveThresholdPercent: 6.5, thresholdCeilings: 3, minimumBaseCeilingPercent: 0 },
      csgAbatement: { ratePercent: 26, floorCeilingPercent: 1.76, capCeilingPercent: 130 },
      training: { otherPercent: 0.25, collaboratingSpousePercent: 0.34, craftPercent: 0.29 },
    })
    expect(rules('2024-12-31')).toMatchObject({
      health: { baseRatePercent: 7.2, thresholdCeilings: 5, minimumBaseCeilingPercent: 40 },
      csgAbatement: null,
    })
    expect(rules('2018-01-01').training).toBeNull()
    expect(rules('2017-12-31')).toEqual({ health: null, csgAbatement: null, training: null })
  })
})

describe('vehicle figures', () => {
  it('CIBS L421-129 and L421-141: one calendar month or thirty consecutive days', () => {
    const rental = (from: string, to: string) => {
      const input = { premierJourIn: date(from), dernierJourIn: date(to) }
      const co2 = Cibs_l421_129.locationCourte(input)
      expect(Cibs_l421_141.locationCourte(input)).toEqual(co2)
      return { applicable: co2.applicable, shortRental: co2.locationCourte, withinCalendarMonth: co2.dansUnMoisCivil, days: decimalOf(co2.dureeEnJours), maxConsecutiveDays: int(co2.joursConsecutifs) }
    }
    expect(rental('2026-01-01', '2026-01-31')).toMatchObject({ applicable: true, shortRental: true, withinCalendarMonth: true, days: 31, maxConsecutiveDays: 30 })
    expect(rental('2026-03-15', '2026-04-13')).toMatchObject({ shortRental: true, withinCalendarMonth: false, days: 30 })
    expect(rental('2026-03-15', '2026-04-14').shortRental).toBe(false)
    expect(rental('2021-12-01', '2021-12-02').applicable).toBe(false)
  })

  it('CIBS L421-111: 15 000 € from 2022', () => {
    expect(cents(Cibs_l421_111.parametresMinoration(on(TODAY)).montant)).toBe(15_000 * E)
    expect(textInForce(Cibs_l421_111, '2021-12-31')).toBeNull()
  })
})

describe('payroll tax rapport (BOI-TPS-TS-20-30, doctrine)', () => {
  it('truncated, then the scale between 10 % and 20 %', () => {
    const admitted = (day: string, totalCents: number, nonDeductibleCents: number) => {
      const exact = Cgi_231.assujettissement({ ...on(day), recettesTotalesIn: money(totalCents), recettesSansDroitADeductionIn: money(nonDeductibleCents), dansLimitesFranchiseIn: false })
      const r = Cgi_231.rapportAdmis({ ...on(day), rapportIn: exact.rapport })
      return { applicable: r.applicable, truncatedPercent: percentOf(r.rapportTronque), scaleApplies: r.echelonnement, payShareKeptPercent: percentOf(r.partDesRemunerations) }
    }
    expect(admitted(TODAY, 1_000 * E, 827 * E)).toMatchObject({ applicable: true, truncatedPercent: 82, scaleApplies: false, payShareKeptPercent: 82 })
    expect(admitted(TODAY, 1_000 * E, 137 * E)).toMatchObject({ applicable: true, truncatedPercent: 13, scaleApplies: true, payShareKeptPercent: 6 })
    expect(admitted(TODAY, 30_000_000_000 * E, 3_150_000_000 * E).payShareKeptPercent).toBe(0)
    expect(admitted('2025-02-04', 1_000 * E, 137 * E).applicable).toBe(false)
  })
})
