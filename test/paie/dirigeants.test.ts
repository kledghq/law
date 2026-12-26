import { describe, expect, it } from 'vitest'
import * as Cgi_158 from '../../src/modules/Cgi_158.js'
import * as Cgi_1657 from '../../src/modules/Cgi_1657.js'
import * as Cgi_194 from '../../src/modules/Cgi_194.js'
import * as Cgi_197 from '../../src/modules/Cgi_197.js'
import * as Cgi_200_a from '../../src/modules/Cgi_200_a.js'
import * as Cgi_83 from '../../src/modules/Cgi_83.js'
import * as Css_d136_5 from '../../src/modules/Securite_sociale_d136_5.js'
import * as Css_d613_1 from '../../src/modules/Securite_sociale_d613_1.js'
import * as Css_d621_1 from '../../src/modules/Securite_sociale_d621_1.js'
import * as Css_d621_2 from '../../src/modules/Securite_sociale_d621_2.js'
import * as Css_d621_3 from '../../src/modules/Securite_sociale_d621_3.js'
import * as Css_d632_1 from '../../src/modules/Securite_sociale_d632_1.js'
import * as Css_d632_2 from '../../src/modules/Securite_sociale_d632_2.js'
import * as Css_d633_2 from '../../src/modules/Securite_sociale_d633_2.js'
import * as Css_d633_3 from '../../src/modules/Securite_sociale_d633_3.js'
import * as Css_d635_7 from '../../src/modules/Securite_sociale_d635_7.js'
import * as Css_l131_6 from '../../src/modules/Securite_sociale_l131_6.js'
import * as Css_l136_2 from '../../src/modules/Securite_sociale_l136_2.js'
import * as Css_l136_3 from '../../src/modules/Securite_sociale_l136_3.js'
import * as Css_l136_8 from '../../src/modules/Securite_sociale_l136_8.js'
import * as Css_l311_3 from '../../src/modules/Securite_sociale_l311_3.js'
import * as Travail_l6331_48 from '../../src/modules/Travail_l6331_48.js'
import { cents, date, decimal, decimalOf, integer, money, percentOf, textInForce, type Money } from '../../src/valeurs.js'

const PASS_2026 = 4_806_000
const PASS_2023 = 4_399_200
const eur = (n: number) => Math.round(n * 100)
const m = (n: number) => money(eur(n))
const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('manager treated as an employee (CSS L311-3)', () => {
  const F = Css_l311_3.FonctionDirigeant
  const status = (day: string, office: Css_l311_3.FonctionDirigeant, input: { capital?: Money; shares?: Money; paid?: boolean } = {}) =>
    Css_l311_3.dirigeantAssimileSalarie({ ...on(day), fonctionIn: office, capitalIn: input.capital ?? 0n, partsDesGerantsIn: input.shares ?? 0n, remunereIn: input.paid ?? true, emploiSalarieDansLaSocieteIn: false })
  it('SARL: minority and equal managers are employees, majority managers are not', () => {
    const half = status('2026-06-30', F.GerantSarl(null), { capital: m(10_000), shares: m(5_000) })
    expect([half.assimileSalarie, Number(half.alinea)]).toEqual([true, 11])
    expect(textInForce(Css_l311_3, '2026-06-30')?.text?.source).toMatch(/^LEGIARTI\d+$/)
    const majority = status('2026-06-30', F.GerantSarl(null), { capital: m(10_000), shares: money(eur(5_000) + 1) })
    expect([majority.assimileSalarie, Number(majority.alinea)]).toEqual([false, 0])
  })
  it('SAS president, SA officer, SCOP officer', () => {
    expect(Number(status('2019-06-30', F.DirigeantSas(null)).alinea)).toBe(23)
    expect(Number(status('2026-06-30', F.DirigeantSocieteAnonyme(null)).alinea)).toBe(12)
    expect(Number(status('2026-06-30', F.DirigeantCooperativeProduction(null), { paid: true }).alinea)).toBe(13)
    expect(status('2026-06-30', F.DirigeantCooperativeProduction(null), { paid: false }).assimileSalarie).toBe(false)
  })
  it('has no rule before the first version held', () => {
    expect(textInForce(Css_l311_3, '2018-12-31')).toBeNull()
  })
})

describe('dividends of a self-employed manager (CSS L131-6, L136-3)', () => {
  const input = { dividendesIn: m(20_000), capitalEtPrimesIn: m(10_000), comptesCourantsIn: m(5_000) }
  it('takes the part above 10 % of capital, premiums and current accounts', () => {
    const r = Css_l136_3.partDividendesAssujettie({ ...on('2026-06-30'), ...input })
    expect([cents(r.seuil), cents(r.partAssujettie), cents(r.partRevenusDeCapitaux)]).toEqual([eur(1_500), eur(18_500), eur(1_500)])
    expect(Css_l136_3.partDividendesDuJour({ ...on('2026-06-30'), ...input }).article.tag).toBe('ArticleL136_3')
  })
  it('follows L131-6 before 28 December 2023', () => {
    const r = Css_l136_3.partDividendesDuJour({ ...on('2022-06-30'), ...input })
    expect([r.article.tag, cents(r.partAssujettie)]).toEqual(['ArticleL131_6', eur(18_500)])
    expect(cents(Css_l131_6.partDividendesAssujettie({ ...on('2022-06-30'), ...input }).partAssujettie)).toBe(eur(18_500))
  })
  it('dividends under the threshold stay capital income', () => {
    const r = Css_l136_3.partDividendesAssujettie({ ...on('2026-06-30'), dividendesIn: m(1_000), capitalEtPrimesIn: m(10_000), comptesCourantsIn: m(5_000) })
    expect([cents(r.partAssujettie), cents(r.partRevenusDeCapitaux)]).toEqual([0, eur(1_000)])
  })
})

/** CSG base of a self-employed (CSS L136-3, III) with the bounds of the abatement (D136-5). */
function csgBase(day: string, amount: Money, ceiling: number) {
  const bounds = Css_d136_5.bornesAbattement({ ...on(day), plafondIn: money(ceiling) })
  const r = Css_l136_3.assietteContribution({ ...on(day), montantIn: amount, plancherIn: bounds.plancher, plafondAbattementIn: bounds.plafondAbattement })
  return { bounds, ...r }
}

describe('CSG base of the self-employed (CSS L136-3, D136-5)', () => {
  it('2026: 26 % abatement', () => {
    const r = csgBase('2026-06-30', m(50_000), PASS_2026)
    expect([r.abattementApplicable, cents(r.abattement), cents(r.assiette)]).toEqual([true, eur(13_000), eur(37_000)])
    expect([r.bounds.applicable, cents(r.bounds.plancher), cents(r.bounds.plafondAbattement)]).toEqual([true, 84_586, eur(62_478)])
    const one = Css_l136_3.assietteDuNonSalarie({ ...on('2026-06-30'), montantIn: m(50_000), plafondIn: money(PASS_2026) })
    expect(cents(one.assiette)).toBe(eur(37_000))
  })
  it('2026: abatement capped at 130 % of the ceiling, above 2^31 cents', () => {
    const r = csgBase('2026-06-30', m(30_000_000), PASS_2026)
    expect([cents(r.abattement), cents(r.assiette)]).toEqual([eur(62_478), eur(29_937_522)])
  })
  it('2024: the reform does not apply yet', () => {
    const r = csgBase('2024-12-31', m(50_000), 4_636_800)
    expect([r.abattementApplicable, cents(r.assiette)]).toEqual([false, eur(50_000)])
    expect(r.bounds.applicable).toBe(false)
  })
})

/** Health contribution of a self-employed (CSS D621-1) with the reduced rate of D621-2 on the declared base. */
function health(day: string, base: Money, ceiling: number) {
  const first = Css_d621_1.cotisationMaladie({ ...on(day), assietteIn: base, plafondIn: money(ceiling), tauxSousLeSeuilIn: decimal(0) })
  const reduced = Css_d621_2.tauxReduitMaladie({ ...on(day), assietteIn: base, plafondIn: money(ceiling), tauxBaseIn: first.tauxBase })
  const r = Css_d621_1.cotisationMaladie({ ...on(day), assietteIn: base, plafondIn: money(ceiling), tauxSousLeSeuilIn: reduced.taux })
  return { ...r, rate: reduced.taux, reducedRateApplies: reduced.reductionApplicable }
}

describe('values of décret n° 2024-688 (8,5 %, 3 ceilings, 26 %)', () => {
  it('gives them from the first period of 2025, not the day before', () => {
    const h = (day: string) => { const r = health(day, 3_000_000_000n, PASS_2026); return [percentOf(r.tauxBase), decimalOf(r.nombreDePlafonds)] }
    expect(h('2025-01-01')).toEqual([8.5, 3])
    expect(h('2026-12-13')).toEqual([8.5, 3])
    expect(h('2024-12-31')).toEqual([7.2, 5])
    const csg = (day: string) => percentOf(csgBase(day, 3_000_000_000n, PASS_2026).tauxAbattement)
    expect([csg('2025-01-01'), csg('2026-12-13'), csg('2024-12-31')]).toEqual([26, 26, 0])
  })
})

describe('contribution base of the self-employed (CSS L131-6)', () => {
  const base = (day: string, amount: number, input: { rateSum?: number; profitSharing?: number } = {}) =>
    Css_l131_6.assietteCotisations({ ...on(day), montantIn: m(amount), sommeTauxIn: decimal(input.rateSum ?? 0), epargneSalarialeIn: m(input.profitSharing ?? 0), revenusRemplacementIn: 0n })
  it('2026: the CSG base, less profit sharing', () => {
    expect(cents(base('2026-06-30', 37_000, { profitSharing: 1_000 }).assiette)).toBe(eur(36_000))
  })
  it('2022: income less contributions computed with the sum of rates', () => {
    const r = base('2022-06-30', 50_000, { rateSum: 0.25 })
    expect([cents(r.cotisationsDeduites), cents(r.assiette)]).toEqual([eur(10_000), eur(40_000)])
  })
})

describe('CSG base on pay (CSS L136-2)', () => {
  const base = (gross: number, without = 0) => Css_l136_2.assietteContributionActivite({ ...on('2026-06-30'), revenuBrutIn: m(gross), revenuSansReductionIn: m(without), plafondIn: money(400_500) })
  it('1,75 % reduction on gross pay, none on employer prévoyance', () => {
    const r = base(5_000, 100)
    expect([cents(r.reduction), cents(r.assiette)]).toEqual([8_750, eur(5_012.5)])
  })
  it('no reduction above four ceilings', () => {
    const r = base(20_000)
    expect([cents(r.partReduite), cents(r.reduction)]).toEqual([eur(16_020), 28_035])
  })
})

describe('CSG rate (CSS L136-8)', () => {
  const N = Css_l136_8.NatureRevenu
  const rate = (day: string, nature: Css_l136_8.NatureRevenu) => decimalOf(Css_l136_8.tauxContribution({ ...on(day), natureIn: nature }).taux)
  it('9,2 % on activity income; dividends 9,2 % then 10,6 % from 2026', () => {
    expect(rate('2026-06-30', N.RevenuActivite(null))).toBeCloseTo(0.092, 12)
    expect(rate('2025-12-31', N.ProduitPlacement(null))).toBeCloseTo(0.092, 12)
    expect(rate('2026-01-01', N.ProduitPlacement(null))).toBeCloseTo(0.106, 12)
    expect(rate('2026-01-01', N.ProduitPlacementDuIV(null))).toBeCloseTo(0.092, 12)
  })
})

describe('contributions of the self-employed', () => {
  it('family allowance (D613-1): nil under 110 %, 3,10 % above 140 %', () => {
    const family = (base: number) => Css_d613_1.tauxAllocationsFamiliales({ ...on('2026-06-30'), revenuIn: m(base), plafondIn: money(PASS_2026) })
    const low = family(50_000)
    expect([cents(low.seuilBas), cents(low.seuilHaut), cents(low.cotisation)]).toEqual([eur(52_866), eur(67_284), 0])
    const high = family(70_000)
    expect(decimalOf(high.taux)).toBeCloseTo(0.031, 12)
    expect(cents(high.cotisation)).toBe(eur(2_170))
    expect(decimalOf(family(60_075).taux)).toBeCloseTo(0.0155, 12)
  })
  it('health (D621-1, D621-2), 2026', () => {
    const three = health('2026-06-30', money(3 * PASS_2026), PASS_2026)
    expect(decimalOf(three.rate)).toBeCloseTo(0.085, 12)
    expect(cents(three.cotisation)).toBe(eur(12_255.3))
    const above = health('2026-06-30', m(200_000), PASS_2026)
    expect([cents(above.seuil), cents(above.cotisation)]).toEqual([3 * PASS_2026, eur(15_883.6)])
    const low = health('2026-06-30', money(PASS_2026 / 5), PASS_2026)
    expect([decimalOf(low.rate), cents(low.cotisation), cents(low.assietteMinimale)]).toEqual([0, 0, 0])
    const forty = health('2026-06-30', m(19_224), PASS_2026)
    expect(decimalOf(forty.rate)).toBeCloseTo(0.015, 12)
    expect([forty.reducedRateApplies, cents(forty.cotisation)]).toEqual([true, eur(288.36)])
    const one = Css_d621_2.cotisationMaladieDuNonSalarie({ ...on('2026-06-30'), assietteIn: m(19_224), plafondIn: money(PASS_2026) })
    expect(cents(one.cotisation)).toBe(eur(288.36))
  })
  it('health, 2023: 0,5 % on the minimum base of 40 % of the ceiling', () => {
    const r = health('2023-06-30', m(10_000), PASS_2023)
    expect(decimalOf(r.tauxBase)).toBeCloseTo(0.072, 12)
    expect(decimalOf(r.rate)).toBeCloseTo(0.005, 12)
    expect([cents(r.assietteMinimale), cents(r.cotisation)]).toEqual([eur(17_596.8), 8_798])
  })
  const daily = (day: string, liberal: boolean, base: Money, ceiling = PASS_2026) =>
    Css_d621_3.cotisationIndemnitesJournalieres({ ...on(day), categorieIn: liberal ? Css_d621_3.Categorie.ProfessionLiberale(null) : Css_d621_3.Categorie.ArtisanCommercant(null), assietteIn: base, plafondIn: money(ceiling) })
  it('daily allowances (D621-3), 2026', () => {
    const r = daily('2026-06-30', false, m(30_000))
    expect(r.prevue).toBe(true)
    expect(decimalOf(r.taux)).toBeCloseTo(0.005, 12)
    expect(cents(r.cotisation)).toBe(eur(150))
    const min = daily('2026-06-30', false, 0n)
    expect([cents(min.assietteRetenue), cents(min.cotisation)]).toEqual([eur(19_224), eur(96.12)])
  })
  it('daily allowances (D621-3), liberal professions: 0,30 % until 2026, 0,40 % for periods from 2027', () => {
    expect(textInForce(Css_d621_3, '2026-12-31')?.version).toBe('Securitesocialed6213_2026_12_17')
    const y2026 = daily('2026-12-31', true, m(200_000))
    expect(decimalOf(y2026.taux)).toBeCloseTo(0.003, 12)
    expect(cents(y2026.cotisation)).toBe(eur(432.54))
    const y2027 = daily('2027-06-30', true, m(200_000))
    expect(decimalOf(y2027.taux)).toBeCloseTo(0.004, 12)
    expect([cents(y2027.assietteRetenue), cents(y2027.cotisation)]).toEqual([eur(144_180), eur(576.72)])
    expect(textInForce(Css_d621_3, '2027-06-30')?.text?.source).toBe('LEGIARTI000055271346')
    expect(decimalOf(daily('2027-06-30', false, m(30_000)).taux)).toBeCloseTo(0.005, 12)
  })
  it('basic pension (D633-2, D633-3)', () => {
    const pension = (day: string, base: Money, ceiling: number, smic: number, days = 365) => {
      const b = Css_d633_2.assietteRetraiteBase({ ...on(day), revenuIn: base, plafondIn: money(ceiling), smicHoraireIn: money(smic), joursAffiliationIn: integer(days) })
      return { base: b, ...Css_d633_3.cotisationRetraiteBase({ ...on(day), assiettePlafonneeIn: b.assiettePlafonnee, assietteTotaleIn: b.assietteTotale }) }
    }
    const r = pension('2026-06-30', m(60_000), PASS_2026, 1_202)
    expect([cents(r.cotisationPlafonnee), cents(r.cotisationTotale), cents(r.cotisation)]).toEqual([eur(8_242.29), eur(432), eur(8_674.29)])
    const one = Css_d633_3.cotisationRetraiteDeBase({ ...on('2026-06-30'), revenuIn: m(60_000), plafondIn: money(PASS_2026), smicHoraireIn: money(1_202), joursAffiliationIn: 365n })
    expect(cents(one.cotisation)).toBe(eur(8_674.29))
    const min = pension('2026-06-30', 0n, PASS_2026, 1_202)
    expect([cents(min.base.assietteMinimale), cents(min.cotisation)]).toEqual([eur(5_409), eur(927.64) + eur(38.94)])
    expect(cents(pension('2026-06-30', 0n, PASS_2026, 1_202, 89).cotisation)).toBe(0)
    expect(cents(pension('2023-06-30', 0n, PASS_2023, 1_127).base.assietteMinimale)).toBe(eur(5_059.08))
    const y2024 = pension('2024-12-31', m(40_000), 4_636_800, 1_165)
    expect(decimalOf(y2024.tauxTotal)).toBeCloseTo(0.006, 12)
    expect(cents(y2024.cotisation)).toBe(eur(7_100))
  })
  it('supplementary pension (D635-7)', () => {
    const pension = (day: string, base: Money, ceiling: number, firstBracket = ceiling) =>
      Css_d635_7.cotisationRetraiteComplementaire({ ...on(day), assietteIn: base, plafondPremiereTrancheIn: money(firstBracket), plafondIn: money(ceiling) })
    expect(cents(pension('2026-06-30', m(60_000), PASS_2026).cotisation)).toBe(eur(4_979.4))
    const big = pension('2026-06-30', m(30_000_000), PASS_2026)
    expect([cents(big.secondeTranche), cents(big.cotisation)]).toEqual([3 * PASS_2026, eur(17_013.24)])
    const y2024 = pension('2024-09-30', m(50_000), 4_636_800, eur(42_946))
    expect(decimalOf(y2024.tauxPremiereTranche)).toBeCloseTo(0.07, 12)
    expect(cents(y2024.cotisation)).toBe(eur(3_570.54))
  })
  it('disability and death (D632-1, D632-2)', () => {
    const disability = (base: Money) => {
      const b = Css_d632_1.assietteInvaliditeDeces({ ...on('2026-06-30'), revenuIn: base, plafondIn: money(PASS_2026) })
      return { base: b, ...Css_d632_2.cotisationInvaliditeDeces({ ...on('2026-06-30'), assietteIn: b.assiette }) }
    }
    const min = disability(0n)
    expect([cents(min.base.assiette), cents(min.cotisation)]).toEqual([eur(5_526.9), 7_185])
    expect(cents(disability(m(30_000_000)).cotisation)).toBe(eur(624.78))
  })
  it('training (code du travail L6331-48)', () => {
    const training = (craft: boolean, spouse = false) =>
      cents(Travail_l6331_48.contributionFormation({ ...on('2026-06-30'), categorieIn: craft ? Travail_l6331_48.Categorie.Artisan(null) : Travail_l6331_48.Categorie.AutreTravailleurIndependant(null), conjointCollaborateurIn: spouse, plafondIn: money(PASS_2026) }).contribution)
    expect(training(false)).toBe(eur(120.15))
    expect(training(false, true)).toBe(eur(163.4))
    expect(training(true)).toBe(13_937)
  })
  it('no rule before the first version held', () => {
    expect(textInForce(Css_d633_3, '2015-12-31')).toBeNull()
    expect(textInForce(Css_d613_1, '2017-12-31')).toBeNull()
  })
})

describe('income tax (CGI 83, 158, 197, 200 A)', () => {
  it('10 % deduction with its minimum and cap (CGI 83, 3°)', () => {
    const deduction = (day: string, pay: number) => Cgi_83.deductionForfaitaire({ ...on(day), revenuBrutIn: m(pay) })
    const r = deduction('2026-12-12', 40_000)
    expect([cents(r.deduction), cents(r.plafond), cents(r.plancher)]).toEqual([eur(4_000), eur(14_555), eur(509)])
    expect(cents(deduction('2026-12-12', 3_000).deduction)).toBe(eur(509))
    expect(cents(deduction('2026-12-12', 300).revenuNet)).toBe(0)
    expect(cents(deduction('2026-03-01', 200_000).deduction)).toBe(eur(14_426))
    expect(cents(deduction('2019-03-01', 200_000).deduction)).toBe(eur(12_305))
  })
  it('40 % abatement and 12,8 % flat rate on dividends (CGI 158, 200 A)', () => {
    expect(cents(Cgi_158.abattementDividendes({ ...on('2026-12-12'), dividendesIn: m(10_000) }).montantImposable)).toBe(eur(6_000))
    const flat = Cgi_200_a.impositionForfaitaire({ ...on('2026-12-12'), revenusBrutsIn: m(10_000) })
    expect(decimalOf(flat.taux)).toBeCloseTo(0.128, 12)
    expect([cents(flat.impot), flat.optionBaremeIrrevocable]).toEqual([eur(1_280), false])
    expect(Cgi_200_a.impositionForfaitaire({ ...on('2026-02-20'), revenusBrutsIn: m(10_000) }).optionBaremeIrrevocable).toBe(true)
  })
  const tax = (day: string, income: number, parts: number, joint: boolean) =>
    Cgi_197.impotBareme({ ...on(day), revenuImposableIn: m(income), nombrePartsIn: decimal(parts), impositionCommuneIn: joint })
  it('scale of the income of 2025 (CGI 197)', () => {
    const single = tax('2026-06-30', 30_000, 1, false)
    expect(cents(single.impot)).toBe(eur(2_103.99))
    expect(decimalOf(single.tauxMarginal)).toBeCloseTo(0.3, 12)
    const couple = tax('2026-06-30', 40_000, 2, true)
    expect([cents(couple.impotBrut), cents(couple.decote), cents(couple.impot)]).toEqual([eur(1_848), eur(646.78), eur(1_201.22)])
    const family = tax('2026-06-30', 150_000, 3, true)
    expect([family.plafonnementApplique, cents(family.impot)]).toEqual([true, eur(27_593.98)])
    expect(cents(tax('2026-06-30', 30_000_000, 1, false).impot)).toBe(eur(13_476_523.84))
  })
  it('earlier scales, and the décote of three quarters until 2020', () => {
    expect(cents(tax('2025-06-30', 30_000, 1, false).impot)).toBe(eur(2_165.48))
    const y2019 = tax('2019-03-01', 20_000, 1, false)
    expect([cents(y2019.decote), cents(y2019.impot)]).toEqual([eur(142.22), eur(1_262.82)])
  })
  it('has no rule before 2018-12-31', () => {
    expect(textInForce(Cgi_197, '2018-12-30')).toBeNull()
  })
})

describe('quotient familial (CGI 194)', () => {
  const S = Cgi_194.SituationFamille
  const parts = (situation: Cgi_194.SituationFamille, mainChildren: number, alternating = 0, livesAlone = false, day = '2026-06-30') =>
    Cgi_194.quotientFamilial({ ...on(day), situationIn: situation, enfantsChargePrincipaleIn: integer(mainChildren), enfantsResidenceAlterneeIn: integer(alternating), vitSeulIn: livesAlone })
  it('counts the parts of the table of CGI 194, I', () => {
    expect(decimalOf(parts(S.Marie(null), 2).parts)).toBe(3)
    expect(decimalOf(parts(S.Marie(null), 3).parts)).toBe(4)
    expect(decimalOf(parts(S.Celibataire(null), 0).parts)).toBe(1)
    expect(decimalOf(parts(S.Veuf(null), 1).parts)).toBe(2.5)
  })
  it('adds the increases for alternating residence and for a single parent living alone', () => {
    const r = parts(S.Celibataire(null), 1, 2, true)
    expect([r.partsTableau, r.majorationResidenceAlternee, r.majorationParentSeul, r.parts].map(decimalOf)).toEqual([1.5, 0.75, 0.5, 2.75])
  })
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_194, '2017-12-31')).toBeNull()
  })
})

describe('rounding of direct taxes (CGI 1657, 1)', () => {
  it('rounds to the nearest euro, half a euro counted as one', () => {
    const round = (amount: number) => cents(Cgi_1657.arrondiCotisation({ ...on('2026-06-30'), montantIn: money(amount) }).montantArrondi)
    expect(round(1_234_550)).toBe(1_234_600)
    expect(round(1_234_549)).toBe(1_234_500)
    expect(round(2 ** 33 + 50)).toBe(2 ** 33 + 100 - (2 ** 33 % 100))
    expect(textInForce(Cgi_1657, '2022-12-31')).toBeNull()
  })
})
