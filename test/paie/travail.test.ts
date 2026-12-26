import { describe, expect, it } from 'vitest'
import * as Travail_d3121_24 from '../../src/modules/Travail_d3121_24.js'
import * as Travail_d3231_3 from '../../src/modules/Travail_d3231_3.js'
import * as Travail_d3231_5 from '../../src/modules/Travail_d3231_5.js'
import * as Travail_d3231_6 from '../../src/modules/Travail_d3231_6.js'
import * as Travail_d6222_26 from '../../src/modules/Travail_d6222_26.js'
import * as Travail_d6325_15 from '../../src/modules/Travail_d6325_15.js'
import * as Travail_l1234_9 from '../../src/modules/Travail_l1234_9.js'
import * as Travail_l1237_13 from '../../src/modules/Travail_l1237_13.js'
import * as Travail_l1243_8 from '../../src/modules/Travail_l1243_8.js'
import * as Travail_l1251_32 from '../../src/modules/Travail_l1251_32.js'
import * as Travail_l3121_27 from '../../src/modules/Travail_l3121_27.js'
import * as Travail_l3121_28 from '../../src/modules/Travail_l3121_28.js'
import * as Travail_l3121_30 from '../../src/modules/Travail_l3121_30.js'
import * as Travail_l3121_33 from '../../src/modules/Travail_l3121_33.js'
import * as Travail_l3121_36 from '../../src/modules/Travail_l3121_36.js'
import * as Travail_l3121_38 from '../../src/modules/Travail_l3121_38.js'
import * as Travail_l3121_41 from '../../src/modules/Travail_l3121_41.js'
import * as Travail_l3123_21 from '../../src/modules/Travail_l3123_21.js'
import * as Travail_l3123_29 from '../../src/modules/Travail_l3123_29.js'
import * as Travail_l3141_24 from '../../src/modules/Travail_l3141_24.js'
import * as Travail_l3141_3 from '../../src/modules/Travail_l3141_3.js'
import * as Travail_l3141_5_1 from '../../src/modules/Travail_l3141_5_1.js'
import * as Travail_l3242_1 from '../../src/modules/Travail_l3242_1.js'
import * as Travail_r1234_2 from '../../src/modules/Travail_r1234_2.js'
import * as Travail_r1234_4 from '../../src/modules/Travail_r1234_4.js'
import * as Travail_r3252_2 from '../../src/modules/Travail_r3252_2.js'
import * as Travail_r3252_3 from '../../src/modules/Travail_r3252_3.js'
import * as Travail_r3252_5 from '../../src/modules/Travail_r3252_5.js'
import * as Travail_r6352_23 from '../../src/modules/Travail_r6352_23.js'
import { CatalaError, cents, date, decimal, decimalOf, int, integer, isoDate, money, textInForce } from '../../src/valeurs.js'

const TODAY = '2026-12-12'
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const zero = decimal(0)

describe('working time', () => {
  it('is 35 hours a week (L3121-27), 151.67 a month (L3242-1), 1 607 a year (L3121-41)', () => {
    expect(decimalOf(Travail_l3121_27.dureeLegale(on(TODAY)).heuresParSemaine)).toBe(35)
    expect(decimalOf(Travail_l3242_1.mensualisation({ ...on(TODAY), remunerationHoraireIn: money(0) }).heuresMensuelles)).toBeCloseTo(151.6667, 4)
    expect(decimalOf(Travail_l3121_41.heuresSupplementairesPeriode({ ...on(TODAY), periodeAnnuelleIn: true, semainesIn: zero, heuresAccompliesIn: zero }).seuil)).toBe(1607)
    expect(textInForce(Travail_l3121_27, TODAY)?.text?.source).toBe('LEGIARTI000033020376')
  })
  it('has no rule before the 2016 wording of L3121-27', () => {
    expect(textInForce(Travail_l3121_27, '2016-08-09')).toBeNull()
  })
  it('gives the monthly SMIC published by decree from the hourly SMIC (L3242-1)', () => {
    const monthly = (day: string, hourlyCents: number) => cents(Travail_l3242_1.mensualisation({ ...on(day), remunerationHoraireIn: money(hourlyCents) }).remunerationMensuelle)
    expect(monthly('2025-06-30', 1_188)).toBe(180_180)
    expect(monthly('2024-06-30', 1_165)).toBe(176_692)
    expect(monthly(TODAY, 30_000_000)).toBe(4_550_000_000)
  })
})

describe('overtime', () => {
  it('counts weekly hours beyond 35 or the equivalent duration (L3121-28)', () => {
    const week = (hours: number, equivalentHours?: number) =>
      Travail_l3121_28.heuresSupplementairesSemaine({ ...on(TODAY), heuresAccompliesIn: decimal(hours), regimeEquivalenceIn: equivalentHours !== undefined, dureeEquivalenteIn: decimal(equivalentHours ?? 0) })
    const r = week(39)
    expect([decimalOf(r.seuil), decimalOf(r.heuresSupplementaires)]).toEqual([35, 4])
    expect(decimalOf(week(35).heuresSupplementaires)).toBe(0)
    expect(decimalOf(week(41.5, 39).heuresSupplementaires)).toBe(2.5)
  })
  it('counts hours beyond 1 607 over a year, or a 35-hour average over weeks (L3121-41)', () => {
    const period = (hours: number, weeks: number | null) =>
      Travail_l3121_41.heuresSupplementairesPeriode({ ...on(TODAY), periodeAnnuelleIn: weeks === null, semainesIn: decimal(weeks ?? 0), heuresAccompliesIn: decimal(hours) })
    const year = period(1_650, null)
    expect([decimalOf(year.seuil), decimalOf(year.heuresSupplementaires)]).toEqual([1607, 43])
    const weeks = period(146, 4)
    expect([decimalOf(weeks.seuil), decimalOf(weeks.heuresSupplementaires)]).toEqual([140, 6])
  })
  it('pays 25 % on the first eight hours and 50 % after (L3121-36)', () => {
    const premium = (hours: number, rateCents: number) => Travail_l3121_36.majorationLegale({ ...on(TODAY), heuresSupplementairesIn: decimal(hours), tauxHoraireIn: money(rateCents) })
    const a = premium(4, 1_202)
    expect([decimalOf(a.heuresA25), decimalOf(a.heuresA50), cents(a.salaireDeBase), cents(a.majoration), cents(a.total)]).toEqual([4, 0, 4_808, 1_202, 6_010])
    const b = premium(8, 2_000)
    expect([decimalOf(b.heuresA50), cents(b.majoration)]).toEqual([0, 4_000])
    const c = premium(10, 2_000)
    expect([decimalOf(c.heuresA25), decimalOf(c.heuresA50), cents(c.majoration), cents(c.total)]).toEqual([8, 2, 6_000, 26_000])
  })
  it('handles amounts above 2^31 cents (L3121-36)', () => {
    expect(cents(Travail_l3121_36.majorationLegale({ ...on(TODAY), heuresSupplementairesIn: decimal(10), tauxHoraireIn: money(2 ** 31) }).majoration)).toBe(3 * 2 ** 31)
  })
  it('checks the floors of an agreement, by version (L3121-33, I)', () => {
    const floors = (day: string, rate: number, headcount: number) => Travail_l3121_33.planchersConventionnels({ ...on(day), tauxMajorationAccordIn: decimal(rate), effectifIn: integer(headcount) })
    const r = floors('2019-06-30', 0.1, 20)
    expect([decimalOf(r.tauxMajorationMinimal), r.tauxMajorationConforme, decimalOf(r.tauxReposMinimal)]).toEqual([0.1, true, 0.5])
    expect(textInForce(Travail_l3121_33, '2019-06-30')).toMatchObject({ version: 'Travaill312133_2018_01_01', text: { source: 'LEGIARTI000035653042' } })
    const now = floors(TODAY, 0.09, 21)
    expect([now.tauxMajorationConforme, decimalOf(now.tauxReposMinimal)]).toEqual([false, 1])
    expect(textInForce(Travail_l3121_33, TODAY)?.text?.source).toBe('LEGIARTI000038610166')
  })
  it('gives the 220-hour quota (D3121-24), its use (L3121-30) and the rest above it (L3121-38)', () => {
    const quota = Travail_d3121_24.contingentAnnuel({ ...on(TODAY), forfaitAnnuelEnHeuresIn: false })
    expect([quota.applicable, decimalOf(quota.heures)]).toEqual([true, 220])
    expect(Travail_d3121_24.contingentAnnuel({ ...on(TODAY), forfaitAnnuelEnHeuresIn: true }).applicable).toBe(false)
    const use = Travail_l3121_30.imputationContingent({ ...on(TODAY), heuresSupplementairesIn: decimal(250), heuresReposEquivalentIn: decimal(10), heuresTravauxUrgentsIn: decimal(5), contingentIn: decimal(220) })
    expect([decimalOf(use.heuresImputees), decimalOf(use.heuresAuDelaDuContingent)]).toEqual([235, 15])
    const rest = (day: string, headcount: number) => Travail_l3121_38.contrepartieObligatoire({ ...on(day), heuresAuDelaDuContingentIn: decimal(15), effectifIn: integer(headcount) })
    const small = rest(TODAY, 20)
    expect([decimalOf(small.taux), decimalOf(small.heuresDeRepos)]).toEqual([0.5, 7.5])
    expect(decimalOf(rest('2019-06-30', 21).heuresDeRepos)).toBe(15)
    expect(textInForce(Travail_l3121_38, '2019-06-30')?.text?.source).toBe('LEGIARTI000033020334')
  })
})

describe('part time', () => {
  it('pays 10 % up to a tenth of the contract and 25 % up to a third (L3123-29)', () => {
    const premium = (contract: number, complementary: number, rateCents: number) =>
      Travail_l3123_29.majorationHeuresComplementaires({ ...on(TODAY), heuresContratIn: decimal(contract), heuresComplementairesIn: decimal(complementary), tauxHoraireIn: money(rateCents) })
    const a = premium(20, 2, 1_500)
    expect([decimalOf(a.heuresA10), decimalOf(a.heuresA25), cents(a.majoration)]).toEqual([2, 0, 300])
    const r = premium(24, 10, 2_000)
    expect(decimalOf(r.heuresA10)).toBeCloseTo(2.4)
    expect(decimalOf(r.heuresA25)).toBeCloseTo(5.6)
    expect(decimalOf(r.heuresAuDelaDuTiers)).toBe(2)
    expect(cents(r.majoration)).toBe(3_280)
  })
  it('checks the 10 % floor of an agreement (L3123-21)', () => {
    const floor = (rate: number) => Travail_l3123_21.plancherConventionnel({ ...on(TODAY), tauxMajorationAccordIn: decimal(rate) }).conforme
    expect(floor(0.1)).toBe(true)
    expect(floor(0.08)).toBe(false)
  })
})

describe('SMIC', () => {
  it('abates 20 % before 17 and 10 % at 17, not with six months of practice (D3231-3)', () => {
    const young = (age: number, practice: boolean) => Travail_d3231_3.smicJeuneTravailleur({ ...on(TODAY), ageIn: integer(age), sixMoisDePratiqueIn: practice, smicIn: money(1_202) })
    const at16 = young(16, false)
    expect([decimalOf(at16.abattement), cents(at16.smicApplicable)]).toEqual([0.2, 962])
    const at17 = young(17, false)
    expect([decimalOf(at17.abattement), cents(at17.smicApplicable)]).toEqual([0.1, 1_082])
    expect(cents(young(16, true).smicApplicable)).toBe(1_202)
    expect(cents(young(18, false).smicApplicable)).toBe(1_202)
  })
  it('compares the hourly pay without refunds, overtime premiums and transport (D3231-6)', () => {
    const r = Travail_d3231_6.salaireHoraireCompare({
      ...on(TODAY),
      remunerationIn: money(200_000),
      remboursementsDeFraisIn: money(5_000),
      majorationsHeuresSupplementairesIn: money(3_000),
      primeDeTransportIn: money(2_000),
      heuresTravailEffectifIn: decimal(160),
    })
    expect([cents(r.remunerationRetenue), cents(r.salaireHoraire)]).toEqual([190_000, 1_188])
    const none = money(0)
    expect(() =>
      Travail_d3231_6.salaireHoraireCompare({ ...on(TODAY), remunerationIn: money(200_000), remboursementsDeFraisIn: none, majorationsHeuresSupplementairesIn: none, primeDeTransportIn: none, heuresTravailEffectifIn: zero }),
    ).toThrow(CatalaError)
  })
  it('tops up to the SMIC from 18 (D3231-5)', () => {
    const topUp = (age: number, hourlyCents: number, hours: number) =>
      Travail_d3231_5.complementSmic({ ...on(TODAY), ageIn: integer(age), salaireHoraireIn: money(hourlyCents), smicHoraireIn: money(1_202), heuresTravailEffectifIn: decimal(hours) })
    const a = topUp(30, 1_188, 151.67)
    expect([a.concerne, cents(a.complementHoraire), cents(a.complement)]).toEqual([true, 14, 2_123])
    expect(cents(topUp(18, 1_202, 151.67).complement)).toBe(0)
    const minor = topUp(17, 1_000, 100)
    expect([minor.concerne, cents(minor.complement)]).toEqual([false, 0])
  })
})

describe('apprentices and professionalisation', () => {
  const apprentice = (day: string, age: number, year: number, smicCents: number, conventionalCents = 0) =>
    Travail_d6222_26.salaireApprenti({ ...on(day), ageIn: integer(age), anneeExecutionIn: integer(year), smicIn: money(smicCents), salaireMinimumConventionnelIn: money(conventionalCents) })
  it('pays an apprentice a share of the SMIC by age and year (D6222-26, D6222-27)', () => {
    const rates: [number, number, number][] = [
      [15, 1, 0.27], [16, 1, 0.27], [17, 2, 0.39], [17, 3, 0.55],
      [18, 1, 0.43], [19, 2, 0.51], [20, 3, 0.67],
      [21, 1, 0.53], [23, 2, 0.61], [25, 3, 0.78],
      [26, 1, 1], [40, 3, 1],
    ]
    for (const [age, year, rate] of rates) expect(decimalOf(apprentice(TODAY, age, year, 100_000).pourcentage)).toBe(rate)
    const young = apprentice(TODAY, 16, 1, 182_303, 200_000)
    expect([cents(young.base), cents(young.salaireMinimum)]).toEqual([182_303, 49_222])
    const adult = apprentice(TODAY, 21, 1, 182_303, 200_000)
    expect([cents(adult.base), cents(adult.salaireMinimum)]).toEqual([200_000, 106_000])
  })
  it('has no apprentice rule before 2019 and gives no rate for a fourth year (D6222-26)', () => {
    expect(textInForce(Travail_d6222_26, '2018-12-31')).toBeNull()
    expect(() => apprentice(TODAY, 18, 4, 100_000)).toThrow(CatalaError)
  })
  it('pays a professionalisation contract 55, 65, 70 or 80 % of the SMIC (D6325-15)', () => {
    const pay = (age: number, bac: boolean, smicCents = 100_000) =>
      cents(Travail_d6325_15.salaireProfessionnalisation({ ...on(TODAY), ageIn: integer(age), qualificationBacProfessionnelIn: bac, smicIn: money(smicCents) }).salaireMinimum)
    expect([pay(20, false), pay(20, true), pay(21, false), pay(25, true)]).toEqual([55_000, 65_000, 70_000, 80_000])
    expect(pay(20, false, 182_303)).toBe(100_267)
    expect(() => pay(26, false)).toThrow(CatalaError)
  })
})

describe('paid leave', () => {
  const accrual = (day: string, monthsWorked: number, sickLeaveMonths = 0) => {
    const sickDays = textInForce(Travail_l3141_5_1, day) === null ? zero : Travail_l3141_5_1.congeMaladieNonProfessionnelle({ ...on(day), moisArretIn: decimal(sickLeaveMonths) }).joursOuvrables
    const r = Travail_l3141_3.congeAcquis({ ...on(day), moisTravailEffectifIn: decimal(monthsWorked), joursMaladieNonProfessionnelleIn: sickDays })
    return { days: decimalOf(r.joursOuvrables), sickLeaveDays: decimalOf(sickDays) }
  }
  it('earns 2.5 days a month, 30 at most (L3141-3)', () => {
    expect(accrual(TODAY, 7).days).toBe(17.5)
    expect(accrual(TODAY, 12).days).toBe(30)
  })
  it('earns 2 days a month of sick leave since 24 April 2024, 24 at most (L3141-5-1)', () => {
    expect(accrual(TODAY, 9, 3)).toEqual({ days: 28.5, sickLeaveDays: 6 })
    expect(textInForce(Travail_l3141_5_1, TODAY)?.text?.source).toBe('LEGIARTI000049459068')
    expect(accrual(TODAY, 0, 12)).toEqual({ days: 24, sickLeaveDays: 24 })
    expect(textInForce(Travail_l3141_5_1, '2024-04-23')).toBeNull()
    expect(accrual('2024-04-23', 9, 3)).toEqual({ days: 22.5, sickLeaveDays: 0 })
  })
  const indemnity = (day: string, i: { referencePayCents: number; sickLeavePayCents?: number; daysOwed: number; legalDays?: number; daysTaken: number; maintainedPayCents: number }) =>
    Travail_l3141_24.indemniteConge({
      ...on(day),
      remunerationBruteIn: money(i.referencePayCents),
      remunerationMaladieNonProfessionnelleIn: money(i.sickLeavePayCents ?? 0),
      joursDusIn: decimal(i.daysOwed),
      joursLegauxIn: decimal(i.legalDays ?? i.daysOwed),
      joursPrisIn: decimal(i.daysTaken),
      maintienDeSalaireIn: money(i.maintainedPayCents),
    })
  it('pays the higher of the tenth and the maintained pay (L3141-24)', () => {
    const a = indemnity(TODAY, { referencePayCents: 3_000_000, daysOwed: 30, daysTaken: 12, maintainedPayCents: 115_000 })
    expect([cents(a.dixieme), cents(a.indemnite), a.maintienRetenu]).toEqual([120_000, 120_000, false])
    const b = indemnity(TODAY, { referencePayCents: 3_000_000, daysOwed: 30, daysTaken: 12, maintainedPayCents: 125_000 })
    expect([cents(b.indemnite), b.maintienRetenu]).toEqual([125_000, true])
    expect(cents(indemnity(TODAY, { referencePayCents: 3_000_000, daysOwed: 36, legalDays: 30, daysTaken: 36, maintainedPayCents: 0 }).indemnite)).toBe(360_000)
  })
  it('counts sick-leave pay for 80 % since 24 April 2024 only (L3141-24)', () => {
    const input = { referencePayCents: 2_400_000, sickLeavePayCents: 600_000, daysOwed: 28, daysTaken: 28, maintainedPayCents: 0 }
    const after = indemnity('2024-04-24', input)
    expect([cents(after.base), cents(after.indemnite)]).toEqual([2_880_000, 288_000])
    expect(textInForce(Travail_l3141_24, '2024-04-24')).toMatchObject({ version: 'Travaill314124_2024_04_24', text: { source: 'LEGIARTI000049461568' } })
    const before = indemnity('2024-04-23', input)
    expect([cents(before.base), cents(before.indemnite)]).toEqual([2_400_000, 240_000])
  })
})

describe('dismissal', () => {
  it('needs a CDI, 8 months and no faute grave (L1234-9)', () => {
    const entitled = (permanent: boolean, months: number, misconduct: boolean) =>
      Travail_l1234_9.droitIndemnite({ ...on(TODAY), contratADureeIndetermineeIn: permanent, moisAncienneteIn: integer(months), fauteGraveIn: misconduct })
    const ok = entitled(true, 8, false)
    expect([ok.droit, int(ok.ancienneteMinimaleMois)]).toEqual([true, 8])
    expect(entitled(true, 7, false).droit).toBe(false)
    expect(entitled(true, 8, true).droit).toBe(false)
    expect(entitled(false, 8, false).droit).toBe(false)
  })
  it('takes the better of the 12-month average and the third of 3 months (R1234-4)', () => {
    const reference = (twelveCents: number, threeCents: number, months = 12) =>
      Travail_r1234_4.salaireDeReference({ ...on(TODAY), remunerationDouzeMoisIn: money(twelveCents), nombreDeMoisIn: integer(months), remunerationTroisMoisIn: money(threeCents) })
    const r = reference(3_600_000, 960_000)
    expect([cents(r.moyenneDouzeMois), cents(r.tiersTroisMois), cents(r.salaireDeReference)]).toEqual([300_000, 320_000, 320_000])
    expect(cents(reference(4_000_000, 900_000).salaireDeReference)).toBe(333_333)
    expect(cents(reference(1_800_000, 570_000, 9).salaireDeReference)).toBe(200_000)
  })
  it('gives a quarter of a month per year up to 10 years and a third beyond (R1234-1, R1234-2)', () => {
    const indemnity = (salaryCents: number, years: number, months = 0) =>
      Travail_r1234_2.indemniteMinimale({ ...on(TODAY), salaireDeReferenceIn: money(salaryCents), anneesPleinesIn: integer(years), moisCompletsIn: integer(months) })
    expect(cents(indemnity(300_000, 5).indemnite)).toBe(375_000)
    expect(cents(indemnity(200_000, 12, 6).indemnite)).toBe(666_667)
    expect(cents(indemnity(240_000, 0, 8).indemnite)).toBe(40_000)
    const big = indemnity(3_000_000_000, 10)
    expect([decimalOf(big.moisDeSalaire), cents(big.indemnite)]).toEqual([2.5, 7_500_000_000])
  })
})

describe('rupture conventionnelle', () => {
  it('floors the indemnity at the legal dismissal indemnity (L1237-13, al. 1)', () => {
    const floor = (agreedCents: number) => Travail_l1237_13.plancherIndemnite({ ...on(TODAY), indemniteConvenueIn: money(agreedCents), indemniteLegaleDeLicenciementIn: money(375_000) })
    const a = floor(375_000)
    expect([a.conforme, cents(a.insuffisance)]).toEqual([true, 0])
    const b = floor(300_000)
    expect([b.conforme, cents(b.insuffisance)]).toEqual([false, 75_000])
  })
  it('gives 15 calendar days to retract and ends the day after homologation at the earliest (L1237-13, al. 2 and 3)', () => {
    const dates = (signed: string, homologated: string) => {
      const r = Travail_l1237_13.datesRupture({ ...on(signed), dateSignatureIn: date(signed), dateHomologationIn: date(homologated) })
      return [isoDate(r.finDelaiRetractation), isoDate(r.ruptureAuPlusTot)]
    }
    expect(dates('2026-06-01', '2026-06-30')).toEqual(['2026-06-16', '2026-07-01'])
    expect(dates('2024-02-20', '2024-02-29')).toEqual(['2024-03-06', '2024-03-01'])
  })
})

describe('end of contract', () => {
  it('pays 10 % of the total gross pay of a CDD (L1243-8) or a mission (L1251-32)', () => {
    const cdd = (payCents: number) => Travail_l1243_8.indemniteFinDeContrat({ ...on(TODAY), remunerationTotaleBruteIn: money(payCents) })
    const r = cdd(1_093_818)
    expect([decimalOf(r.taux), cents(r.indemnite)]).toEqual([0.1, 109_382])
    expect(cents(Travail_l1251_32.indemniteFinDeMission({ ...on(TODAY), remunerationTotaleBruteIn: money(182_303) }).indemnite)).toBe(18_230)
    expect(cents(cdd(10 * 2 ** 31).indemnite)).toBe(2 ** 31)
  })
})

describe('attachable wages', () => {
  const scale = (day: string, payCents: number, months = 1, dependants = 0) =>
    Travail_r3252_2.quotiteSaisissable({ ...on(day), remunerationIn: money(payCents), moisDeLaPeriodeIn: integer(months), personnesAChargeIn: integer(dependants) })
  const thresholds = (r: ReturnType<typeof scale>) => [r.seuil1, r.seuil2, r.seuil3, r.seuil4, r.seuil5, r.seuil6].map(cents)
  const increase = (day: string) => cents(Travail_r3252_3.majorationPersonneACharge(on(day)).montantAnnuel)
  const leftRsa = (payCents: number, rsaCents: number) =>
    Travail_r3252_5.sommeLaissee({ ...on(TODAY), remunerationIn: money(payCents), retenueDemandeeIn: scale(TODAY, payCents).partSaisissable, montantForfaitaireRsaIn: money(rsaCents) }).retenue

  it('applies the 2026 scale to a month (R3252-2, R3252-3)', () => {
    const r = scale(TODAY, 200_000)
    expect(thresholds(r)).toEqual([37_333, 72_750, 108_333, 143_583, 178_917, 215_083])
    expect(cents(r.partSaisissable)).toBe(47_172)
    expect(increase(TODAY)).toBe(174_000)
    expect(textInForce(Travail_r3252_2, TODAY)).toMatchObject({ version: 'Travailr32522_2026_01_01', text: { source: 'LEGIARTI000053193584' } })
    expect(textInForce(Travail_r3252_3, TODAY)?.text?.source).toBe('LEGIARTI000053193590')
  })
  it('applies the yearly scale and raises thresholds per dependant (R3252-2, R3252-3)', () => {
    expect(cents(scale(TODAY, 3_000_000, 12).partSaisissable)).toBe(1_105_716)
    expect(cents(scale(TODAY, 60_000, 1, 2).partSaisissable)).toBe(3_000)
    expect(cents(scale(TODAY, 3_000_000_000, 12).partSaisissable)).toBe(2_998_105_716)
  })
  it('holds every yearly scale since 2019 (R3252-2, R3252-3)', () => {
    const first = (day: string) => thresholds(scale(day, 0, 12))[0]
    expect(['2019-06-30', '2020-06-30', '2021-06-30', '2022-06-30', '2023-06-30', '2024-06-30', '2025-06-30', '2026-06-30'].map(first)).toEqual([383_000, 387_000, 387_000, 394_000, 417_000, 437_000, 444_000, 448_000])
    expect(['2019-06-30', '2020-06-30', '2022-06-30', '2023-06-30', '2024-06-30', '2025-06-30', '2026-06-30'].map(increase)).toEqual([147_000, 149_000, 152_000, 161_000, 169_000, 172_000, 174_000])
    expect(cents(scale('2019-06-30', 383_000, 12).partSaisissable)).toBe(19_150)
    expect(textInForce(Travail_r3252_2, '2019-06-30')?.text?.source).toBe('LEGIARTI000037821358')
    expect(textInForce(Travail_r3252_3, '2019-06-30')?.text?.source).toBe('LEGIARTI000037821361')
  })
  it('leaves the RSA amount to the employee (R3252-5)', () => {
    expect(cents(scale(TODAY, 66_000).partSaisissable)).toBe(4_734)
    expect(cents(leftRsa(66_000, 64_652))).toBe(1_348)
    expect(cents(leftRsa(60_000, 64_652))).toBe(0)
    expect(textInForce(Travail_r3252_5, TODAY)?.text?.source).toBe('LEGIARTI000031694644')
  })
  it('has no rule held before 2019 (R3252-2)', () => {
    expect(textInForce(Travail_r3252_2, '2018-12-31')).toBeNull()
  })
})

describe('training report', () => {
  it('is due before 30 April, in each wording (R6352-23)', () => {
    const r = Travail_r6352_23.echeanceBilan({ ...on('2026-04-01'), anneeDepotIn: integer(2026) })
    expect([isoDate(r.avantLe), isoDate(r.dernierJour)]).toEqual(['2026-04-30', '2026-04-29'])
    expect(textInForce(Travail_r6352_23, '2026-04-01')?.version).toBe('Travailr635223_2021_07_08')
    expect(textInForce(Travail_r6352_23, '2019-04-01')?.version).toBe('Travailr635223_2008_05_01')
    expect(textInForce(Travail_r6352_23, '2020-04-01')?.text?.source).toBe('LEGIARTI000039355604')
  })
})
