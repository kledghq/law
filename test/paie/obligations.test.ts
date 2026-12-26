import { describe, expect, it } from 'vitest'
import * as Construction_et_de_l_habitation_l313_1 from '../../src/modules/Construction_et_de_l_habitation_l313_1.js'
import * as Construction_et_de_l_habitation_l313_4 from '../../src/modules/Construction_et_de_l_habitation_l313_4.js'
import * as Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2 from '../../src/modules/Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2.js'
import * as Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_l436_10 from '../../src/modules/Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_l436_10.js'
import * as Loi_2023_1107_5 from '../../src/modules/Loi_2023_1107_5.js'
import * as Securite_sociale_d911_2 from '../../src/modules/Securite_sociale_d911_2.js'
import * as Securite_sociale_l137_12 from '../../src/modules/Securite_sociale_l137_12.js'
import * as Securite_sociale_l137_13 from '../../src/modules/Securite_sociale_l137_13.js'
import * as Securite_sociale_l137_14 from '../../src/modules/Securite_sociale_l137_14.js'
import * as Securite_sociale_l137_15 from '../../src/modules/Securite_sociale_l137_15.js'
import * as Securite_sociale_l137_16 from '../../src/modules/Securite_sociale_l137_16.js'
import * as Securite_sociale_l911_8 from '../../src/modules/Securite_sociale_l911_8.js'
import * as Securite_sociale_r242_1_6 from '../../src/modules/Securite_sociale_r242_1_6.js'
import * as Travail_d1226_1 from '../../src/modules/Travail_d1226_1.js'
import * as Travail_d1226_3 from '../../src/modules/Travail_d1226_3.js'
import * as Travail_d1226_5 from '../../src/modules/Travail_d1226_5.js'
import * as Travail_d3141_12 from '../../src/modules/Travail_d3141_12.js'
import * as Travail_d4163_2 from '../../src/modules/Travail_d4163_2.js'
import * as Travail_d5212_2 from '../../src/modules/Travail_d5212_2.js'
import * as Travail_d5212_20 from '../../src/modules/Travail_d5212_20.js'
import * as Travail_d6224_1 from '../../src/modules/Travail_d6224_1.js'
import * as Travail_l1226_1 from '../../src/modules/Travail_l1226_1.js'
import * as Travail_l3322_2 from '../../src/modules/Travail_l3322_2.js'
import * as Travail_l3324_1 from '../../src/modules/Travail_l3324_1.js'
import * as Travail_l5212_1 from '../../src/modules/Travail_l5212_1.js'
import * as Travail_l5212_2 from '../../src/modules/Travail_l5212_2.js'
import * as Travail_r3261_1 from '../../src/modules/Travail_r3261_1.js'
import * as Travail_r3261_4 from '../../src/modules/Travail_r3261_4.js'
import * as Travail_r3261_9 from '../../src/modules/Travail_r3261_9.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => Math.round(n * 100)

describe('terminationContribution (CSS art. L137-12)', () => {
  const contribution = (day: string, cas: 'MiseALaRetraite' | 'RuptureConventionnelle', indemnity: number, exempt: number) =>
    Securite_sociale_l137_12.contribution({ ...on(day), casIn: Securite_sociale_l137_12.CasRupture[cas](null), indemniteIn: money(indemnity), partExclueIn: money(exempt) })

  it('taxes a mise à la retraite on the whole indemnity at 50 % before September 2023', () => {
    const r = contribution('2018-01-15', 'MiseALaRetraite', eur(30_000), eur(20_000))
    expect(r.concerne).toBe(true)
    expect(cents(r.assiette)).toBe(eur(30_000))
    expect(cents(r.contribution)).toBe(eur(15_000))
    expect(textInForce(Securite_sociale_l137_12, '2018-01-15')?.text?.source).toBe('LEGIARTI000025009577')
  })

  it('reaches the rupture conventionnelle from 1 September 2023', () => {
    expect(contribution('2023-08-31', 'RuptureConventionnelle', eur(30_000), eur(20_000)).concerne).toBe(false)
    const r = contribution('2023-09-01', 'RuptureConventionnelle', eur(30_000), eur(20_000))
    expect(r.concerne).toBe(true)
    expect(cents(r.assiette)).toBe(eur(20_000))
    expect(percentOf(r.taux)).toBe(30)
    expect(cents(r.contribution)).toBe(eur(6_000))
  })

  it('has no rule before 23 December 2011', () => {
    expect(textInForce(Securite_sociale_l137_12, '2011-12-22')).toBeNull()
  })
})

describe('equityGrantContribution (CSS art. L137-13)', () => {
  const E = Securite_sociale_l137_13
  const grant = (day: string, i: { freeShares?: boolean; optionsFairValue?: number; acquisitionDate?: string; acquiredSharesValue?: number }) =>
    E.contribution({
      ...on(day),
      natureIn: (i.freeShares ? E.NatureAttribution.ActionsGratuites : E.NatureAttribution.Options)(null),
      choixAssietteOptionsIn: E.AssietteOptions.JusteValeur(null),
      justeValeurOptionsIn: money(i.optionsFairValue ?? 0),
      valeurActionsSousOptionsIn: money(0),
      dateAcquisitionIn: date(i.acquisitionDate ?? day),
      valeurActionsAcquisesIn: money(i.acquiredSharesValue ?? 0),
      aucunDividendeDepuisCreationIn: false,
      petiteOuMoyenneEntrepriseIn: false,
      entrepriseTailleIntermediaireIn: false,
      reglementDeMinimisRespecteIn: false,
      plafondSecuriteSocialeIn: money(0),
      dejaAcquisesQuatreAnsIn: money(0),
    })

  it('charges 30 % on the fair value of options', () => {
    expect(cents(grant('2026-03-01', { optionsFairValue: eur(10_000) }).contribution)).toBe(eur(3_000))
  })

  it('raises the free-share rate from 20 % to 30 % for decisions from 1 March 2025', () => {
    expect(percentOf(grant('2025-02-28', { freeShares: true, acquisitionDate: '2026-02-28', acquiredSharesValue: eur(10_000) }).taux)).toBe(20)
    expect(percentOf(grant('2025-03-01', { freeShares: true, acquisitionDate: '2026-03-01', acquiredSharesValue: eur(10_000) }).taux)).toBe(30)
  })

  it('has no rule before 2018', () => {
    expect(textInForce(Securite_sociale_l137_13, '2017-12-31')).toBeNull()
  })
})

describe('equityGainContribution (CSS art. L137-14)', () => {
  it('takes 10 % of a gain taxed as salary', () => {
    expect(cents(Securite_sociale_l137_14.contribution({ ...on('2026-01-01'), avantageIn: money(eur(5_000)), imposeCommeSalaireIn: true }).contribution)).toBe(eur(500))
  })
})

describe('health cover (CSS art. L911-8, D911-2, R242-1-6)', () => {
  it('keeps the cover as many months as the contract lasted, rounded up', () => {
    const r = Securite_sociale_l911_8.portabilite({ ...on('2026-03-31'), debutContratsIn: date('2026-01-01'), fauteLourdeIn: false, droitAssuranceChomageIn: true, droitsOuvertsChezDernierEmployeurIn: true })
    expect(r.beneficie).toBe(true)
    expect(int(r.moisMaintien)).toBe(3)
    expect(isoDate(r.finMaintienAuPlusTard)).toBe('2026-06-30')
  })

  it('admits the ACS waiver until 31 October 2019 only', () => {
    const acs = (day: string) => Securite_sociale_d911_2.dispense({ ...on(day), motifIn: Securite_sociale_d911_2.MotifDispense.AideAcquisitionComplementaire(null), couvertureEnCoursIn: true }).dispensePossible
    expect(acs('2019-10-31')).toBe(true)
    expect(acs('2019-11-01')).toBe(false)
  })

  it('admits a fixed-term waiver of a short contract under R242-1-6', () => {
    const r = Securite_sociale_r242_1_6.dispenseAdhesion({
      ...on('2026-01-01'),
      casIn: Securite_sociale_r242_1_6.CasDispense.ContratCourtMoinsDeDouzeMois(null),
      actePrevoitLeCasIn: true,
      decisionUnilateraleIn: false,
      dureeContratMoisIn: integer(6),
      justificatifProduitIn: false,
      cotisationSalarialeIn: money(0),
      remunerationBruteIn: money(0),
      couvertureEnCoursIn: false,
    })
    expect(r.dispenseAdmise).toBe(true)
  })
})

describe('transportPassRefund (C. trav. art. R3261-1, R3261-4, R3261-9)', () => {
  it('pays half of the pass', () => {
    expect(cents(Travail_r3261_1.priseEnCharge({ ...on('2026-01-01'), coutTitresIn: money(eur(88.8)) }).priseEnCharge)).toBe(eur(44.4))
  })

  it('reduces the share of a part-timer below half time', () => {
    const r = Travail_r3261_9.priseEnChargeTempsPartiel({ ...on('2026-01-01'), coutTitresIn: money(eur(88.8)), heuresSalarieIn: decimal(10), dureeTempsCompletIn: decimal(35) })
    expect(cents(r.priseEnCharge)).toBe(eur(25.37))
    expect(textInForce(Travail_r3261_9, '2026-01-01')).not.toBeNull()
  })

  it('refunds by the end of the next month', () => {
    expect(isoDate(Travail_r3261_4.remboursement({ ...on('2026-01-15'), priseEnChargeTitreAnnuelIn: money(0), moisUtilisationIn: integer(0) }).dateLimite)).toBe('2026-02-28')
  })
})

describe('sick pay (C. trav. art. L1226-1, D1226-1 to D1226-5)', () => {
  it('needs one year of service', () => {
    const entitled = (day: string) =>
      Travail_l1226_1.droit({ ...on(day), dateEntreeEntrepriseIn: date('2025-03-02'), justifieeSous48HeuresIn: true, personneL169_1In: false, priseEnChargeSecuriteSocialeIn: true, soigneFranceUeEeeIn: true, categorieExclueIn: false, fraudeAvereeIn: false }).droit
    expect(entitled('2026-03-02')).toBe(true)
    expect(entitled('2026-03-01')).toBe(false)
  })

  it('starts after seven days, at 90 %, and tops up the daily allowances', () => {
    const r = Travail_d1226_1.indemnite({ ...on('2026-02-02'), origineIn: Travail_d1226_3.OrigineArret.AutreCause(null), joursAbsenceIn: integer(10), anneesAncienneteIn: integer(2), joursDejaA90In: integer(0), joursDejaAuxDeuxTiersIn: integer(0), remunerationJournaliereIn: money(eur(100)) })
    expect(int(r.joursCarence)).toBe(7)
    expect(int(r.joursA90)).toBe(3)
    expect(int(r.joursAuxDeuxTiers)).toBe(0)
    expect(cents(r.garantie)).toBe(eur(270))
    const t = Travail_d1226_5.complement({ ...on('2026-02-02'), garantieIn: r.garantie, indemnitesJournalieresIn: money(eur(150)), prevoyancePartEmployeurIn: money(0) })
    expect(cents(t.indemniteComplementaire)).toBe(eur(120))
  })
})

describe('employment of disabled workers (C. trav. art. L5212-1, L5212-2, D5212-2, D5212-20 to D5212-24)', () => {
  const obligation = (day: string, headcount: number, thresholdCrossed: boolean) => Travail_l5212_1.assujettissement({ ...on(day), effectifIn: decimal(headcount), seuilVingtFranchiIn: thresholdCrossed })
  const contribution = (i: { day: string; headcount: number; under50: number; over50?: number; smic: number; expenses?: number }) =>
    Travail_d5212_20.contributionDue({
      ...on(i.day),
      effectifAssujettissementIn: decimal(i.headcount),
      beneficiairesMoinsDe50AnsIn: decimal(i.under50),
      beneficiaires50AnsEtPlusIn: decimal(i.over50 ?? 0),
      smicHoraireIn: money(i.smic),
      aucunBeneficiaireEmployeTroisAnsIn: false,
      aucunAccordL5212_8TroisAnsIn: false,
      contratsQuatreAnsIn: money(0),
      prixNetDesCoutsIn: money(0),
      depensesIn: money(i.expenses ?? 0),
      effectifEmploisAptitudeIn: decimal(0),
    })

  it('binds 20 employees and requires 6 % of them, rounded down', () => {
    const r = obligation('2026-12-31', 116.5, true)
    expect(r.assujetti).toBe(true)
    expect(r.declarationObligatoire).toBe(true)
    expect(percentOf(Travail_l5212_2.taux(on('2026-12-31')).taux)).toBe(6)
    expect(int(Travail_d5212_2.nombreObligatoire({ ...on('2026-12-31'), effectifAssujettissementIn: decimal(116.5) }).nombreDu)).toBe(6)
  })

  it('has every employer declare from 2020 and no required count before', () => {
    const in2020 = obligation('2020-01-01', 19, false)
    expect(in2020.assujetti).toBe(false)
    expect(in2020.declarationObligatoire).toBe(true)
    expect(obligation('2019-12-31', 25, false).assujetti).toBe(true)
    expect(textInForce(Travail_d5212_2, '2019-12-31')).toBeNull()
  })

  it('computes the contribution and its deductions', () => {
    const r = contribution({ day: '2026-12-31', headcount: 30, under50: 0, smic: 1202, expenses: eur(1_000) })
    expect(int(r.nombreObligatoire)).toBe(1)
    expect(decimalOf(r.manquants)).toBe(1)
    expect(decimalOf(r.multipleSmic)).toBe(400)
    expect(cents(r.contributionAvantDeductions)).toBe(eur(4_808))
    expect(cents(r.deductionDepenses)).toBe(eur(480.8))
    expect(cents(r.contributionDue)).toBe(eur(4_327.2))
  })

  it('counts beneficiaries of 50 or more one and a half times', () => {
    const r = contribution({ day: '2026-12-31', headcount: 100, under50: 4, over50: 2, smic: 1202 })
    expect(decimalOf(r.beneficiairesEmployes)).toBe(7)
    expect(cents(r.contributionDue)).toBe(0)
  })

  it('has no contribution rule before 2020', () => {
    expect(textInForce(Travail_d5212_20, '2019-12-31')).toBeNull()
  })
})

describe('participation and value sharing (C. trav. art. L3322-2, L3324-1; loi n° 2023-1107, art. 5)', () => {
  it('requires participation after five years at 50 from 2019', () => {
    expect(Travail_l3322_2.obligation({ ...on('2019-01-01'), moisAuMoins50TroisExercicesIn: integer(0), anneesConsecutivesAuMoins50In: integer(5) }).obligation).toBe(true)
    expect(Travail_l3322_2.obligation({ ...on('2018-12-31'), moisAuMoins50TroisExercicesIn: integer(11), anneesConsecutivesAuMoins50In: integer(0) }).obligation).toBe(false)
  })

  it('computes the special reserve', () => {
    const r = Travail_l3324_1.reserveSpeciale({ ...on('2026-12-31'), beneficeNetIn: money(eur(500_000)), capitauxPropresIn: money(eur(1_000_000)), salairesIn: money(eur(2_000_000)), valeurAjouteeIn: money(eur(4_000_000)) })
    expect(cents(r.reserve)).toBe(eur(112_500))
  })

  it('requires value sharing from the exercises opened in 2025', () => {
    const required = (day: string) =>
      Loi_2023_1107_5.obligation({
        ...on(day),
        effectifIn: decimal(11),
        tenueALaParticipationIn: false,
        beneficesTroisExercicesIn: [eur(10_000), eur(20_000), eur(30_000)].map((c) => money(c)),
        chiffresAffairesTroisExercicesIn: [eur(1_000_000), eur(1_000_000), eur(1_000_000)].map((c) => money(c)),
        dispositifEnPlaceIn: false,
        exclueIn: false,
      }).obligation
    expect(required('2025-01-01')).toBe(true)
    expect(required('2024-12-31')).toBe(false)
    expect(textInForce(Loi_2023_1107_5, '2023-11-30')).toBeNull()
  })
})

describe('construction effort (CCH art. L313-1, L313-4, L313-5)', () => {
  const effort = (day: string, i: { headcount?: number; thresholdCrossed?: boolean; payCents: number }) =>
    Construction_et_de_l_habitation_l313_1.obligation({
      ...on(day),
      effectifIn: decimal(i.headcount ?? 0),
      seuilCinquanteFranchiIn: i.thresholdCrossed ?? false,
      assujettiTaxeSurLesSalairesIn: true,
      employeurPublicAdministratifIn: false,
      regimeAgricoleIn: false,
      remunerationsIn: money(i.payCents),
      excedentReporteIn: money(0),
    })

  it('moves the threshold from 20 to 50 employees in 2020', () => {
    const r = effort('2019-12-31', { headcount: 20, payCents: eur(1_000_000) })
    expect(r.assujetti).toBe(true)
    expect(cents(r.montantMinimum)).toBe(eur(4_500))
    expect(effort('2020-01-01', { headcount: 49, thresholdCrossed: false, payCents: eur(1_000_000) }).assujetti).toBe(false)
  })

  it('charges 2 % on the uninvested part and gives the deadlines', () => {
    const r = Construction_et_de_l_habitation_l313_4.cotisation({ ...on('2025-06-30'), remunerationsIn: money(eur(1_000_000)), obligationIn: money(eur(4_500)), investiIn: money(0) })
    expect(cents(r.cotisation)).toBe(eur(20_000))
    expect(isoDate(r.dateLimiteInvestissement)).toBe('2026-12-31')
    expect(isoDate(r.dateLimiteBordereau)).toBe('2027-04-30')
  })

  it('handles amounts above 2^31 cents', () => {
    expect(cents(effort('2026-06-30', { thresholdCrossed: true, payCents: eur(2_000_000_000) }).montantMinimum)).toBe(eur(9_000_000))
  })
})

describe('foreign worker tax (CESEDA art. L436-10, D436-2)', () => {
  const tax = (contractMonths: number, monthlyGross: number) =>
    Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_l436_10.taxe({
      ...on('2026-03-10'),
      dureeMoisIn: decimal(contractMonths),
      saisonnierIn: false,
      moisActiviteSaisonniereIn: integer(0),
      jeuneProfessionnelIn: false,
      assistantDeLangueIn: false,
      employeurExonereIn: false,
      salaireBrutMensuelIn: money(monthlyGross),
      smicBrutMensuelIn: money(eur(1_823.03)),
      premierJourActiviteIn: date('2026-04-15'),
    })
  const filing = (day: string) =>
    Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2.declaration({ ...on(day), regimeIn: Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2.RegimeTva.AutreCas(null) })

  it('takes 55 % of the monthly pay for a contract of twelve months', () => {
    const r = tax(12, eur(3_000))
    expect(cents(r.taxe)).toBe(eur(1_650))
    expect(r.exigibiliteFixee).toBe(true)
    expect(isoDate(r.dateExigibilite)).toBe('2026-04-30')
  })

  it('uses the decree bands between three and twelve months', () => {
    expect(cents(tax(6, eur(2_000)).taxe)).toBe(eur(210))
  })

  it('files by 25 February when outside the VAT returns', () => {
    const now = filing('2026-04-30')
    expect(now.dateLimiteDepotConnue).toBe(true)
    expect(isoDate(now.dateLimiteDepot)).toBe('2027-02-25')
    // From 24 February 2023 the article sets no payment date of its own.
    expect(textInForce(Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2, '2026-04-30')?.version).toBe('Entreeetdusejourdesetrangersetdudroitdasiled4362_2023_02_24')
    expect(now.dateLimitePaiementConnue).toBe(false)
    const before = filing('2022-11-30')
    expect(before.dateLimitePaiementConnue).toBe(true)
    expect(isoDate(before.dateLimitePaiement)).toBe('2023-02-28')
  })
})

describe('riskExposure (C. trav. art. D4163-2)', () => {
  it('lowers the night-work threshold to 100 nights on 1 September 2023', () => {
    const exposure = (day: string, nights: number) =>
      Travail_d4163_2.exposition({ ...on(day), interventionsHyperbaresIn: integer(0), heuresTemperaturesExtremesIn: decimal(0), heuresBruitIn: decimal(0), cretesBruitIn: integer(0), nuitsTravailDeNuitIn: integer(nights), nuitsEquipesAlternantesIn: integer(0), heuresTravailRepetitifIn: decimal(0) })
    expect(exposure('2023-08-31', 100).aDeclarer).toBe(false)
    expect(exposure('2023-09-01', 100).travailDeNuit).toBe(true)
    expect(textInForce(Travail_d4163_2, '2018-12-31')).toBeNull()
  })
})

describe('paidLeaveFundMembership and apprenticeContractFilingDeadline (C. trav. art. D3141-12, D6224-1)', () => {
  it('binds building companies to the caisse', () => {
    expect(Travail_d3141_12.caisse({ ...on('2026-01-01'), activiteBtpIn: true, activitePrincipaleAutreConventionIn: false, accordD3141_15In: false }).affiliationObligatoire).toBe(true)
    const r = Travail_d3141_12.caisse({ ...on('2026-01-01'), activiteBtpIn: true, activitePrincipaleAutreConventionIn: true, accordD3141_15In: true })
    expect(r.affiliationObligatoire).toBe(false)
    expect(r.serviceParLEntreprisePossible).toBe(true)
  })

  it('counts five working days, skipping Sundays and public holidays', () => {
    expect(isoDate(Travail_d6224_1.transmission(on('2026-12-22')).dateLimite)).toBe('2026-12-29')
    expect(textInForce(Travail_d6224_1, '2019-12-31')).toBeNull()
  })
})

describe('forfait social before 2019 (CSS art. L137-15, L137-16)', () => {
  it('subjects participation of a company not bound to it until 2018', () => {
    const liable = (day: string) =>
      Securite_sociale_l137_15.assujettissementForfaitSocial({ ...on(day), natureIn: Securite_sociale_l137_15.NatureSomme.Participation(null), effectifIn: decimal(30), obligationParticipationIn: false }).assujetti
    expect(liable('2018-12-31')).toBe(true)
    expect(liable('2019-01-01')).toBe(false)
    expect(textInForce(Securite_sociale_l137_15, '2015-12-31')).toBeNull()
  })

  it('applies 8 % to a first agreement until 2018 and 20 % to the matching of company shares', () => {
    const C = Securite_sociale_l137_16.CategorieForfait
    const forfait = (day: string, category: keyof typeof C) => Securite_sociale_l137_16.forfaitSocial({ ...on(day), categorieIn: C[category](null), assietteIn: money(eur(1_000)) })
    expect(cents(forfait('2018-12-31', 'PremierAccordParticipationInteressement').contribution)).toBe(eur(80))
    expect(textInForce(Securite_sociale_l137_16, '2018-12-31')?.text?.source).toBe('LEGIARTI000031012057')
    expect(percentOf(forfait('2018-12-31', 'AbondementTitresEntreprise').taux)).toBe(20)
    expect(percentOf(forfait('2019-01-01', 'AbondementTitresEntreprise').taux)).toBe(10)
  })
})
