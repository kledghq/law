import { describe, expect, it } from 'vitest'
import * as Cgi_81_quater from '../../src/modules/Cgi_81_quater.js'
import * as D241_5 from '../../src/modules/Securite_sociale_d241_5.js'
import * as D241_7 from '../../src/modules/Securite_sociale_d241_7.js'
import * as D241_8 from '../../src/modules/Securite_sociale_d241_8.js'
import * as D241_9 from '../../src/modules/Securite_sociale_d241_9.js'
import * as D241_10 from '../../src/modules/Securite_sociale_d241_10.js'
import * as D241_11 from '../../src/modules/Securite_sociale_d241_11.js'
import * as D241_21 from '../../src/modules/Securite_sociale_d241_21.js'
import * as L241_13 from '../../src/modules/Securite_sociale_l241_13.js'
import * as L241_17 from '../../src/modules/Securite_sociale_l241_17.js'
import * as L241_18 from '../../src/modules/Securite_sociale_l241_18.js'
import * as L241_18_1 from '../../src/modules/Securite_sociale_l241_18_1.js'
import * as D6243_5 from '../../src/modules/Travail_d6243_5.js'
import * as L6243_2 from '../../src/modules/Travail_l6243_2.js'
import { absent, cents, date, decimal, decimalOf, int, percentOf, integer, money, present, textInForce, type Decimal } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

const SMIC_2024 = 2_120_300 // 11,65 € × 1 820
const SMIC_2026 = 2_187_640 // 12,02 € × 1 820

/** FNAL rate of the employer: 1° (reduced, 0,10 %) or 2° (full, 0,50 %) of CCH L813-5. */
type Fnal = 'reduced' | 'full'
const fnal = (f: Fnal) => (f === 'reduced' ? D241_7.TauxFnal.FnalPremier(null) : D241_7.TauxFnal.FnalSecond(null))

const maximum = (day: string, f: Fnal) => D241_7.valeurMaximale({ ...on(day), fnalIn: fnal(f), sommeTauxEffectifsIn: absent })

/** D241-7, II (IV from 2026): SMIC of reference of the general reduction. */
function minimumWage(day: string, input: { period: 'year' | 'month'; workingTimeShare?: number; dayAgreementDays?: number; absence?: { due: number; without: number }; overtimeHours?: number }): number {
  return cents(
    D241_7.salaireMinimum({
      ...on(day),
      periodeIn: input.period === 'year' ? D241_7.Periode.Annee(null) : D241_7.Periode.Mois(null),
      smicHoraireIn: money(1_202),
      quotiteIn: decimal(input.workingTimeShare ?? 1),
      joursForfaitIn: input.dayAgreementDays === undefined ? absent : present(integer(input.dayAgreementDays)),
      remunerationDueIn: money(input.absence?.due ?? 0),
      remunerationSansAbsenceIn: money(input.absence?.without ?? 0),
      heuresSupplementairesIn: decimal(input.overtimeHours ?? 0),
    }).salaireMinimum,
  )
}

/**
 * Réduction générale of a year: the coefficient of D241-7 (or D241-10 for its
 * categories), then the amount of L241-13, III.
 */
function generalReduction(day: string, f: Fnal, smic: number, pay: number, category?: D241_10.Categorie, equivalentDurationShare = 1) {
  const common = { ...on(day), fnalIn: fnal(f), sommeTauxEffectifsIn: absent, salaireMinimumIn: money(smic), remunerationIn: money(pay) }
  const coefficient: Decimal =
    category === undefined
      ? D241_7.coefficient({ ...common, facteurAIn: decimal(1) }).coefficient
      : D241_10.coefficientCorrige({ ...common, categorieIn: category, proportionDureeEquivalenteIn: decimal(equivalentDurationShare) }).coefficient
  const r = L241_13.reduction({ ...on(day), remunerationIn: money(pay), salaireMinimumIn: money(smic), coefficientIn: coefficient })
  return { smicMultiple: decimalOf(r.multiple), eligible: r.eligible, coefficientPercent: percentOf(coefficient), amountCents: cents(r.montant) }
}

describe('D241-7, I: maximal value of the coefficient', () => {
  it('gives T by FNAL rate and period of employment', () => {
    expect(percentOf(maximum('2019-09-30', 'reduced').valeurMaximale)).toBe(28.09)
    expect(percentOf(maximum('2019-10-01', 'full').valeurMaximale)).toBe(32.54)
    expect(percentOf(maximum('2024-06-30', 'reduced').valeurMaximale)).toBe(31.94)
    expect(percentOf(maximum('2025-04-30', 'full').valeurMaximale)).toBe(32.34)
    expect(percentOf(maximum('2025-05-01', 'full').valeurMaximale)).toBe(32.33)
  })
  it('gives Tmin and Tdelta from 2026', () => {
    const r = maximum('2026-01-01', 'reduced')
    expect(textInForce(D241_7, '2026-01-01')?.version).toBe('Securitesocialed2417_2026_01_01')
    expect(percentOf(r.tMin)).toBe(2)
    expect(percentOf(r.tDelta)).toBe(37.81)
    expect(percentOf(r.valeurMaximale)).toBe(39.81)
    expect(percentOf(maximum('2026-12-12', 'full').valeurMaximale)).toBe(40.21)
  })
  it('has no rule before 2019', () => {
    expect(textInForce(D241_7, '2018-12-31')).toBeNull()
  })
})

describe('D241-7, II and IV: SMIC of reference', () => {
  const day = '2026-12-12'
  it('is 1 820 hours a year, a twelfth a month', () => {
    expect(minimumWage(day, { period: 'year' })).toBe(SMIC_2026)
    expect(minimumWage(day, { period: 'month' })).toBe(182_303)
  })
  it('prorates part time and adds complementary hours', () => {
    expect(minimumWage(day, { period: 'year', workingTimeShare: 0.8, overtimeHours: 10 })).toBe(1_762_132)
  })
  it('prorates a day agreement under 218 days and an absence', () => {
    expect(minimumWage(day, { period: 'year', dayAgreementDays: 200 })).toBe(2_007_009)
    expect(minimumWage(day, { period: 'month', absence: { due: 100_000, without: 200_000 } })).toBe(91_152)
  })
})

describe('L241-13, III and D241-7: réduction générale', () => {
  it('is T times the pay at the SMIC until 2025', () => {
    expect(textInForce(L241_13, '2024-06-30')?.version).toBe('Securitesocialel24113_2021_01_01')
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, SMIC_2024)).toEqual({ smicMultiple: 1.6, eligible: true, coefficientPercent: 31.94, amountCents: 677_224 })
  })
  it('is nil from 1,6 SMIC until 2025', () => {
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, 2 * SMIC_2024)).toMatchObject({ eligible: false, coefficientPercent: 0, amountCents: 0 })
  })
  it('follows the 2026 formula up to 3 SMIC', () => {
    expect(generalReduction('2026-12-12', 'reduced', SMIC_2026, SMIC_2026)).toMatchObject({ smicMultiple: 3, coefficientPercent: 39.81, amountCents: 870_899 })
    const twice = generalReduction('2026-12-12', 'reduced', SMIC_2026, 2 * SMIC_2026)
    expect(twice.eligible).toBe(true)
    expect(twice.coefficientPercent).toBeGreaterThan(2)
    expect(generalReduction('2026-12-12', 'reduced', SMIC_2026, 3 * SMIC_2026).amountCents).toBe(0)
  })
  it('applies the factors of article D241-10', () => {
    const C = D241_10.Categorie
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, SMIC_2024, C.IndemniteCompensatriceDeConge(null)).coefficientPercent).toBe(35.13)
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, SMIC_2024, C.CaisseDeConges(null))).toMatchObject({ coefficientPercent: 35.49, amountCents: 752_494 })
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, 2_756_390, C.EquivalencePremier(null)).coefficientPercent).toBe(31)
    expect(generalReduction('2024-06-30', 'reduced', SMIC_2024, 2_756_390, C.EquivalenceSecond(null), 0.95).coefficientPercent).toBe(17.9)
    expect(generalReduction('2026-12-12', 'reduced', SMIC_2026, 3_281_460, C.IndemniteCompensatriceDeConge(null)).coefficientPercent).toBe(14.57)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(generalReduction('2026-12-12', 'reduced', 2_500_000_000, 3_000_000_000, D241_10.Categorie.IndemniteCompensatriceDeConge(null))).toMatchObject({ coefficientPercent: 27.34, amountCents: 820_200_000 })
  })
  it('has no rule before 2019', () => {
    expect(textInForce(L241_13, '2018-12-31')).toBeNull()
    expect(textInForce(D241_7, '2018-12-31')).toBeNull()
  })
})

describe('D241-8 (month) and D241-9 (regularisation)', () => {
  it('computes the month with the same formula', () => {
    const r = D241_8.reductionMensuelle({ ...on('2026-12-12'), fnalIn: fnal('reduced'), sommeTauxEffectifsIn: absent, salaireMinimumDuMoisIn: money(182_303), remunerationDuMoisIn: money(182_303) })
    expect(percentOf(r.coefficient)).toBe(39.81)
    expect(cents(r.montant)).toBe(72_575)
  })
  it('gives the difference to apply or to pay back', () => {
    const diff = (computed: number, applied: number) => cents(D241_9.regularisation({ ...on('2026-12-31'), reductionCalculeeIn: money(computed), reductionsAppliqueesIn: money(applied) }).differentiel)
    expect(diff(100_000, 120_000)).toBe(-20_000)
    expect(diff(120_000, 100_000)).toBe(20_000)
  })
})

describe('D241-11: limit of the general reduction', () => {
  const limit = (day: string, i: { reduction: number; inScope: number; factorB?: Decimal; employerDue: number; reducedUnemploymentRate?: boolean }) =>
    D241_11.plafonnement({
      ...on(day),
      reductionIn: money(i.reduction),
      cotisationsDansLeChampIn: money(i.inScope),
      facteurBIn: i.factorB ?? decimal(1),
      cotisationsPatronalesDuesIn: money(i.employerDue),
      tauxChomageMinoreIn: i.reducedUnemploymentRate ?? false,
    })
  it('bounds the reduction by the contributions in its scope', () => {
    expect(cents(limit('2026-12-12', { reduction: 870_899, inScope: 860_000, employerDue: 950_000 }).reductionRetenue)).toBe(860_000)
  })
  it('raises the limit by factor b, within the employer contributions since 2023', () => {
    // Factor b of the paid-leave funds, 100/90 exactly.
    const input = { reduction: 752_494, inScope: 677_224, factorB: decimal('100/90'), employerDue: 740_000 }
    expect(cents(limit('2020-12-31', input).limite)).toBe(752_471)
    expect(cents(limit('2024-12-31', input).limite)).toBe(740_000)
  })
  it('keeps only the employer contributions with a reduced unemployment rate', () => {
    expect(cents(limit('2026-12-12', { reduction: 870_899, inScope: 860_000, employerDue: 950_000, reducedUnemploymentRate: true }).reductionRetenue)).toBe(870_899)
  })
})

describe('D241-7: split between the URSSAF and supplementary pension', () => {
  it('splits the whole reduction', () => {
    const r = D241_7.imputation({ ...on('2026-12-12'), reductionIn: money(870_899), tauxRecouvrementIn: decimal(0.338), valeurMaximaleIn: decimal(0.3981) })
    expect(cents(r.partRecouvrement) + cents(r.partRetraiteComplementaire)).toBe(870_899)
    expect(cents(r.partRecouvrement)).toBeGreaterThan(cents(r.partRetraiteComplementaire))
  })
})

describe('L241-17 and D241-21: overtime, employee side', () => {
  const rate = (day: string, oldAge: number) => D241_21.taux({ ...on(day), sommeTauxVieillesseIn: decimal(oldAge) })
  it('caps the rate at 11,31 %', () => {
    expect(percentOf(rate('2026-12-12', 0.1131).taux)).toBe(11.31)
    expect(percentOf(rate('2026-12-12', 0.125).tauxMaximal)).toBe(11.31)
    expect(percentOf(rate('2026-12-12', 0.125).taux)).toBe(11.31)
    expect(percentOf(rate('2026-12-12', 0.1).taux)).toBe(10)
    expect(textInForce(D241_21, '2018-12-31')).toBeNull()
  })
  it('retains the increase within the conventional or legal rate', () => {
    const r = L241_17.remunerationRetenue({ ...on('2026-12-12'), remunerationDeBaseIn: money(15_000), tauxMajorationIn: decimal(0.4), tauxMajorationLimiteIn: decimal(0.25) })
    expect(cents(r.majorationRetenue)).toBe(3_750)
    expect(cents(r.remuneration)).toBe(18_750)
  })
  const reduction = (pay: number, onOvertime: number, oldAgeDue: number) =>
    cents(L241_17.reductionSalariale({ ...on('2026-12-12'), remunerationHeuresIn: money(pay), sommeTauxVieillesseIn: decimal(0.1131), cotisationsSurHeuresIn: money(onOvertime), cotisationsVieillesseDuesIn: money(oldAgeDue) }).montant)
  it('reduces by the rate, within the contributions due', () => {
    expect(reduction(18_750, 4_000, 30_000)).toBe(2_121)
    expect(reduction(18_750, 4_000, 1_500)).toBe(1_500)
    expect(reduction(18_750, 0, 0)).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(reduction(3_000_000_000, 600_000_000, 600_000_000)).toBe(339_300_000)
  })
})

describe('L241-18, L241-18-1 and D241-24: employer flat deduction on overtime', () => {
  const input = (day: string, staff: number, hours = 10, due = 50_000, restDays = 0) => ({
    ...on(day),
    effectifIn: integer(staff),
    heuresSupplementairesIn: decimal(hours),
    joursDeReposRenoncesIn: decimal(restDays),
    cotisationsRestantDuesIn: money(due),
  })
  const small = (day: string, staff: number, kept = false, hours = 10, due = 50_000, restDays = 0) => L241_18.deductionForfaitaire({ ...input(day, staff, hours, due, restDays), maintienApresFranchissementIn: kept })
  const large = (day: string, staff: number) => L241_18_1.deductionForfaitaire(input(day, staff))
  it('is 1,50 € an hour under 20 employees (L241-18)', () => {
    const r = small('2026-12-12', 19)
    expect(r.eligible).toBe(true)
    expect(cents(r.montantParHeure)).toBe(150)
    expect(cents(r.deduction)).toBe(1_500)
  })
  it('is 0,50 € an hour from 20 employees (L241-18-1)', () => {
    const r = large('2026-12-12', 20)
    expect(r.eligible).toBe(true)
    expect(cents(r.montantParHeure)).toBe(50)
    expect(cents(r.deduction)).toBe(500)
    expect(cents(large('2023-06-30', 249).deduction)).toBe(500)
  })
  it('stops at 250 employees for periods before 2026 only', () => {
    const r = large('2025-12-31', 250)
    expect(r.eligible).toBe(false)
    expect(cents(r.deduction)).toBe(0)
    expect(cents(large('2026-01-01', 250).deduction)).toBe(500)
  })
  it('has no rule from 20 employees before 25 December 2022', () => {
    expect(textInForce(L241_18_1, '2022-12-24')).toBeNull()
  })
  it('keeps the 1,50 € after the threshold in 2019 only (L241-18, V bis)', () => {
    expect(cents(small('2019-12-31', 22, true).deduction)).toBe(1_500)
    // Later, the employer of 22 falls under L241-18-1.
    expect(small('2023-06-30', 22, true).eligible).toBe(false)
    expect(cents(large('2023-06-30', 22).deduction)).toBe(500)
  })
  it('counts seven hours a rest day and stays within the contributions due', () => {
    expect(cents(small('2026-12-12', 5, false, 0, 50_000, 2).deduction)).toBe(2_100)
    const r = small('2026-12-12', 5, false, 10, 900)
    expect(cents(r.deductionCalculee)).toBe(1_500)
    expect(cents(r.deduction)).toBe(900)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(small('2026-12-12', 19, false, 20_000_000, 8_589_934_592).deduction)).toBe(3_000_000_000)
  })
})

describe('CGI 81 quater: income tax exemption of overtime', () => {
  const exemption = (day: string, pay: number, healthEmergency = 0) => {
    const r = Cgi_81_quater.exoneration({ ...on(day), remunerationsIn: money(pay), remunerationsEtatDUrgenceIn: money(healthEmergency) })
    return { limitCents: cents(r.limite), exemptCents: cents(r.montantExonere), taxableCents: cents(r.montantImposable) }
  }
  it('is limited to 5 000 € for 2019', () => {
    expect(exemption('2019-12-31', 600_000)).toEqual({ limitCents: 500_000, exemptCents: 500_000, taxableCents: 100_000 })
  })
  it('goes to 7 500 € with the hours of the health emergency', () => {
    expect(exemption('2020-12-31', 800_000).exemptCents).toBe(500_000)
    expect(exemption('2020-12-31', 300_000, 600_000)).toEqual({ limitCents: 750_000, exemptCents: 750_000, taxableCents: 150_000 })
    expect(exemption('2021-05-31', 600_000, 100_000).exemptCents).toBe(600_000)
  })
  it('is limited to 7 500 € for hours from 1 January 2022', () => {
    expect(exemption('2022-01-01', 800_000).exemptCents).toBe(750_000)
    expect(exemption('2026-12-12', 8_589_934_592).taxableCents).toBe(8_589_184_592)
  })
  it('has no rule before 2019', () => {
    expect(textInForce(Cgi_81_quater, '2018-12-31')).toBeNull()
  })
})

describe('Code du travail L6243-2 and D6243-5: apprentice exemption', () => {
  const smic = 180_180
  const exemption = (day: string, contract: string, pay: number, monthlySmic = smic) => {
    const c = { ...on(day), dateDeConclusionDuContratIn: date(contract), salaireMinimumDuMoisIn: money(monthlySmic) }
    const r = L6243_2.exonerationApprenti({ ...c, remunerationIn: money(pay) })
    return { smicSharePercent: percentOf(D6243_5.plafond(c).partDuSalaireMinimum), ceilingCents: cents(r.plafond), exemptCents: cents(r.partExoneree), subjectCents: cents(r.partSoumise) }
  }
  it('exempts up to 79 % of the SMIC for contracts before March 2025', () => {
    expect(exemption('2026-12-12', '2024-09-01', 160_000)).toEqual({ smicSharePercent: 79, ceilingCents: 142_342, exemptCents: 142_342, subjectCents: 17_658 })
    expect(exemption('2025-04-30', '2025-02-28', 95_495).subjectCents).toBe(0)
  })
  it('exempts up to 50 % for contracts from 1 March 2025', () => {
    expect(exemption('2025-03-15', '2025-03-01', 95_495)).toEqual({ smicSharePercent: 50, ceilingCents: 90_090, exemptCents: 90_090, subjectCents: 5_405 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(exemption('2026-12-12', '2025-09-01', 8_589_934_592, 182_303)).toMatchObject({ exemptCents: 91_152, subjectCents: 8_589_843_440 })
  })
})

describe('D241-5: home-help exemption conditions', () => {
  it('requires 70 years, 80 from 11 April 2026', () => {
    const before = D241_5.aideADomicile({ ...on('2026-04-10'), ageIn: integer(75), smicHoraireIn: money(1_202) })
    expect(int(before.ageRequis)).toBe(70)
    expect(before.conditionDAgeRemplie).toBe(true)
    const after = D241_5.aideADomicile({ ...on('2026-04-11'), ageIn: integer(75), smicHoraireIn: money(1_202) })
    expect(int(after.ageRequis)).toBe(80)
    expect(after.conditionDAgeRemplie).toBe(false)
    expect(cents(after.plafondMensuel)).toBe(78_130)
  })
})

describe('D241-7: split with the AGIRC-ARRCO rate of the day', () => {
  const split = (day: string, reduction: number, f: Fnal) => D241_7.reductionRepartie({ ...on(day), fnalIn: fnal(f), sommeTauxEffectifsIn: absent, reductionIn: money(reduction) })
  it('takes the pension and CEG of tranche 1 (6,01 %)', () => {
    const max = maximum('2026-03-31', 'reduced').valeurMaximale
    const r = split('2026-03-31', 42_975, 'reduced')
    expect(r.applicable).toBe(true)
    expect(percentOf(r.tauxRetraiteComplementaire)).toBe(6.01)
    expect(percentOf(r.valeurMaximale)).toBe(percentOf(max))
    expect(percentOf(r.tauxRecouvrement)).toBeCloseTo(percentOf(max) - 6.01, 9)
    expect(cents(r.partRecouvrement) + cents(r.partRetraiteComplementaire)).toBe(42_975)
    const direct = D241_7.imputation({ ...on('2026-03-31'), reductionIn: money(42_975), tauxRecouvrementIn: r.tauxRecouvrement, valeurMaximaleIn: max })
    expect(cents(r.partRecouvrement)).toBe(cents(direct.partRecouvrement))
  })
  it('keeps amounts above 2^31 cents exact', () => {
    const r = split('2026-03-31', 2 ** 33, 'full')
    expect(cents(r.partRecouvrement) + cents(r.partRetraiteComplementaire)).toBe(2 ** 33)
  })
  it('has no rule before the AGIRC-ARRCO rates held (2019)', () => {
    expect(split('2018-12-31', 1_000, 'reduced').applicable).toBe(false)
  })
})
