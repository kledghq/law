import { describe, expect, it } from 'vitest'
import * as Cgi_231 from '../../src/modules/Cgi_231.js'
import * as Cgi_231_bis_d from '../../src/modules/Cgi_231_bis_d.js'
import * as Cgi_231_bis_i from '../../src/modules/Cgi_231_bis_i.js'
import * as Cgi_231_bis_q from '../../src/modules/Cgi_231_bis_q.js'
import * as Cgian2_142 from '../../src/modules/Cgian2_142.js'
import * as Cgian2_143 from '../../src/modules/Cgian2_143.js'
import * as Construction_et_de_l_habitation_l313_1 from '../../src/modules/Construction_et_de_l_habitation_l313_1.js'
import * as Construction_et_de_l_habitation_l813_5 from '../../src/modules/Construction_et_de_l_habitation_l813_5.js'
import * as Decret_85_1073_1 from '../../src/modules/Decret_85_1073_1.js'
import * as Decret_85_1073_2 from '../../src/modules/Decret_85_1073_2.js'
import * as General_des_collectivites_territoriales_l2333_64 from '../../src/modules/General_des_collectivites_territoriales_l2333_64.js'
import * as General_des_collectivites_territoriales_l2333_67 from '../../src/modules/General_des_collectivites_territoriales_l2333_67.js'
import * as Securite_sociale_d242_6_2 from '../../src/modules/Securite_sociale_d242_6_2.js'
import * as Securite_sociale_l130_1 from '../../src/modules/Securite_sociale_l130_1.js'
import * as Securite_sociale_l137_15 from '../../src/modules/Securite_sociale_l137_15.js'
import * as Travail_l1226_14 from '../../src/modules/Travail_l1226_14.js'
import * as Travail_l1226_16 from '../../src/modules/Travail_l1226_16.js'
import * as Travail_l1237_13 from '../../src/modules/Travail_l1237_13.js'
import * as Travail_l3141_24 from '../../src/modules/Travail_l3141_24.js'
import * as Travail_l3241_1 from '../../src/modules/Travail_l3241_1.js'
import * as Travail_l3242_1 from '../../src/modules/Travail_l3242_1.js'
import { cents, date, decimal, decimalOf, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const TODAY = '2026-12-19'
const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('salary payment (L3241-1, décret n° 85-1073, L3242-1)', () => {
  const mode = (day: string, monthlyPayCents: number, m: 'Especes' | 'Virement', cashRequested: boolean, employeeAccount = true) =>
    Travail_l3241_1.modeDePaiement({ ...on(day), salaireMensuelIn: money(monthlyPayCents), modeIn: Travail_l3241_1.Mode[m](null), demandeEspecesIn: cashRequested, compteDuSalarieIn: employeeAccount })

  it('gives the 1 500 € monthly cash limit', () => {
    expect(cents(Decret_85_1073_1.montant(on(TODAY)).montant)).toBe(150_000)
    expect(textInForce(Decret_85_1073_1, TODAY)?.text?.source).toBe('LEGIARTI000006735404')
    expect(textInForce(Decret_85_1073_1, '2001-12-31')).toBeNull()
  })
  it('allows cash up to the limit (due on request), not above', () => {
    expect(textInForce(Travail_l3241_1, TODAY)).not.toBeNull()
    const at = mode(TODAY, 150_000, 'Especes', true)
    expect(at.conforme).toBe(true)
    expect(at.especesSurDemande).toBe(true)
    expect(mode(TODAY, 150_000, 'Especes', false).conforme).toBe(true)
    const above = mode(TODAY, 150_001, 'Especes', true)
    expect(above.chequeOuVirementObligatoire).toBe(true)
    expect(above.conforme).toBe(false)
    expect(mode(TODAY, 300_000_000_000, 'Virement', false).conforme).toBe(true)
  })
  it('requires an account of the employee for a transfer from 27 December 2022', () => {
    expect(mode(TODAY, 200_000, 'Virement', false, false).conforme).toBe(false)
    expect(mode('2022-12-26', 200_000, 'Virement', false, false).conforme).toBe(true)
  })
  it('allows cash advances when the whole pay is within the limit', () => {
    expect(textInForce(Decret_85_1073_2, TODAY)).not.toBeNull()
    expect(Decret_85_1073_2.acomptes({ ...on(TODAY), salaireTotalIn: money(120_000), demandeDuSalarieIn: true }).acomptesEnEspeces).toBe(true)
    expect(Decret_85_1073_2.acomptes({ ...on(TODAY), salaireTotalIn: money(160_000), demandeDuSalarieIn: true }).acomptesEnEspeces).toBe(false)
  })
  it('pays at most one month after the previous payment, with a half-month advance on request', () => {
    expect(textInForce(Travail_l3242_1, TODAY)).not.toBeNull()
    const pay = (paymentOn: string, advanceRequested = false, excluded = false) =>
      Travail_l3242_1.paiementMensuel({ ...on(TODAY), salarieExcluIn: excluded, remunerationMensuelleIn: money(300_000), acompteDemandeIn: advanceRequested, datePaiementPrecedentIn: date('2026-10-31'), datePaiementIn: date(paymentOn) })
    const r = pay('2026-11-30', true)
    expect(isoDate(r.dernierJourAdmis)).toBe('2026-11-30')
    expect(r.conforme).toBe(true)
    expect(cents(r.acompte)).toBe(150_000)
    expect(pay('2026-12-01').conforme).toBe(false)
    expect(pay('2026-12-15', false, true).sApplique).toBe(false)
  })
})

describe('rupture conventionnelle floor whatever the seniority (L1237-13, R1234-2)', () => {
  const floor = (day: string, agreed: number, reference: number, fullYears: number, extraMonths = 0) =>
    Travail_l1237_13.plancherSelonAnciennete({ ...on(day), indemniteConvenueIn: money(agreed), salaireDeReferenceIn: money(reference), anneesPleinesIn: integer(fullYears), moisCompletsIn: integer(extraMonths) })

  it('is the R1234-2 amount under eight months', () => {
    const r = floor(TODAY, 20_000, 240_000, 0, 5)
    expect(r.applicable).toBe(true)
    expect(cents(r.plancher)).toBe(25_000)
    expect(cents(r.insuffisance)).toBe(5_000)
    expect(r.conforme).toBe(false)
  })
  it('works above 2^31 cents and not before R1234-2', () => {
    expect(cents(floor(TODAY, 950_000_000, 300_000_000, 12).plancher)).toBe(950_000_000)
    expect(floor('2017-09-26', 0, 240_000, 1).applicable).toBe(false)
  })
})

describe('dismissal for occupational unfitness (L1226-14, L1226-16)', () => {
  const indemnities = (i: { notice: number; reference: number; fullYears: number; extraMonths?: number; conventional?: number; abusiveRefusal?: boolean }) =>
    Travail_l1226_14.indemnites({
      ...on(TODAY),
      indemniteDePreavisIn: money(i.notice),
      salaireDeReferenceIn: money(i.reference),
      anneesPleinesIn: integer(i.fullYears),
      moisCompletsIn: integer(i.extraMonths ?? 0),
      indemniteConventionnelleIn: money(i.conventional ?? 0),
      refusAbusifIn: i.abusiveRefusal ?? false,
    })

  it('averages the last three months', () => {
    expect(textInForce(Travail_l1226_16, TODAY)).not.toBeNull()
    expect(cents(Travail_l1226_16.salaireDeReference({ ...on(TODAY), salaireTroisMoisIn: money(9_000_000_000) }).salaireMoyen)).toBe(3_000_000_000)
  })
  it('doubles the legal indemnity and adds the notice indemnity', () => {
    const r = indemnities({ notice: 600_000_000, reference: 300_000_000, fullYears: 4 })
    expect(r.applicable).toBe(true)
    expect(cents(r.indemniteLegale)).toBe(300_000_000)
    expect(cents(r.indemniteSpeciale)).toBe(600_000_000)
    expect(cents(r.total)).toBe(1_200_000_000)
    expect(textInForce(Travail_l1226_14, TODAY)?.text?.source).toBe('LEGIARTI000006900981')
  })
  it('keeps a higher conventional indemnity, and gives nothing on an abusive refusal', () => {
    expect(cents(indemnities({ notice: 240_000, reference: 240_000, fullYears: 0, extraMonths: 6, conventional: 100_000 }).indemniteSpeciale)).toBe(100_000)
    expect(cents(indemnities({ notice: 240_000, reference: 240_000, fullYears: 3, abusiveRefusal: true }).total)).toBe(0)
  })
})

describe('paid leave maintained pay (L3141-24, II)', () => {
  it('is the month pay in proportion of the leave days of the schedule', () => {
    const maintained = (day: string, monthlyPayCents: number, workingDays: number, leaveDays: number) =>
      cents(Travail_l3141_24.maintienDeSalaire({ ...on(day), salaireMensuelIn: money(monthlyPayCents), joursTravaillesDuMoisIn: decimal(workingDays), joursDeCongeTravaillesIn: decimal(leaveDays) }).maintienDeSalaire)
    expect(textInForce(Travail_l3141_24, TODAY)).not.toBeNull()
    expect(maintained(TODAY, 210_000, 21, 5)).toBe(50_000)
    expect(maintained('2024-04-23', 3_000_000_000, 20, 10)).toBe(1_500_000_000)
  })
})

describe('taxe sur les salaires', () => {
  it('exempts an apprentice in full up to ten employees, 11 % of the SMIC above (CGI art. 231 bis I)', () => {
    const exempt = (headcount: number) => cents(Cgi_231_bis_i.exoneration({ ...on(TODAY), remunerationIn: money(100_000), effectifIn: decimal(headcount), smicIn: money(182_303) }).partExoneree)
    expect(textInForce(Cgi_231_bis_i, TODAY)).not.toBeNull()
    expect(exempt(10)).toBe(100_000)
    expect(exempt(10.5)).toBe(20_053)
    expect(100_000 - exempt(10.5)).toBe(79_947)
  })
  it('exempts partial activity allowances in full (CGI art. 231 bis D)', () => {
    expect(cents(Cgi_231_bis_d.exoneration({ ...on(TODAY), remunerationIn: money(5_000_000_000) }).partExoneree)).toBe(5_000_000_000)
    expect(textInForce(Cgi_231_bis_d, TODAY)?.text?.source).toBe('LEGIARTI000027565898')
  })
  it('exempts an impatriate from 6 July 2016 only (CGI art. 231 bis Q)', () => {
    const exempt = (tookOfficeOn: string) =>
      cents(Cgi_231_bis_q.exoneration({ ...on(TODAY), remunerationIn: money(1_000_000), datePriseDeFonctionIn: date(tookOfficeOn), conditions155BIn: true, optionForfaitaireIn: true, montantExonere155BIn: money(0) }).partExoneree)
    expect(textInForce(Cgi_231_bis_q, TODAY)).not.toBeNull()
    expect(exempt('2020-01-01')).toBe(300_000)
    expect(exempt('2016-07-05')).toBe(0)
  })
  it('computes a monthly relevé on the twelfths of the thresholds (CGI ann. II art. 142)', () => {
    const releve = (day: string, year: number, payCents: number, months: number) =>
      Cgian2_142.taxeDuMois({ ...on(day), millesimeIn: integer(year), territoireIn: Cgi_231.Territoire.Metropole(null), remunerationIn: money(payCents), periodeEnMoisIn: decimal(months) })
    expect(textInForce(Cgian2_142, '2026-03-31')).not.toBeNull()
    const r = releve('2026-03-31', 2026, 100_000, 1)
    expect(r.seuilsConnus).toBe(true)
    expect(cents(r.majoration)).toBe(981)
    expect(cents(r.taxe)).toBe(5_231)
    const q = releve('2026-03-31', 2026, 300_000, 3)
    expect(cents(q.majoration)).toBe(2_943)
    expect(cents(q.taxe)).toBe(15_693)
    // The thresholds of 2027 are not known yet.
    expect(textInForce(Cgian2_142, '2027-03-31')).not.toBeNull()
    expect(releve('2027-03-31', 2027, 100_000, 1).seuilsConnus).toBe(false)
  })
  it('regularises the higher rates for a part of the year (CGI ann. II art. 143)', () => {
    const regularisation = (year: number) => Cgian2_143.regularisation({ millesimeIn: integer(year), remunerationAnnuelleIn: money(1_200_000), remunerationPeriodeIn: money(1_200_000), moisPeriodeIn: decimal(12) })
    expect(textInForce(Cgian2_143, '2026-12-31')).not.toBeNull()
    const r = regularisation(2026)
    expect(r.seuilsConnus).toBe(true)
    expect(cents(r.majoration)).toBe(11_777)
    expect(cents(r.seuilBas)).toBe(922_900)
    // The version of 2022 holds the limits of that year; none before 23 June 2018.
    expect(cents(regularisation(2022).seuilBas)).toBe(813_300)
    expect(textInForce(Cgian2_143, '2018-06-22')).toBeNull()
  })
  it('sums the bases of distinct sectors (BOI-TPS-TS-20-30, § 190 and § 200)', () => {
    const r = Cgi_231.assietteParSecteurs({
      ...on(TODAY),
      secteursIn: [
        { remunerations: money(2_000_000_000), recettesTotales: money(1_000_000_000), recettesSansDroitADeduction: money(1_000_000_000) },
        { remunerations: money(1_000_000_000), recettesTotales: money(1_000_000_000), recettesSansDroitADeduction: money(0) },
      ],
      remunerationsCommunesIn: money(1_800_000_000),
      recettesTotalesIn: money(2_000_000_000),
      recettesSansDroitADeductionIn: money(1_000_000_000),
    })
    expect(r.applicable).toBe(true)
    expect(r.parSecteur.map((s) => cents(s.assiette))).toEqual([2_000_000_000, 0])
    expect(cents(r.assietteCommune)).toBe(900_000_000)
    expect(cents(r.assiette)).toBe(2_900_000_000)
  })
})

describe('headcount', () => {
  it('takes the end of the month of the first hire in that year (CSS art. L130-1, I)', () => {
    const year = (firstHireYear: boolean, endOfFirstHireMonth: number, monthly: number[]) =>
      decimalOf(Securite_sociale_l130_1.effectifDeLAnnee({ ...on(TODAY), anneeDeLaPremiereEmbaucheIn: firstHireYear, effectifFinDuMoisDeLaPremiereEmbaucheIn: decimal(endOfFirstHireMonth), effectifsMensuelsAnneePrecedenteIn: monthly.map((n) => decimal(n)) }).effectif)
    expect(textInForce(Securite_sociale_l130_1, TODAY)).not.toBeNull()
    expect(year(true, 1.5, [])).toBe(1.5)
    expect(year(false, 0, Array(12).fill(1.8))).toBe(1.8)
  })
  it('takes a decimal headcount in the threshold rules', () => {
    const fnal = (headcount: number) => Construction_et_de_l_habitation_l813_5.contributionFnal({ ...on(TODAY), effectifIn: decimal(headcount), employeurAgricoleIn: false, assiettePlafonneeIn: money(400_000), assietteTotaleIn: money(500_000) }).plafonnee
    expect(fnal(49.99)).toBe(true)
    expect(fnal(50)).toBe(false)
    expect(Securite_sociale_d242_6_2.modeTarification({ ...on(TODAY), effectifIn: decimal(19.99) }).mode.tag).toBe('Collective')
    expect(General_des_collectivites_territoriales_l2333_64.assujettissementVersementMobilite({ ...on(TODAY), effectifIn: decimal(10.99), organismeSocialReconnuUtilitePubliqueIn: false, associationIntermediaireIn: false, rangAnneeFranchissementIn: integer(0) }).assujetti).toBe(false)
    expect(Securite_sociale_l137_15.assujettissementForfaitSocial({ ...on(TODAY), natureIn: Securite_sociale_l137_15.NatureSomme.PrevoyanceComplementaire(null), effectifIn: decimal(10.5), obligationParticipationIn: false }).assujetti).toBe(false)
    expect(Construction_et_de_l_habitation_l313_1.obligation({ ...on('2019-06-30'), effectifIn: decimal(19.5), seuilCinquanteFranchiIn: false, assujettiTaxeSurLesSalairesIn: true, employeurPublicAdministratifIn: false, regimeAgricoleIn: false, remunerationsIn: money(10_000_000), excedentReporteIn: money(0) }).assujetti).toBe(false)
  })
})

describe('versement mobilité cap (L2333-67)', () => {
  it('gives the highest rate by population', () => {
    const r = General_des_collectivites_territoriales_l2333_67.versementMobilite({
      ...on(TODAY),
      assietteIn: money(0),
      tauxIn: decimal(0),
      fractionDueIn: decimal(1),
      populationIn: integer(60_000),
      infrastructureDecideeIn: false,
      faculteMajorationIn: false,
      communeTouristiqueIn: false,
    })
    expect(percentOf(r.tauxMaximal)).toBeGreaterThan(0)
  })
})
