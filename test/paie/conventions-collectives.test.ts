import { describe, expect, it } from 'vitest'
import * as Idcc1486Notice1987 from '../../src/modules/Idcc1486_ccn_1987_15.js'
import * as Idcc1486Notice from '../../src/modules/Idcc1486_ccn_4_2.js'
import * as Idcc1486Indemnity from '../../src/modules/Idcc1486_ccn_4_5.js'
import * as Idcc1486Missions from '../../src/modules/Idcc1486_duree_travail_3_1.js'
import * as Idcc1486ForfaitJours from '../../src/modules/Idcc1486_duree_travail_4_4.js'
import * as Etam from '../../src/modules/Idcc1486_salaires_etam.js'
import * as Ic from '../../src/modules/Idcc1486_salaires_ingenieurs_et_cadres.js'
import * as Hcr from '../../src/modules/Idcc1979_salaires_grille.js'
import * as Alim from '../../src/modules/Idcc2216_salaires_grille.js'
import * as Travail_l3242_1 from '../../src/modules/Travail_l3242_1.js'
import { cents, date, decimalOf, integer, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

/** Monthly minimum of the IDCC 1486 grids (ETAM, or ingénieurs et cadres) for a coefficient. */
const etam = (day: string, coefficient: number, pay = 0) => Etam.salaireMinimal({ ...on(day), coefficientIn: integer(coefficient), remunerationIn: money(pay) })
const ic = (day: string, coefficient: number, pay = 0) => Ic.salaireMinimal({ ...on(day), coefficientIn: integer(coefficient), remunerationIn: money(pay) })

describe('minimum wages of IDCC 1486 (Syntec)', () => {
  it('gives the ETAM grid of each salary agreement from its date of effect', () => {
    expect(etam('2022-07-31', 240).applicable).toBe(false)
    expect(cents(etam('2022-08-01', 230).salaireMinimal)).toBe(163_500)
    expect(cents(etam('2022-12-31', 240).salaireMinimal)).toBe(164_300)
    expect(cents(etam('2023-01-01', 240).salaireMinimal)).toBe(171_500)
    expect(cents(etam('2024-12-31', 500).salaireMinimal)).toBe(241_500)
    const r = etam('2025-01-01', 500)
    expect([r.applicable, r.classificationConnue, cents(r.salaireMinimal)]).toEqual([true, true, 249_000])
    const v = textInForce(Etam, '2025-01-01')
    expect(v?.version).toBe('Idcc1486salaires2025_01_01')
    expect(v?.text?.source).toBe('KALIARTI000050228718')
  })
  it('refuses a coefficient removed from the grid', () => {
    expect(etam('2023-01-01', 230).classificationConnue).toBe(false)
  })
  it('gives the IC grid, the two coefficients of position 2.1 apart', () => {
    expect(cents(ic('2024-06-01', 105).salaireMinimal)).toBe(224_100)
    expect(cents(ic('2024-06-01', 115).salaireMinimal)).toBe(245_400)
    expect(cents(ic('2026-12-19', 270).salaireMinimal)).toBe(575_500)
  })
  it('gives the minimum of ETAM 240 on 2026-12-19, next to the SMIC of the day (Code du travail art. L3242-1)', () => {
    expect(cents(etam('2026-12-19', 240).salaireMinimal)).toBe(181_500)
    const smic = Travail_l3242_1.salaireMinimumDuJour({ ...on('2026-12-19'), mayotteIn: false })
    expect([smic.applicable, smic.mensuelConnu]).toEqual([true, true])
    expect(cents(smic.montantMensuel)).toBeGreaterThan(0)
  })
  it('checks a pay, amounts above 2^31 cents included', () => {
    const low = ic('2025-03-01', 95, 213_000)
    expect([low.conforme, cents(low.insuffisance)]).toEqual([false, 500])
    const big = ic('2025-03-01', 95, 2_147_483_648)
    expect([big.conforme, cents(big.insuffisance)]).toEqual([true, 0])
  })
})

describe('minimum wages of IDCC 1979 (HCR) and 2216 (commerce alimentaire)', () => {
  const hcr = (day: string, level: number, echelon: number, pay = 0) => Hcr.salaireMinimal({ ...on(day), niveauIn: integer(level), echelonIn: integer(echelon), remunerationIn: money(pay) })
  const alim = (day: string, level: number, welcomePeriod = false) => Alim.salaireMinimal({ ...on(day), niveauIn: integer(level), periodeDAccueilIn: welcomePeriod, remunerationIn: 0n })
  it('gives the HCR hourly grid by niveau and échelon', () => {
    expect(hcr('2022-03-31', 1, 1).applicable).toBe(false)
    expect(cents(hcr('2022-04-01', 1, 1).salaireMinimal)).toBe(1_101)
    expect(cents(hcr('2023-10-01', 5, 3).salaireMinimal)).toBe(2_781)
    const r = hcr('2024-12-01', 2, 2, 1_254)
    expect([cents(r.salaireMinimal), r.conforme, cents(r.insuffisance)]).toEqual([1_255, false, 1])
    expect(hcr('2024-12-01', 6, 1).classificationConnue).toBe(false)
  })
  it('gives the 2216 grid, période d’accueil apart', () => {
    expect(alim('2022-08-31', 1, true).applicable).toBe(false)
    const a = alim('2022-09-01', 1, true)
    expect([cents(a.salaireMinimal), cents(a.salaireMensuel), cents(a.salaireAnnuelGaranti)]).toEqual([168_487, 160_467, 2_190_300])
    expect(decimalOf(a.tauxHoraire) * 100).toBeCloseTo(1_058, 6)
    const b = alim('2026-08-01', 5)
    expect(decimalOf(b.tauxHoraire) * 100).toBeCloseTo(1_360.8, 6)
    expect(cents(b.salaireMinimal)).toBe(216_703)
    expect(textInForce(Alim, '2026-07-31')?.version).toBe('Idcc2216salaires2025_08_01')
  })
  it('sets no minimum at niveau 9 (hors grille)', () => {
    expect(alim('2026-08-01', 9).horsGrille).toBe(true)
  })
})

describe('notice period of IDCC 1486 (convention de 1987, art. 15; convention mise à jour, art. 4.2)', () => {
  const notice = (day: string, cadre: boolean, coefficient: number, seniorityMonths: number, noNotice = false) =>
    Idcc1486Notice.dureeDuPreavisDuJour({
      ...on(day),
      categorieIn: cadre ? Idcc1486Notice.Categorie.IngenieurOuCadre(null) : Idcc1486Notice.Categorie.Etam(null),
      coefficientIn: integer(coefficient),
      ancienneteMoisIn: integer(seniorityMonths),
      sansPreavisIn: noNotice,
    })
  it('follows the 1987 convention, then the convention of 2021', () => {
    const before = notice('2023-04-30', false, 240, 24)
    expect([before.article.tag, Number(before.dureeMois)]).toEqual(['Article15Convention1987', 2])
    expect(textInForce(Idcc1486Notice1987, '2023-04-30')?.version).toBe('Idcc1486ccn1987_1991_07_05')
    const after = notice('2023-05-01', false, 240, 23)
    expect([after.article.tag, Number(after.dureeMois)]).toEqual(['Article4_2', 1])
    expect(textInForce(Idcc1486Notice, '2023-05-01')?.version).toBe('Idcc1486ccn2023_05_01')
    expect(Number(notice('2026-12-19', false, 400, 1).dureeMois)).toBe(2)
    expect(Number(notice('2026-12-19', true, 95, 1).dureeMois)).toBe(3)
    const grave = notice('2026-12-19', true, 95, 60, true)
    expect([grave.preavisDu, Number(grave.dureeMois)]).toEqual([false, 0])
  })
  it('is not held before 5 July 1991', () => {
    expect(notice('1991-07-04', true, 95, 1).applicable).toBe(false)
  })
})

describe('dismissal indemnity of IDCC 1486 (convention de 1987, arts. 18 and 19; convention mise à jour, art. 4.5)', () => {
  const indemnity = (day: string, input: { cadre: boolean; seniorityMonths: number; fullYears: number; last12: number; last3?: number }) =>
    Idcc1486Indemnity.indemniteDuJour({
      ...on(day),
      categorieIn: input.cadre ? Idcc1486Indemnity.Categorie.IngenieurOuCadre(null) : Idcc1486Indemnity.Categorie.Etam(null),
      ancienneteMoisIn: integer(input.seniorityMonths),
      anneesPleinesIn: integer(input.fullYears),
      moisCompletsIn: 0n,
      remunerationDouzeMoisIn: money(input.last12),
      nombreDeMoisIn: 12n,
      remunerationTroisMoisIn: money(input.last3 ?? Math.round(input.last12 / 4)),
      fauteGraveOuLourdeIn: false,
      emploiEquivalentProcureIn: false,
    })
  const amounts = (r: Idcc1486Indemnity.IndemniteDuJour) => [cents(r.indemniteConventionnelle), cents(r.indemniteLegale), cents(r.indemnite)]
  it('pays the higher of the conventional and legal indemnities (art. 4.5)', () => {
    const r = indemnity('2026-12-19', { cadre: true, seniorityMonths: 24, fullYears: 2, last12: 6_000_000 })
    expect(r.article.tag).toBe('Article4_5')
    expect(decimalOf(r.moisDeRemuneration)).toBeCloseTo(2 / 3)
    expect(amounts(r)).toEqual([333_333, 250_000, 333_333])
    // The legal reference takes the last 3 months when higher (R1234-4).
    const l = indemnity('2026-12-19', { cadre: false, seniorityMonths: 60, fullYears: 5, last12: 3_600_000, last3: 1_080_000 })
    expect(amounts(l)).toEqual([375_000, 450_000, 450_000])
  })
  it('follows arts. 18 and 19 of 1987 before 1 May 2023', () => {
    const r = indemnity('2023-04-30', { cadre: true, seniorityMonths: 36, fullYears: 3, last12: 6_000_000 })
    expect(r.article.tag).toBe('Article19Convention1987')
    expect(amounts(r)).toEqual([500_000, 375_000, 500_000])
    // Under 2 years, only the legal indemnity.
    const y = indemnity('2023-04-30', { cadre: true, seniorityMonths: 12, fullYears: 1, last12: 6_000_000 })
    expect(amounts(y)).toEqual([0, 125_000, 125_000])
    expect(y.due).toBe(true)
  })
  it('handles amounts above 2^31 cents', () => {
    const r = indemnity('2026-12-19', { cadre: true, seniorityMonths: 36, fullYears: 3, last12: 30_000_000_000 })
    expect([cents(r.indemniteConventionnelle), cents(r.indemnite)]).toEqual([2_500_000_000, 2_500_000_000])
  })
  it('is not held before 25 January 1996', () => {
    expect(indemnity('1996-01-24', { cadre: true, seniorityMonths: 36, fullYears: 3, last12: 1 }).applicable).toBe(false)
  })
})

describe('pay floors of the working-time arrangements of IDCC 1486 (accord du 22 juin 1999, chap. II, arts. 3 and 4.4)', () => {
  it('gives the forfait jours floor, 122 % at position 2.3 from 1 July 2024', () => {
    const floor = (day: string) => Idcc1486ForfaitJours.plancherForfaitJours({ ...on(day), salaireMinimalMensuelIn: ic(day, 150).salaireMinimal, position2_3In: true, remunerationAnnuelleIn: money(4_609_440) })
    const before = floor('2024-06-30')
    expect([decimalOf(before.taux), cents(before.plancher), before.conforme]).toEqual([1.2, 4_609_440, true])
    const after = floor('2024-07-01')
    expect([decimalOf(after.taux), cents(after.plancher), after.conforme]).toEqual([1.22, 4_686_264, false])
  })
  it('gives the réalisation de missions floor, with the plafond de la sécurité sociale', () => {
    const minimum = ic('2026-12-19', 115)
    expect(cents(minimum.salaireMinimal)).toBe(253_000)
    const r = Idcc1486Missions.plancherDuJour({ ...on('2026-12-19'), salaireMinimalMensuelIn: minimum.salaireMinimal, remunerationAnnuelleIn: money(2_147_483_648) })
    expect(r.applicable).toBe(true)
    expect(cents(r.plafondAnnuelSecuriteSociale)).toBe(4_806_000)
    expect(cents(r.plancherConventionnel)).toBe(Math.round(253_000 * 12 * 1.15))
    expect(cents(r.plancher)).toBe(Math.max(Math.round(253_000 * 12 * 1.15), 4_806_000))
    expect(r.conforme).toBe(true)
  })
  it('has no floor for a coefficient out of the grid', () => {
    expect(ic('2026-12-19', 999).classificationConnue).toBe(false)
  })
})
