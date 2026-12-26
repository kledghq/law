import { describe, expect, it } from 'vitest'
import * as Cgi_154_quinquies from '../../src/modules/Cgi_154_quinquies.js'
import * as Cch_l813_5 from '../../src/modules/Construction_et_de_l_habitation_l813_5.js'
import * as Cgct_l2333_64 from '../../src/modules/General_des_collectivites_territoriales_l2333_64.js'
import * as Cgct_l2333_67 from '../../src/modules/General_des_collectivites_territoriales_l2333_67.js'
import * as Ordonnance_96_50_19 from '../../src/modules/Ordonnance_96_50_19.js'
import * as Css_d241_3_1 from '../../src/modules/Securite_sociale_d241_3_1.js'
import * as Css_d242_17 from '../../src/modules/Securite_sociale_d242_17.js'
import * as Css_d242_19 from '../../src/modules/Securite_sociale_d242_19.js'
import * as Css_d242_3 from '../../src/modules/Securite_sociale_d242_3.js'
import * as Css_d242_4 from '../../src/modules/Securite_sociale_d242_4.js'
import * as Css_d242_6_2 from '../../src/modules/Securite_sociale_d242_6_2.js'
import * as Css_l133_10 from '../../src/modules/Securite_sociale_l133_10.js'
import * as Css_l136_2 from '../../src/modules/Securite_sociale_l136_2.js'
import * as Css_l136_8 from '../../src/modules/Securite_sociale_l136_8.js'
import * as Css_l137_15 from '../../src/modules/Securite_sociale_l137_15.js'
import * as Css_l137_16 from '../../src/modules/Securite_sociale_l137_16.js'
import * as Css_l137_40 from '../../src/modules/Securite_sociale_l137_40.js'
import * as Css_l241_2_1 from '../../src/modules/Securite_sociale_l241_2_1.js'
import * as Css_l241_6_1 from '../../src/modules/Securite_sociale_l241_6_1.js'
import * as Css_l242_1 from '../../src/modules/Securite_sociale_l242_1.js'
import * as Css_r242_2 from '../../src/modules/Securite_sociale_r242_2.js'
import { cents, date, decimal, integer, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** A rate in basis points as a Catala decimal: 600 gives 0,06. */
const bp = (n: number) => decimal(n / 10_000)

// 2026: monthly ceiling 4 005 €, yearly 48 060 €.
const PMSS = 400_500

describe('ceiling of the pay period (CSS art. R242-2)', () => {
  const ceiling = (day: string, input: { monthly: number; frequency?: Css_r242_2.Periodicite; daysInPeriod: number; daysEmployed: number; partTime?: [number, number] }) =>
    Css_r242_2.plafondPeriode({
      ...on(day),
      valeurMensuelleIn: money(input.monthly),
      periodiciteIn: input.frequency ?? Css_r242_2.Periodicite.Mensuelle(null),
      joursPeriodeIn: integer(input.daysInPeriod),
      joursEmployesIn: integer(input.daysEmployed),
      joursAbsenceIn: 0n,
      correctionTempsPartielIn: input.partTime !== undefined,
      dureeContractuelleIn: decimal(input.partTime?.[0] ?? 1),
      dureeReferenceIn: decimal(input.partTime?.[1] ?? 1),
    })
  it('is the monthly value for a whole month, half of it for half the days or twice-monthly pay', () => {
    expect(cents(ceiling('2026-06-30', { monthly: PMSS, daysInPeriod: 30, daysEmployed: 30 }).plafond)).toBe(PMSS)
    expect(cents(ceiling('2026-06-30', { monthly: PMSS, daysInPeriod: 30, daysEmployed: 15 }).plafond)).toBe(200_250)
    const twice = ceiling('2026-06-30', { monthly: PMSS, frequency: Css_r242_2.Periodicite.DeuxFoisParMois(null), daysInPeriod: 15, daysEmployed: 15 })
    expect([cents(twice.plafondPeriodicite), cents(twice.plafond)]).toEqual([200_250, 200_250])
  })
  it('reduces the ceiling for part time when the employer corrects it', () => {
    expect(cents(ceiling('2026-06-30', { monthly: PMSS, daysInPeriod: 30, daysEmployed: 30, partTime: [17.5, 35] }).plafond)).toBe(200_250)
  })
  it('names the version of the article', () => {
    expect(ceiling('2019-06-30', { monthly: 337_700, daysInPeriod: 30, daysEmployed: 30 }).applicable).toBe(true)
    const v = textInForce(Css_r242_2, '2019-06-30')
    expect(v?.version).toBe('Securitesocialer2422_2018_01_01')
    expect(v?.text?.source).toBe('LEGIARTI000034668676')
  })
})

describe('capped base (CSS art. R242-2, II)', () => {
  it('regularises on the pay and ceilings since 1 January', () => {
    // January 3 000 € (capped base 3 000 €), February 7 000 €: 10 000 € against 8 010 € of ceilings.
    const r = Css_r242_2.regularisationProgressive({ ...on('2026-02-28'), remunerationsCumuleesIn: money(1_000_000), plafondsCumulesIn: money(801_000), assiettePlafonneeAnterieureIn: money(300_000) })
    expect([cents(r.assiettePlafonneeCumulee), cents(r.assiettePlafonneePeriode)]).toEqual([801_000, 501_000])
  })
})

describe('values of the ceiling (CSS art. D242-19, D242-17)', () => {
  it('derives the other values from the monthly one, rounded to the euro', () => {
    const r = Css_d242_19.valeursPlafond({ ...on('2026-06-30'), valeurMensuelleIn: money(PMSS), heuresAnnuellesIn: integer(1607) })
    expect([cents(r.valeurHoraire), cents(r.valeurHebdomadaire), cents(r.valeurQuinzaine), cents(r.valeurTrimestrielle), cents(r.valeurAnnuelle)]).toEqual([3_000, 92_400, 200_300, 1_201_500, 4_806_000])
    expect(cents(Css_d242_17.valeurJournaliere({ ...on('2026-06-30'), valeurMensuelleIn: money(PMSS), joursTravaillesIn: integer(218) }).valeurJournaliere)).toBe(22_000)
  })
})

describe('assurance vieillesse (CSS art. D242-4)', () => {
  const oldAge = (day: string, capped: number, total: number) => Css_d242_4.cotisationsVieillesse({ ...on(day), assiettePlafonneeIn: money(capped), assietteTotaleIn: money(total) })
  it('gives the four contributions of 2026', () => {
    const r = oldAge('2026-06-30', PMSS, 500_000)
    expect([r.tauxPlafonneEmployeur, r.tauxPlafonneSalarie, r.tauxDeplafonneEmployeur, r.tauxDeplafonneSalarie].map(percentOf)).toEqual([8.55, 6.9, 2.11, 0.4])
    expect([r.cotisationPlafonneeEmployeur, r.cotisationPlafonneeSalarie, r.cotisationDeplafonneeEmployeur, r.cotisationDeplafonneeSalarie].map(cents)).toEqual([34_243, 27_635, 10_550, 2_000])
    expect(textInForce(Css_d242_4, '2026-06-30')?.text?.source).toBe('LEGIARTI000053302465')
  })
  it('follows the employer uncapped rate: 1,90 % until 2023, 2,02 % in 2024 and 2025', () => {
    expect(percentOf(oldAge('2023-12-31', 0, 0).tauxDeplafonneEmployeur)).toBe(1.9)
    expect(percentOf(oldAge('2024-01-01', 0, 0).tauxDeplafonneEmployeur)).toBe(2.02)
    expect(percentOf(oldAge('2025-12-31', 0, 0).tauxDeplafonneEmployeur)).toBe(2.02)
  })
})

describe('maladie and allocations familiales (CSS art. D242-3, L241-2-1, D241-3-1, L241-6-1)', () => {
  const smic2025 = { smicPeriodeIn: money(180_180), smic31Decembre2023In: money(174_721), smic1erJanvier2025In: money(180_180), employeurEligibleIn: true }
  const health = (day: string, base: number, input: { reductionBp?: number; l131_9?: boolean } = {}) =>
    Css_d242_3.cotisationMaladie({ ...on(day), assietteIn: money(base), salarieArticleL131_9In: input.l131_9 ?? false, reductionTauxEmployeurIn: bp(input.reductionBp ?? 0) })
  const family = (day: string, base: number, reductionBp = 0) => Css_d241_3_1.cotisationAllocationsFamiliales({ ...on(day), assietteIn: money(base), reductionTauxIn: bp(reductionBp) })
  it('applies 13 % and 5,25 % in 2026, when the reduced rates are repealed', () => {
    const h = health('2026-06-30', 300_000)
    expect([percentOf(h.tauxEmployeur), cents(h.cotisationEmployeur), percentOf(h.tauxSalarie), cents(h.cotisationSalarie)]).toEqual([13, 39_000, 0, 0])
    const f = family('2026-06-30', 200_000)
    expect([percentOf(f.taux), cents(f.cotisation)]).toEqual([5.25, 10_500])
    expect(textInForce(Css_l241_2_1, '2026-01-01')).toBeNull()
    expect(textInForce(Css_l241_6_1, '2026-01-01')).toBeNull()
  })
  it('reduces the rates in 2025 up to 2,25 and 3,3 SMIC of 1 January 2025', () => {
    const hr = Css_l241_2_1.reductionTauxMaladie({ ...on('2025-06-30'), revenusActiviteIn: money(300_000), ...smic2025 })
    expect([hr.reductionApplicable, percentOf(hr.reductionTaux), cents(hr.plafondRevenus)]).toEqual([true, 6, 405_405])
    const h = Css_d242_3.cotisationMaladie({ ...on('2025-06-30'), assietteIn: money(300_000), salarieArticleL131_9In: false, reductionTauxEmployeurIn: hr.reductionTaux })
    expect([percentOf(h.tauxEmployeur), cents(h.cotisationEmployeur)]).toEqual([7, 21_000])
    const fr = Css_l241_6_1.reductionTauxAllocationsFamiliales({ ...on('2025-06-30'), revenusActiviteIn: money(300_000), ...smic2025 })
    expect([fr.reductionApplicable, percentOf(fr.reductionTaux), cents(fr.plafondRevenus)]).toEqual([true, 1.8, 594_594])
    const f = Css_d241_3_1.cotisationAllocationsFamiliales({ ...on('2025-06-30'), assietteIn: money(300_000), reductionTauxIn: fr.reductionTaux })
    expect([percentOf(f.taux), cents(f.cotisation)]).toEqual([3.45, 10_350])
    const high = Css_l241_2_1.reductionTauxMaladie({ ...on('2025-06-30'), revenusActiviteIn: money(500_000), ...smic2025 })
    expect([high.reductionApplicable, percentOf(high.reductionTaux)]).toEqual([false, 0])
  })
  it('charges 5,50 % to the employee of art. L131-9', () => {
    const h = health('2026-06-30', 300_000, { l131_9: true })
    expect([percentOf(h.tauxSalarie), cents(h.cotisationSalarie)]).toEqual([5.5, 16_500])
  })
})

describe('CSA (CSS art. L137-40), FNAL (CCH art. L813-5), AT/MP pricing (CSS art. D242-6-2)', () => {
  it('charges 0,3 % from 2021', () => {
    const r = Css_l137_40.contributionSolidariteAutonomie({ ...on('2026-06-30'), assietteIn: money(300_000) })
    expect([percentOf(r.taux), cents(r.contribution)]).toEqual([0.3, 900])
    expect(textInForce(Css_l137_40, '2020-12-31')).toBeNull()
  })
  it('caps the FNAL base under 50 employees, 20 in 2019', () => {
    const fnal = (day: string, headcount: number, agricultural = false) =>
      Cch_l813_5.contributionFnal({ ...on(day), effectifIn: decimal(headcount), employeurAgricoleIn: agricultural, assiettePlafonneeIn: money(PMSS), assietteTotaleIn: money(500_000) })
    const small = fnal('2026-06-30', 49)
    expect([small.plafonnee, percentOf(small.taux), cents(small.assiette), cents(small.contribution)]).toEqual([true, 0.1, PMSS, 401])
    const large = fnal('2026-06-30', 50)
    expect([large.plafonnee, percentOf(large.taux), cents(large.contribution)]).toEqual([false, 0.5, 2_500])
    expect(fnal('2026-06-30', 300, true).plafonnee).toBe(true)
    const y2019 = fnal('2019-12-31', 20)
    expect([Number(y2019.seuilEffectif), y2019.plafonnee]).toEqual([20, false])
    expect(textInForce(Cch_l813_5, '2019-08-31')).toBeNull()
  })
  it('gives the AT/MP pricing mode by headcount', () => {
    const mode = (headcount: number) => Css_d242_6_2.modeTarification({ ...on('2026-06-30'), effectifIn: decimal(headcount) }).mode.tag
    expect([mode(19), mode(20), mode(150)]).toEqual(['Collective', 'Mixte', 'Individuelle'])
  })
})

describe('CSG and CRDS (CSS art. L136-2, L136-8; CGI art. 154 quinquies; ordonnance n° 96-50, art. 19)', () => {
  const base = (pay: number, other = 0) => Css_l136_2.assietteCsg({ ...on('2026-06-30'), revenusAvecReductionIn: money(pay), revenusSansReductionIn: money(other), plafondIn: money(PMSS) })
  const csg = (base: number, category: Css_l136_8.CategorieRevenu = Css_l136_8.CategorieRevenu.RevenusActivite(null), day = '2026-06-30') =>
    Css_l136_8.contributionSocialeGeneralisee({ ...on(day), categorieIn: category, assietteIn: money(base) })
  const split = (replacement: boolean, rate: ReturnType<typeof bp>, base: number) =>
    Cgi_154_quinquies.csgDeductible({ ...on('2026-06-30'), revenuDeRemplacementIn: replacement, tauxContributionIn: rate, assietteIn: money(base) })
  it('takes 98,25 % of the pay up to 4 ceilings', () => {
    expect(cents(base(300_000).assiette)).toBe(294_750)
    const high = base(2_000_000)
    expect([cents(high.partReduite), cents(high.reduction), cents(high.assiette)]).toEqual([1_602_000, 28_035, 1_971_965])
    expect(cents(base(300_000, 5_000).assiette)).toBe(299_750)
  })
  it('charges 9,2 %, of which 6,8 points deductible, and 0,5 % of CRDS', () => {
    const r = csg(294_750)
    expect([percentOf(r.taux), cents(r.contribution)]).toEqual([9.2, 27_117])
    expect(textInForce(Css_l136_8, '2026-06-30')?.version).toBe('Securitesocialel1368_2026_06_27')
    const d = split(false, r.taux, 294_750)
    expect([percentOf(d.pointsDeductibles), percentOf(d.pointsNonDeductibles), cents(d.contributionDeductible), cents(d.contributionNonDeductible)]).toEqual([6.8, 2.4, 20_043, 7_074])
    const crds = Ordonnance_96_50_19.contributionRemboursementDetteSociale({ ...on('2026-06-30'), assietteIn: money(294_750) })
    expect([percentOf(crds.taux), cents(crds.contribution)]).toEqual([0.5, 1_474])
  })
  it('charges 6,2 % on unemployment benefits and sick pay, 3,8 points deductible', () => {
    const C = Css_l136_8.CategorieRevenu
    const unemployment = csg(100_000, C.AllocationsChomage(null))
    expect([percentOf(unemployment.taux), cents(unemployment.contribution)]).toEqual([6.2, 6_200])
    expect(percentOf(csg(100_000, C.IndemnitesJournalieres(null)).taux)).toBe(6.2)
    expect(percentOf(csg(100_000, C.PensionsRetraiteInvalidite(null)).taux)).toBe(8.3)
    const d = split(true, bp(620), 100_000)
    expect([percentOf(d.pointsDeductibles), percentOf(d.pointsNonDeductibles), cents(d.contributionDeductible)]).toEqual([3.8, 2.4, 3_800])
  })
  it('handles bases above 2^31 cents and has no rule before 2019', () => {
    expect(cents(csg(3_000_000_000).contribution)).toBe(276_000_000)
    expect(textInForce(Css_l136_8, '2018-12-31')).toBeNull()
  })
})

describe('forfait social (CSS art. L137-15, L137-16)', () => {
  it('spares supplementary benefits under 11 employees and agreed terminations from September 2023', () => {
    const N = Css_l137_15.NatureSomme
    const liable = (day: string, nature: Css_l137_15.NatureSomme, headcount: number, participation: boolean) =>
      Css_l137_15.assujettissementForfaitSocial({ ...on(day), natureIn: nature, effectifIn: decimal(headcount), obligationParticipationIn: participation }).assujetti
    expect(liable('2026-06-30', N.PrevoyanceComplementaire(null), 10, false)).toBe(false)
    expect(liable('2026-06-30', N.PrevoyanceComplementaire(null), 11, false)).toBe(true)
    expect(liable('2026-06-30', N.Interessement(null), 249, true)).toBe(false)
    expect(liable('2026-06-30', N.Interessement(null), 250, true)).toBe(true)
    expect(liable('2023-08-31', N.RuptureConventionnelle(null), 5, false)).toBe(true)
    expect(liable('2023-09-01', N.RuptureConventionnelle(null), 5, false)).toBe(false)
  })
  it('charges 20 %, 8 %, 10 % or 16 %', () => {
    const C = Css_l137_16.CategorieForfait
    const forfait = (day: string, category: Css_l137_16.CategorieForfait, base: number) => Css_l137_16.forfaitSocial({ ...on(day), categorieIn: category, assietteIn: money(base) })
    const standard = forfait('2026-06-30', C.DroitCommun(null), 100_000)
    expect([percentOf(standard.taux), cents(standard.contribution)]).toEqual([20, 20_000])
    const prevoyance = forfait('2026-06-30', C.PrevoyanceComplementaire(null), 5_000)
    expect([percentOf(prevoyance.taux), cents(prevoyance.contribution)]).toEqual([8, 400])
    expect(percentOf(forfait('2026-06-30', C.EpargneRetraiteTitresPme(null), 100_000).taux)).toBe(16)
    expect(percentOf(forfait('2020-12-30', C.VersementUnilateralTitresEntreprise(null), 100_000).taux)).toBe(20)
    expect(percentOf(forfait('2020-12-31', C.VersementUnilateralTitresEntreprise(null), 100_000).taux)).toBe(10)
  })
})

describe('versement mobilité (CGCT art. L2333-64, L2333-67)', () => {
  const liability = (day: string, headcount: number, input: { nonProfit?: boolean; rank?: number } = {}) =>
    Cgct_l2333_64.assujettissementVersementMobilite({ ...on(day), effectifIn: decimal(headcount), organismeSocialReconnuUtilitePubliqueIn: input.nonProfit ?? false, associationIntermediaireIn: false, rangAnneeFranchissementIn: integer(input.rank ?? 0) })
  it('starts at 11 employees', () => {
    const ten = liability('2026-06-30', 10)
    expect([ten.assujetti, percentOf(ten.fractionDue)]).toEqual([false, 0])
    const eleven = liability('2026-06-30', 11)
    expect([eleven.assujetti, percentOf(eleven.fractionDue)]).toEqual([true, 100])
    expect(liability('2026-06-30', 200, { nonProfit: true })).toMatchObject({ assujetti: false, exonere: true })
  })
  it('reduced the payment after crossing the threshold in the 2019 wording', () => {
    expect(percentOf(liability('2019-06-30', 12, { rank: 2 }).fractionDue)).toBe(0)
    expect(percentOf(liability('2019-06-30', 12, { rank: 5 }).fractionDue)).toBe(50)
    expect(percentOf(liability('2020-01-01', 12, { rank: 2 }).fractionDue)).toBe(100)
  })
  it('applies the local rate and checks it against the highest rate allowed', () => {
    const payment = (day: string, rateBp: number, population: number, input: { dueShareBp?: number; infrastructure?: boolean; increase?: boolean; tourist?: boolean } = {}) =>
      Cgct_l2333_67.versementMobilite({
        ...on(day),
        assietteIn: money(10_000_000),
        tauxIn: bp(rateBp),
        fractionDueIn: bp(input.dueShareBp ?? 10_000),
        populationIn: integer(population),
        infrastructureDecideeIn: input.infrastructure ?? false,
        faculteMajorationIn: input.increase ?? false,
        communeTouristiqueIn: input.tourist ?? false,
      })
    const r = payment('2026-06-30', 175, 500_000, { infrastructure: true })
    expect([cents(r.versement), percentOf(r.tauxMaximal), r.tauxDansLaLimite]).toEqual([175_000, 1.75, true])
    const above = payment('2026-06-30', 120, 100_001)
    expect([percentOf(above.tauxMaximal), above.tauxDansLaLimite]).toEqual([1, false])
    expect(percentOf(payment('2026-06-30', 200, 500_000, { infrastructure: true, increase: true, tourist: true }).tauxMaximal)).toBe(2)
    expect(cents(payment('2019-06-30', 100, 200_000, { dueShareBp: 5_000 }).versement)).toBe(50_000)
  })
})

describe('severance pay (CSS art. L242-1, II, 7°)', () => {
  const severance = (severanceCents: number, nonTaxable: number, officer = 0) =>
    Css_l242_1.indemnitesRupture({ ...on('2026-06-30'), indemnitesRuptureIn: money(severanceCents), indemnitesCessationFonctionsIn: money(officer), partNonImposableIn: money(nonTaxable), plafondAnnuelIn: money(4_806_000) })
  it('excludes the non-taxable part within 2 yearly ceilings', () => {
    const r = severance(15_000_000, 15_000_000)
    expect([r.integralementAssujetties, cents(r.partExclue), cents(r.partAssujettie)]).toEqual([false, 9_612_000, 5_388_000])
  })
  it('subjects everything above 10 yearly ceilings, 5 for a corporate officer', () => {
    const r = severance(48_060_001, 20_000_000)
    expect([r.integralementAssujetties, cents(r.partExclue), cents(r.partAssujettie)]).toEqual([true, 0, 48_060_001])
    expect(cents(severance(48_060_000, 20_000_000).partExclue)).toBe(9_612_000)
    expect(severance(0, 10_000_000, 25_000_000).integralementAssujetties).toBe(true)
  })
})

describe('declared amounts (CSS art. L133-10)', () => {
  it('rounds to the nearest euro, 0,50 counting as 1', () => {
    const round = (amount: number) => cents(Css_l133_10.arrondiDeclaration({ ...on('2026-06-30'), montantIn: money(amount) }).montantArrondi)
    expect(round(34_249)).toBe(34_200)
    expect(round(34_250)).toBe(34_300)
  })
})
