/**
 * Pay rules of the Code du travail: working time and overtime, part-time
 * complementary hours, the SMIC and the minimum pay of apprentices and
 * professionalisation contracts, paid leave, the indemnities of dismissal,
 * rupture conventionnelle, end of fixed-term contract and of temporary
 * mission, the attachable share of wages, and the deadline of the training
 * report (bilan pédagogique et financier).
 *
 * Hours, days and months are plain numbers (decimals allowed); money is in
 * integer cents; rates are fractions (0.25 for 25 %). The SMIC, conventional
 * minima and the RSA amount are inputs: they are set by decrees outside the
 * code. Where the text gives no rounding, amounts are rounded to the nearest
 * cent (each rule's Catala module says where).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as L3121_27 from '../../generated/Travail_l3121_27.js'
import * as L3121_28 from '../../generated/Travail_l3121_28.js'
import * as L3121_30 from '../../generated/Travail_l3121_30.js'
import * as L3121_33 from '../../generated/Travail_l3121_33.js'
import * as L3121_36 from '../../generated/Travail_l3121_36.js'
import * as L3121_38 from '../../generated/Travail_l3121_38.js'
import * as L3121_41 from '../../generated/Travail_l3121_41.js'
import * as D3121_24 from '../../generated/Travail_d3121_24.js'
import * as L3123_21 from '../../generated/Travail_l3123_21.js'
import * as L3123_29 from '../../generated/Travail_l3123_29.js'
import * as L3242_1 from '../../generated/Travail_l3242_1.js'
import * as L3241_1 from '../../generated/Travail_l3241_1.js'
import * as Cash1 from '../../generated/Decret_85_1073_1.js'
import * as Cash2 from '../../generated/Decret_85_1073_2.js'
import * as L1226_14 from '../../generated/Travail_l1226_14.js'
import * as L1226_16 from '../../generated/Travail_l1226_16.js'
import * as D3231_3 from '../../generated/Travail_d3231_3.js'
import * as D3231_5 from '../../generated/Travail_d3231_5.js'
import * as D3231_6 from '../../generated/Travail_d3231_6.js'
import * as D6222_26 from '../../generated/Travail_d6222_26.js'
import * as D6325_15 from '../../generated/Travail_d6325_15.js'
import * as L3141_3 from '../../generated/Travail_l3141_3.js'
import * as L3141_5_1 from '../../generated/Travail_l3141_5_1.js'
import * as L3141_24 from '../../generated/Travail_l3141_24.js'
import * as L1234_9 from '../../generated/Travail_l1234_9.js'
import * as R1234_2 from '../../generated/Travail_r1234_2.js'
import * as R1234_4 from '../../generated/Travail_r1234_4.js'
import * as L1237_13 from '../../generated/Travail_l1237_13.js'
import * as L1243_8 from '../../generated/Travail_l1243_8.js'
import * as L1251_32 from '../../generated/Travail_l1251_32.js'
import * as R3252_2 from '../../generated/Travail_r3252_2.js'
import * as R3252_3 from '../../generated/Travail_r3252_3.js'
import * as R3252_5 from '../../generated/Travail_r3252_5.js'
import * as R6352_23 from '../../generated/Travail_r6352_23.js'

// Conversions

/** A non-negative decimal quantity (hours, days, months, a rate). */
function quantity(x: number, name: string): R.Decimal {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a non-negative number, got ${x}`)
  return R.Decimal.of(String(x))
}

function positiveQuantity(x: number, name: string): R.Decimal {
  if (!(x > 0)) throw new RangeError(`${name} must be a positive number, got ${x}`)
  return quantity(x, name)
}

/** A whole number, zero allowed (an age, a headcount, a number of dependants). */
function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a non-negative whole number, got ${n}`)
  return BigInt(n)
}

function amount(c: number, name: string): R.Money {
  if (c < 0) throw new RangeError(`${name} must not be negative, got ${c}`)
  return money(c, name)
}

/** A Catala decimal (an exact fraction) as a number. */
const num = (d: R.Decimal): number => Number(d.num) / Number(d.den)

type Version = { tag: string }

/** Runs `compute` when a version of the article applies on `asOf`, and names that version. */
function dated<T>(asOfIso: string, pick: (i: { dateAppreciationIn: R.CDate }) => { texte: Version }, sources: (tag: string) => LawSource[], compute: (asOf: R.CDate) => T): Dated<T> {
  const asOf = day(asOfIso)
  const { texte } = pick({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: asOfIso }
  return { applicable: true, asOf: asOfIso, version: texte.tag, sources: sources(texte.tag), ...compute(asOf) }
}

const one = (label: string, id: string) => (): LawSource[] => [art(label, id)]
const byVersion = (label: string, ids: Record<string, string>, more: LawSource[] = []) => (tag: string): LawSource[] => [art(label, ids[tag] ?? ''), ...more]

const CT = 'Code du travail, art. '

// Working time (L3121-27, L3242-1, L3121-41)

/** Legal working time of a full-time employee: 35 hours a week (L3121-27), 35 x 52 / 12 hours a month (L3242-1), 1 607 hours a year (L3121-41). */
export function legalWorkingTime(input: { asOf: string }): Dated<{ weeklyHours: number; monthlyHours: number; annualHours: number }> {
  return dated(input.asOf, L3121_27.texteApplicable, () => [art(`${CT}L3121-27`, 'LEGIARTI000033020376'), art(`${CT}L3242-1`, 'LEGIARTI000006902858'), art(`${CT}L3121-41`, 'LEGIARTI000033020315')], (asOf) => {
    const zero = R.Decimal.of('0')
    return {
      weeklyHours: num(L3121_27.dureeLegale({ dateAppreciationIn: asOf }).heuresParSemaine),
      monthlyHours: num(L3242_1.mensualisation({ dateAppreciationIn: asOf, remunerationHoraireIn: 0n }).heuresMensuelles),
      annualHours: num(L3121_41.heuresSupplementairesPeriode({ dateAppreciationIn: asOf, periodeAnnuelleIn: true, semainesIn: zero, heuresAccompliesIn: zero }).seuil),
    }
  })
}

/** Monthly pay for the legal working time: the hourly rate times 35 x 52 / 12, rounded to the cent (L3242-1). With the hourly SMIC, the monthly SMIC. */
export function monthlyPay(input: { asOf: string; hourlyRateCents: number }): Dated<{ monthlyHours: number; monthlyCents: number }> {
  return dated(input.asOf, L3242_1.texteApplicable, one(`${CT}L3242-1`, 'LEGIARTI000006902858'), (asOf) => {
    const r = L3242_1.mensualisation({ dateAppreciationIn: asOf, remunerationHoraireIn: amount(input.hourlyRateCents, 'hourlyRateCents') })
    return { monthlyHours: num(r.heuresMensuelles), monthlyCents: cents(r.remunerationMensuelle) }
  })
}

// Overtime (L3121-28 to L3121-41, D3121-24)

/** Overtime hours of a week: hours worked beyond 35, or beyond the equivalent duration of a régime d'équivalence (L3121-28). */
export function weeklyOvertime(input: { asOf: string; hoursWorked: number; equivalentHours?: number }): Dated<{ thresholdHours: number; overtimeHours: number }> {
  return dated(input.asOf, L3121_28.texteApplicable, () => [art(`${CT}L3121-28`, 'LEGIARTI000033020373'), art(`${CT}L3121-27`, 'LEGIARTI000033020376')], (asOf) => {
    const r = L3121_28.heuresSupplementairesSemaine({
      dateAppreciationIn: asOf,
      heuresAccompliesIn: quantity(input.hoursWorked, 'hoursWorked'),
      regimeEquivalenceIn: input.equivalentHours !== undefined,
      dureeEquivalenteIn: quantity(input.equivalentHours ?? 0, 'equivalentHours'),
    })
    return { thresholdHours: num(r.seuil), overtimeHours: num(r.heuresSupplementaires) }
  })
}

/** Overtime hours at the end of a reference period longer than the week: beyond 1 607 hours for a year, beyond 35 hours a week on average otherwise (L3121-41). */
export function periodOvertime(input: { asOf: string; hoursWorked: number; period: 'year' | { weeks: number } }): Dated<{ thresholdHours: number; overtimeHours: number }> {
  return dated(input.asOf, L3121_41.texteApplicable, one(`${CT}L3121-41`, 'LEGIARTI000033020315'), (asOf) => {
    const r = L3121_41.heuresSupplementairesPeriode({
      dateAppreciationIn: asOf,
      periodeAnnuelleIn: input.period === 'year',
      semainesIn: input.period === 'year' ? R.Decimal.of('0') : positiveQuantity(input.period.weeks, 'period.weeks'),
      heuresAccompliesIn: quantity(input.hoursWorked, 'hoursWorked'),
    })
    return { thresholdHours: num(r.seuil), overtimeHours: num(r.heuresSupplementaires) }
  })
}

export interface OvertimePremium {
  hoursAt25: number
  hoursAt50: number
  /** Pay of the overtime hours at the normal rate. */
  basePayCents: number
  premiumCents: number
  totalCents: number
}

/** Legal overtime premium of a week, without agreement: 25 % for each of the first eight overtime hours, 50 % after (L3121-36). */
export function overtimePremium(input: { asOf: string; overtimeHours: number; hourlyRateCents: number }): Dated<OvertimePremium> {
  return dated(input.asOf, L3121_36.texteApplicable, one(`${CT}L3121-36`, 'LEGIARTI000033020341'), (asOf) => {
    const r = L3121_36.majorationLegale({ dateAppreciationIn: asOf, heuresSupplementairesIn: quantity(input.overtimeHours, 'overtimeHours'), tauxHoraireIn: amount(input.hourlyRateCents, 'hourlyRateCents') })
    return { hoursAt25: num(r.heuresA25), hoursAt50: num(r.heuresA50), basePayCents: cents(r.salaireDeBase), premiumCents: cents(r.majoration), totalCents: cents(r.total) }
  })
}

/** Floors a collective agreement must keep: an overtime premium of at least 10 %, and a compensatory rest of at least 50 % (20 employees or fewer) or 100 % of the hours above the quota (L3121-33, I). */
export function overtimeAgreementFloors(input: { asOf: string; agreedPremiumRate: number; headcount: number }): Dated<{ minimumPremiumRate: number; premiumRateCompliant: boolean; minimumRestRate: number }> {
  return dated(input.asOf, L3121_33.texteApplicable, byVersion(`${CT}L3121-33`, { Travaill312133_2018_01_01: 'LEGIARTI000035653042', Travaill312133_2020_01_01: 'LEGIARTI000038610166' }), (asOf) => {
    const r = L3121_33.planchersConventionnels({ dateAppreciationIn: asOf, tauxMajorationAccordIn: quantity(input.agreedPremiumRate, 'agreedPremiumRate'), effectifIn: whole(input.headcount, 'headcount') })
    return { minimumPremiumRate: num(r.tauxMajorationMinimal), premiumRateCompliant: r.tauxMajorationConforme, minimumRestRate: num(r.tauxReposMinimal) }
  })
}

/** Annual overtime quota without agreement: 220 hours per employee, not for an annual forfait in hours (D3121-24). */
export function overtimeQuota(input: { asOf: string; annualHoursForfait?: boolean }): Dated<{ applies: boolean; hours: number }> {
  return dated(input.asOf, D3121_24.texteApplicable, one(`${CT}D3121-24`, 'LEGIARTI000033509251'), (asOf) => {
    const r = D3121_24.contingentAnnuel({ dateAppreciationIn: asOf, forfaitAnnuelEnHeuresIn: input.annualHoursForfait ?? false })
    return { applies: r.applicable, hours: num(r.heures) }
  })
}

/** Overtime hours counted on the annual quota (without those replaced by an equivalent rest or done for urgent work) and the hours above it (L3121-30). */
export function overtimeQuotaUsage(input: { asOf: string; overtimeHours: number; replacedByRestHours?: number; urgentWorkHours?: number; quotaHours: number }): Dated<{ countedHours: number; hoursAboveQuota: number }> {
  return dated(input.asOf, L3121_30.texteApplicable, one(`${CT}L3121-30`, 'LEGIARTI000033020367'), (asOf) => {
    const r = L3121_30.imputationContingent({
      dateAppreciationIn: asOf,
      heuresSupplementairesIn: quantity(input.overtimeHours, 'overtimeHours'),
      heuresReposEquivalentIn: quantity(input.replacedByRestHours ?? 0, 'replacedByRestHours'),
      heuresTravauxUrgentsIn: quantity(input.urgentWorkHours ?? 0, 'urgentWorkHours'),
      contingentIn: quantity(input.quotaHours, 'quotaHours'),
    })
    return { countedHours: num(r.heuresImputees), hoursAboveQuota: num(r.heuresAuDelaDuContingent) }
  })
}

/** Compulsory compensatory rest for the hours above the quota, without agreement: 50 % with 20 employees or fewer, 100 % above (L3121-38). */
export function compensatoryRest(input: { asOf: string; hoursAboveQuota: number; headcount: number }): Dated<{ rate: number; restHours: number }> {
  return dated(input.asOf, L3121_38.texteApplicable, byVersion(`${CT}L3121-38`, { Travaill312138_2016_08_10: 'LEGIARTI000033020334', Travaill312138_2020_01_01: 'LEGIARTI000038610163' }), (asOf) => {
    const r = L3121_38.contrepartieObligatoire({ dateAppreciationIn: asOf, heuresAuDelaDuContingentIn: quantity(input.hoursAboveQuota, 'hoursAboveQuota'), effectifIn: whole(input.headcount, 'headcount') })
    return { rate: num(r.taux), restHours: num(r.heuresDeRepos) }
  })
}

// Part time (L3123-21, L3123-29)

/** Whether the premium rate of complementary hours set by an extended branch agreement keeps the 10 % floor (L3123-21). */
export function complementaryHoursFloor(input: { asOf: string; agreedRate: number }): Dated<{ minimumRate: number; compliant: boolean }> {
  return dated(input.asOf, L3123_21.texteApplicable, one(`${CT}L3123-21`, 'LEGIARTI000033019988'), (asOf) => {
    const r = L3123_21.plancherConventionnel({ dateAppreciationIn: asOf, tauxMajorationAccordIn: quantity(input.agreedRate, 'agreedRate') })
    return { minimumRate: num(r.tauxMinimal), compliant: r.conforme }
  })
}

export interface ComplementaryHoursPremium {
  hoursAt10: number
  hoursAt25: number
  /** Hours beyond a third of the contract: not allowed, and given no rate by the text. */
  hoursAboveThird: number
  premiumCents: number
}

/** Legal premium of the complementary hours of a part-time employee, without agreement: 10 % up to a tenth of the contract hours, 25 % between the tenth and the third (L3123-29). Contract and complementary hours over the same period (week or month). */
export function complementaryHoursPremium(input: { asOf: string; contractHours: number; complementaryHours: number; hourlyRateCents: number }): Dated<ComplementaryHoursPremium> {
  return dated(input.asOf, L3123_29.texteApplicable, one(`${CT}L3123-29`, 'LEGIARTI000033019947'), (asOf) => {
    const r = L3123_29.majorationHeuresComplementaires({
      dateAppreciationIn: asOf,
      heuresContratIn: quantity(input.contractHours, 'contractHours'),
      heuresComplementairesIn: quantity(input.complementaryHours, 'complementaryHours'),
      tauxHoraireIn: amount(input.hourlyRateCents, 'hourlyRateCents'),
    })
    return { hoursAt10: num(r.heuresA10), hoursAt25: num(r.heuresA25), hoursAboveThird: num(r.heuresAuDelaDuTiers), premiumCents: cents(r.majoration) }
  })
}

// SMIC (D3231-3, D3231-5, D3231-6)

/** SMIC of a worker under 18: 20 % less before 17, 10 % less at 17, no abatement with six months of practice in the branch (D3231-3). `smicCents` hourly or monthly. */
export function youngWorkerMinimumWage(input: { asOf: string; age: number; sixMonthsPractice: boolean; smicCents: number }): Dated<{ abatementRate: number; minimumCents: number }> {
  return dated(input.asOf, D3231_3.texteApplicable, one(`${CT}D3231-3`, 'LEGIARTI000018533884'), (asOf) => {
    const r = D3231_3.smicJeuneTravailleur({ dateAppreciationIn: asOf, ageIn: whole(input.age, 'age'), sixMoisDePratiqueIn: input.sixMonthsPractice, smicIn: amount(input.smicCents, 'smicCents') })
    return { abatementRate: num(r.abattement), minimumCents: cents(r.smicApplicable) }
  })
}

export interface MinimumWageHourlyPayInput {
  asOf: string
  /** Pay of the period: base pay, benefits in kind, pay complements, and the three excluded items below. */
  payCents: number
  expenseRefundsCents?: number
  /** Legal overtime premiums (not the base pay of overtime hours). */
  overtimePremiumsCents?: number
  transportBonusCents?: number
  /** Hours of actual work of the period. */
  hoursWorked: number
}

/** Hourly pay to compare with the SMIC: pay for an hour of actual work with benefits in kind and pay complements, without expense refunds, legal overtime premiums and the transport bonus (D3231-6). */
export function minimumWageHourlyPay(input: MinimumWageHourlyPayInput): Dated<{ retainedCents: number; hourlyCents: number }> {
  return dated(input.asOf, D3231_6.texteApplicable, one(`${CT}D3231-6`, 'LEGIARTI000018533876'), (asOf) => {
    const r = D3231_6.salaireHoraireCompare({
      dateAppreciationIn: asOf,
      remunerationIn: amount(input.payCents, 'payCents'),
      remboursementsDeFraisIn: amount(input.expenseRefundsCents ?? 0, 'expenseRefundsCents'),
      majorationsHeuresSupplementairesIn: amount(input.overtimePremiumsCents ?? 0, 'overtimePremiumsCents'),
      primeDeTransportIn: amount(input.transportBonusCents ?? 0, 'transportBonusCents'),
      heuresTravailEffectifIn: positiveQuantity(input.hoursWorked, 'hoursWorked'),
    })
    return { retainedCents: cents(r.remunerationRetenue), hourlyCents: cents(r.salaireHoraire) }
  })
}

/** Top-up owed to an employee aged 18 or more whose hourly pay (D3231-6) is under the SMIC: the hourly difference times the hours of actual work (D3231-5). */
export function minimumWageTopUp(input: { asOf: string; age: number; hourlyPayCents: number; smicHourlyCents: number; hoursWorked: number }): Dated<{ concerned: boolean; hourlyTopUpCents: number; topUpCents: number }> {
  return dated(input.asOf, D3231_5.texteApplicable, () => [art(`${CT}D3231-5`, 'LEGIARTI000018533878'), art(`${CT}D3231-6`, 'LEGIARTI000018533876')], (asOf) => {
    const r = D3231_5.complementSmic({
      dateAppreciationIn: asOf,
      ageIn: whole(input.age, 'age'),
      salaireHoraireIn: amount(input.hourlyPayCents, 'hourlyPayCents'),
      smicHoraireIn: amount(input.smicHourlyCents, 'smicHourlyCents'),
      heuresTravailEffectifIn: quantity(input.hoursWorked, 'hoursWorked'),
    })
    return { concerned: r.concerne, hourlyTopUpCents: cents(r.complementHoraire), topUpCents: cents(r.complement) }
  })
}

// Apprentices and professionalisation contracts (D6222-26, D6325-15)

/** Minimum pay of an apprentice: a share of the SMIC by age and year of the contract (27 % to 100 %), of the conventional minimum when higher from 21 (D6222-26; under 16 as 16-17, D6222-27). `age` is the age that counts for pay (D6222-31), `contractYear` 1 to 3. */
export function apprenticeMinimumPay(input: { asOf: string; age: number; contractYear: number; smicCents: number; conventionalMinimumCents?: number }): Dated<{ rate: number; baseCents: number; minimumCents: number }> {
  if (!Number.isInteger(input.contractYear) || input.contractYear < 1 || (input.contractYear > 3 && input.age < 26)) throw new RangeError(`contractYear must be 1, 2 or 3, got ${input.contractYear}`)
  return dated(input.asOf, D6222_26.texteApplicable, () => [art(`${CT}D6222-26`, 'LEGIARTI000038033238'), art(`${CT}D6222-27`, 'LEGIARTI000018524106')], (asOf) => {
    const r = D6222_26.salaireApprenti({
      dateAppreciationIn: asOf,
      ageIn: whole(input.age, 'age'),
      anneeExecutionIn: whole(input.contractYear, 'contractYear'),
      smicIn: amount(input.smicCents, 'smicCents'),
      salaireMinimumConventionnelIn: amount(input.conventionalMinimumCents ?? 0, 'conventionalMinimumCents'),
    })
    return { rate: num(r.pourcentage), baseCents: cents(r.base), minimumCents: cents(r.salaireMinimum) }
  })
}

/** Minimum pay under a professionalisation contract before 26: 55 % of the SMIC before 21 and 70 % from 21; 65 % and 80 % with a vocational baccalauréat or an equivalent qualification (D6325-15). `age` is the age that counts for pay (D6325-16). */
export function professionalisationMinimumPay(input: { asOf: string; age: number; vocationalBaccalaureate: boolean; smicCents: number }): Dated<{ rate: number; minimumCents: number }> {
  if (!(input.age < 26)) throw new RangeError(`age must be under 26 (from 26: Code du travail L6325-9), got ${input.age}`)
  return dated(input.asOf, D6325_15.texteApplicable, one(`${CT}D6325-15`, 'LEGIARTI000018522997'), (asOf) => {
    const r = D6325_15.salaireProfessionnalisation({ dateAppreciationIn: asOf, ageIn: whole(input.age, 'age'), qualificationBacProfessionnelIn: input.vocationalBaccalaureate, smicIn: amount(input.smicCents, 'smicCents') })
    return { rate: num(r.pourcentage), minimumCents: cents(r.salaireMinimum) }
  })
}

// Paid leave (L3141-3, L3141-5-1, L3141-24)

export interface PaidLeaveAccrual {
  /** Working days (jours ouvrables) earned, sick-leave days included, 30 at most; not rounded up (L3141-7 does that). */
  days: number
  /** Among them, days earned during non-occupational sick leave (2 a month, 24 at most), 0 before 24 April 2024. */
  sickLeaveDays: number
}

/** Paid leave earned over a reference period: 2.5 working days per month of actual work, 2 per month of non-occupational sick leave since 24 April 2024 (24 at most), 30 in all at most (L3141-3, L3141-5-1). */
export function paidLeaveAccrual(input: { asOf: string; monthsWorked: number; sickLeaveMonths?: number }): Dated<PaidLeaveAccrual> {
  return dated(
    input.asOf,
    L3141_3.texteApplicable,
    () => [art(`${CT}L3141-3`, 'LEGIARTI000033020826'), ...(L3141_5_1.texteApplicable({ dateAppreciationIn: day(input.asOf) }).texte.tag === 'AucunTexte' ? [] : [art(`${CT}L3141-5-1`, 'LEGIARTI000049459068')])],
    (asOf) => {
      const sick = quantity(input.sickLeaveMonths ?? 0, 'sickLeaveMonths')
      const sickDays = L3141_5_1.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte' ? R.Decimal.of('0') : L3141_5_1.congeMaladieNonProfessionnelle({ dateAppreciationIn: asOf, moisArretIn: sick }).joursOuvrables
      const r = L3141_3.congeAcquis({ dateAppreciationIn: asOf, moisTravailEffectifIn: quantity(input.monthsWorked, 'monthsWorked'), joursMaladieNonProfessionnelleIn: sickDays })
      return { days: num(r.joursOuvrables), sickLeaveDays: num(sickDays) }
    },
  )
}

export interface PaidLeaveIndemnityInput {
  asOf: string
  /** Gross pay of the reference period, with last year's leave indemnity and the pay rebuilt for assimilated periods (L3141-24, I, 1° to 3°), without non-occupational sick leave. */
  referencePayCents: number
  /** Pay rebuilt at 100 % for the non-occupational sick leave of the period; counted for 80 % since 24 April 2024, ignored before. */
  sickLeavePayCents?: number
  /** Days of leave owed for the period. */
  daysOwed: number
  /** Days L3141-3 gives for the same period, when different (a conventional leave longer than the legal one); default `daysOwed`. */
  legalDays?: number
  /** Days paid here. */
  daysTaken: number
  /** Pay the employee would have earned by working during these days (L3141-24, II). */
  maintainedPayCents: number
}

export interface PaidLeaveIndemnity {
  baseCents: number
  /** One tenth of the base for the days taken. */
  tenthCents: number
  indemnityCents: number
  /** The maintained pay is the higher of the two. */
  maintainedPayApplies: boolean
}

/** Paid leave indemnity: the higher of one tenth of the reference pay, in proportion of the days taken, and the pay maintained for these days (L3141-24). */
export function paidLeaveIndemnity(input: PaidLeaveIndemnityInput): Dated<PaidLeaveIndemnity> {
  return dated(input.asOf, L3141_24.texteApplicable, byVersion(`${CT}L3141-24`, { Travaill314124_2016_08_10: 'LEGIARTI000033020699', Travaill314124_2024_04_24: 'LEGIARTI000049461568' }), (asOf) => {
    const r = L3141_24.indemniteConge({
      dateAppreciationIn: asOf,
      remunerationBruteIn: amount(input.referencePayCents, 'referencePayCents'),
      remunerationMaladieNonProfessionnelleIn: amount(input.sickLeavePayCents ?? 0, 'sickLeavePayCents'),
      joursDusIn: positiveQuantity(input.daysOwed, 'daysOwed'),
      joursLegauxIn: positiveQuantity(input.legalDays ?? input.daysOwed, 'legalDays'),
      joursPrisIn: quantity(input.daysTaken, 'daysTaken'),
      maintienDeSalaireIn: amount(input.maintainedPayCents, 'maintainedPayCents'),
    })
    return { baseCents: cents(r.base), tenthCents: cents(r.dixieme), indemnityCents: cents(r.indemnite), maintainedPayApplies: r.maintienRetenu }
  })
}

/**
 * Pay the employee would have earned during the leave (L3141-24, II): the
 * pay of the month before the leave in proportion of the leave days the
 * employee would have worked to the days he would have worked in the month,
 * by his own working schedule (a reading: the text gives no divisor). Feeds
 * `maintainedPayCents` of `paidLeaveIndemnity`.
 */
export function paidLeaveMaintainedPay(input: { asOf: string; monthlyPayCents: number; workingDaysInMonth: number; leaveWorkingDays: number }): Dated<{ maintainedPayCents: number }> {
  return dated(input.asOf, L3141_24.texteApplicable, byVersion(`${CT}L3141-24, II`, { Travaill314124_2016_08_10: 'LEGIARTI000033020699', Travaill314124_2024_04_24: 'LEGIARTI000049461568' }), (asOf) => {
    const r = L3141_24.maintienDeSalaire({
      dateAppreciationIn: asOf,
      salaireMensuelIn: amount(input.monthlyPayCents, 'monthlyPayCents'),
      joursTravaillesDuMoisIn: quantity(input.workingDaysInMonth, 'workingDaysInMonth'),
      joursDeCongeTravaillesIn: quantity(input.leaveWorkingDays, 'leaveWorkingDays'),
    })
    return { maintainedPayCents: cents(r.maintienDeSalaire) }
  })
}

// Dismissal (L1234-9, R1234-1, R1234-2, R1234-4)

/** Whether a dismissed employee is entitled to the legal dismissal indemnity: a CDI, 8 uninterrupted months of seniority, no faute grave (L1234-9). */
export function dismissalIndemnityEntitlement(input: { asOf: string; permanentContract: boolean; seniorityMonths: number; seriousMisconduct: boolean }): Dated<{ minimumSeniorityMonths: number; entitled: boolean }> {
  return dated(input.asOf, L1234_9.texteApplicable, one(`${CT}L1234-9`, 'LEGIARTI000035644154'), (asOf) => {
    const r = L1234_9.droitIndemnite({ dateAppreciationIn: asOf, contratADureeIndetermineeIn: input.permanentContract, moisAncienneteIn: whole(input.seniorityMonths, 'seniorityMonths'), fauteGraveIn: input.seriousMisconduct })
    return { minimumSeniorityMonths: Number(r.ancienneteMinimaleMois), entitled: r.droit }
  })
}

/** Reference monthly salary of the dismissal indemnity: the better of the average of the last 12 months (or of all months under 12) and the third of the last 3 months, annual or exceptional bonuses of these 3 months already brought to their share (R1234-4). */
export function dismissalReferenceSalary(input: { asOf: string; last12MonthsCents: number; months?: number; last3MonthsCents: number }): Dated<{ average12Cents: number; third3Cents: number; referenceCents: number }> {
  const months = input.months ?? 12
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new RangeError(`months must be 1 to 12, got ${months}`)
  return dated(input.asOf, R1234_4.texteApplicable, one(`${CT}R1234-4`, 'LEGIARTI000035644695'), (asOf) => {
    const r = R1234_4.salaireDeReference({ dateAppreciationIn: asOf, remunerationDouzeMoisIn: amount(input.last12MonthsCents, 'last12MonthsCents'), nombreDeMoisIn: BigInt(months), remunerationTroisMoisIn: amount(input.last3MonthsCents, 'last3MonthsCents') })
    return { average12Cents: cents(r.moyenneDouzeMois), third3Cents: cents(r.tiersTroisMois), referenceCents: cents(r.salaireDeReference) }
  })
}

/** Legal minimum of the dismissal indemnity: a quarter of a month of salary per year of seniority up to 10 years, a third per year beyond, in proportion of the complete months of an incomplete year (R1234-1, R1234-2). */
export function dismissalIndemnity(input: { asOf: string; referenceSalaryCents: number; fullYears: number; extraMonths?: number }): Dated<{ monthsOfSalary: number; indemnityCents: number }> {
  const extra = input.extraMonths ?? 0
  if (!Number.isInteger(extra) || extra < 0 || extra > 11) throw new RangeError(`extraMonths must be 0 to 11, got ${extra}`)
  return dated(input.asOf, R1234_2.texteApplicable, () => [art(`${CT}R1234-2`, 'LEGIARTI000035644692'), art(`${CT}R1234-1`, 'LEGIARTI000035644687')], (asOf) => {
    const r = R1234_2.indemniteMinimale({ dateAppreciationIn: asOf, salaireDeReferenceIn: amount(input.referenceSalaryCents, 'referenceSalaryCents'), anneesPleinesIn: whole(input.fullYears, 'fullYears'), moisCompletsIn: BigInt(extra) })
    return { monthsOfSalary: num(r.moisDeSalaire), indemnityCents: cents(r.indemnite) }
  })
}

// Rupture conventionnelle (L1237-13)

/** Whether the indemnity of a rupture conventionnelle reaches its floor, the legal dismissal indemnity (L1237-13, al. 1). */
export function conventionalTerminationFloor(input: { asOf: string; agreedIndemnityCents: number; legalDismissalIndemnityCents: number }): Dated<{ compliant: boolean; shortfallCents: number }> {
  return dated(input.asOf, L1237_13.texteApplicable, one(`${CT}L1237-13`, 'LEGIARTI000019071182'), (asOf) => {
    const r = L1237_13.plancherIndemnite({ dateAppreciationIn: asOf, indemniteConvenueIn: amount(input.agreedIndemnityCents, 'agreedIndemnityCents'), indemniteLegaleDeLicenciementIn: amount(input.legalDismissalIndemnityCents, 'legalDismissalIndemnityCents') })
    return { compliant: r.conforme, shortfallCents: cents(r.insuffisance) }
  })
}

/**
 * The floor of the indemnity of a rupture conventionnelle computed here (L1237-13, al. 1, with
 * R1234-2): the amount of the legal dismissal indemnity on the reference
 * salary of R1234-4, a quarter of a month per year up to ten years and a
 * third beyond, in proportion of the complete months, whatever the
 * seniority. The eight months of L1234-9 are a condition of the dismissal
 * indemnity, not of its amount, and do not apply (a reading, the labour
 * administration's). Before R1234-2 (27 September 2017), not applicable.
 */
export function conventionalTerminationMinimum(input: { asOf: string; agreedIndemnityCents: number; referenceSalaryCents: number; fullYears: number; extraMonths?: number }): Dated<{ floorCents: number; compliant: boolean; shortfallCents: number }> {
  const asOf = day(input.asOf)
  const r = L1237_13.plancherSelonAnciennete({ dateAppreciationIn: asOf, indemniteConvenueIn: amount(input.agreedIndemnityCents, 'agreedIndemnityCents'), salaireDeReferenceIn: amount(input.referenceSalaryCents, 'referenceSalaryCents'), anneesPleinesIn: whole(input.fullYears, 'fullYears'), moisCompletsIn: whole(input.extraMonths ?? 0, 'extraMonths') })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Travaill123713_2008_06_27', sources: [art(`${CT}L1237-13`, 'LEGIARTI000019071182'), art(`${CT}R1234-2`, 'LEGIARTI000035644692')], floorCents: cents(r.plancher), compliant: r.conforme, shortfallCents: cents(r.insuffisance) }
}

// Dismissal for unfitness of occupational origin (L1226-14, L1226-16)

/** Reference salary of the indemnities of L1226-14: the average of what the employee would have earned in the last three months at his former post (L1226-16). */
export function unfitnessReferenceSalary(input: { asOf: string; last3MonthsCents: number }): Dated<{ referenceCents: number }> {
  return dated(input.asOf, L1226_16.texteApplicable, one(`${CT}L1226-16`, 'LEGIARTI000006900983'), (asOf) => {
    const r = L1226_16.salaireDeReference({ dateAppreciationIn: asOf, salaireTroisMoisIn: amount(input.last3MonthsCents, 'last3MonthsCents') })
    return { referenceCents: cents(r.salaireMoyen) }
  })
}

export interface UnfitnessDismissalInput {
  asOf: string
  /** The notice indemnity of L1234-5 the employee would have received. */
  noticeIndemnityCents: number
  /** Reference salary of L1226-16 (`unfitnessReferenceSalary`). */
  referenceSalaryCents: number
  fullYears: number
  extraMonths?: number
  /** Special indemnity of a more favourable agreement; none by default. */
  conventionalIndemnityCents?: number
  /** The employer shows the refusal of the reclassification offered was abusive. */
  abusiveRefusal?: boolean
}

/**
 * Indemnities of an employee dismissed for unfitness of occupational origin
 * (L1226-14): a compensatory indemnity equal to the notice indemnity of
 * L1234-5, and a special indemnity of twice the legal dismissal indemnity
 * (R1234-2 on the salary of L1226-16, without the eight months of L1234-9),
 * or the conventional one when higher; nothing when the refusal of the
 * reclassification is abusive. Not applicable before R1234-2 (27 September 2017).
 */
export function unfitnessDismissalIndemnities(input: UnfitnessDismissalInput): Dated<{ legalIndemnityCents: number; specialIndemnityCents: number; compensatoryIndemnityCents: number; totalCents: number }> {
  const asOf = day(input.asOf)
  const r = L1226_14.indemnites({
    dateAppreciationIn: asOf,
    indemniteDePreavisIn: amount(input.noticeIndemnityCents, 'noticeIndemnityCents'),
    salaireDeReferenceIn: amount(input.referenceSalaryCents, 'referenceSalaryCents'),
    anneesPleinesIn: whole(input.fullYears, 'fullYears'),
    moisCompletsIn: whole(input.extraMonths ?? 0, 'extraMonths'),
    indemniteConventionnelleIn: amount(input.conventionalIndemnityCents ?? 0, 'conventionalIndemnityCents'),
    refusAbusifIn: input.abusiveRefusal ?? false,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Travaill122614_2008_05_01',
    sources: [art(`${CT}L1226-14`, 'LEGIARTI000006900981'), art(`${CT}L1226-16`, 'LEGIARTI000006900983'), art(`${CT}R1234-2`, 'LEGIARTI000035644692')],
    legalIndemnityCents: cents(r.indemniteLegale),
    specialIndemnityCents: cents(r.indemniteSpeciale),
    compensatoryIndemnityCents: cents(r.indemniteCompensatrice),
    totalCents: cents(r.total),
  }
}

/** Dates of a rupture conventionnelle: last day of the 15 calendar days of retraction after the signature (no carry-over to a working day, R1231-1 not applied), and first day the contract may end, the day after the homologation (L1237-13, al. 2 and 3). */
export function conventionalTerminationDates(input: { asOf: string; signedOn: string; homologatedOn: string }): Dated<{ retractionEnds: string; earliestEnd: string }> {
  return dated(input.asOf, L1237_13.texteApplicable, one(`${CT}L1237-13`, 'LEGIARTI000019071182'), (asOf) => {
    const r = L1237_13.datesRupture({ dateAppreciationIn: asOf, dateSignatureIn: day(input.signedOn), dateHomologationIn: day(input.homologatedOn) })
    return { retractionEnds: iso(r.finDelaiRetractation), earliestEnd: iso(r.ruptureAuPlusTot) }
  })
}

// Payment of the salary (L3241-1, décret n° 85-1073, L3242-1)

const CASH_LIMIT_SOURCE = art('Décret n° 85-1073 du 7 octobre 1985, art. 1', 'LEGIARTI000006735404')

export type SalaryPaymentMethod = 'cash' | 'crossed_cheque' | 'transfer'

/**
 * Whether the payment method of a month's salary is allowed (L3241-1): cash,
 * crossed cheque or transfer while the month's pay, all payments together,
 * does not exceed the limit (1 500 €, décret n° 85-1073 art. 1), cash being
 * owed when the employee asks for it (`cashAllowed`); above it, crossed
 * cheque or transfer only; from 27 December 2022 a transfer to an account of
 * which the employee is the holder or a joint holder.
 */
export function salaryPaymentMethod(input: { asOf: string; monthlyPayCents: number; method: SalaryPaymentMethod; cashRequestedByEmployee?: boolean; employeeAccount?: boolean }): Dated<{ limitKnown: boolean; cashLimitCents: number; cashAllowed: boolean; chequeOrTransferRequired: boolean; compliant: boolean }> {
  const M = L3241_1.Mode
  const mode = { cash: M.Especes, crossed_cheque: M.ChequeBarre, transfer: M.Virement }[input.method]
  return dated(input.asOf, L3241_1.texteApplicable, byVersion(`${CT}L3241-1`, { Travaill32411_2008_05_01: 'LEGIARTI000006902857', Travaill32411_2022_12_27: 'LEGIARTI000044605341' }, [CASH_LIMIT_SOURCE]), (asOf) => {
    const r = L3241_1.modeDePaiement({ dateAppreciationIn: asOf, salaireMensuelIn: amount(input.monthlyPayCents, 'monthlyPayCents'), modeIn: mode(null), demandeEspecesIn: input.cashRequestedByEmployee ?? false, compteDuSalarieIn: input.employeeAccount ?? true })
    return { limitKnown: r.montantConnu, cashLimitCents: cents(r.limite), cashAllowed: r.especesSurDemande, chequeOrTransferRequired: r.chequeOuVirementObligatoire, compliant: r.conforme }
  })
}

/** Cash advances (décret n° 85-1073, art. 2): when the whole pay does not exceed the limit of art. 1, advances may be paid in cash at the employee's request. */
export function salaryCashAdvances(input: { asOf: string; totalPayCents: number; requestedByEmployee: boolean }): Dated<{ cashLimitCents: number; cashAdvancesAllowed: boolean }> {
  return dated(input.asOf, Cash2.texteApplicable, () => [art('Décret n° 85-1073 du 7 octobre 1985, art. 2', 'LEGIARTI000006735424'), CASH_LIMIT_SOURCE], (asOf) => {
    const r = Cash2.acomptes({ dateAppreciationIn: asOf, salaireTotalIn: amount(input.totalPayCents, 'totalPayCents'), demandeDuSalarieIn: input.requestedByEmployee })
    return { cashLimitCents: cents(r.limite), cashAdvancesAllowed: r.acomptesEnEspeces }
  })
}

/** The monthly cash limit of L3241-1: 1 500 € from 1 January 2002 (décret n° 85-1073, art. 1). */
export function salaryCashLimit(input: { asOf: string }): Dated<{ limitCents: number }> {
  return dated(input.asOf, Cash1.texteApplicable, () => [CASH_LIMIT_SOURCE], (asOf) => ({ limitCents: cents(Cash1.montant({ dateAppreciationIn: asOf }).montant) }))
}

/**
 * Monthly payment of the salary (L3242-1): at least once a month for the
 * employees it covers (not homeworkers, seasonal, intermittent and temporary
 * workers: `excluded`), at most one month after the previous payment (the
 * same day of the next month, cut to the end of a shorter month; after a
 * payment on the last day of a month, the last day of the next month: paying
 * on the last day of each month is monthly); an advance of half the monthly
 * pay, for the fortnight, when the employee asks (the text sets no day for
 * the request nor for the advance).
 */
export function monthlySalaryPayment(input: { asOf: string; excluded?: boolean; monthlyPayCents: number; advanceRequested?: boolean; previousPaymentOn: string; paymentOn: string }): Dated<{ applies: boolean; latestPaymentOn: string; advanceCents: number; compliant: boolean }> {
  return dated(input.asOf, L3242_1.texteApplicable, one(`${CT}L3242-1`, 'LEGIARTI000006902858'), (asOf) => {
    const r = L3242_1.paiementMensuel({ dateAppreciationIn: asOf, salarieExcluIn: input.excluded ?? false, remunerationMensuelleIn: amount(input.monthlyPayCents, 'monthlyPayCents'), acompteDemandeIn: input.advanceRequested ?? false, datePaiementPrecedentIn: day(input.previousPaymentOn), datePaiementIn: day(input.paymentOn) })
    return { applies: r.sApplique, latestPaymentOn: iso(r.dernierJourAdmis), advanceCents: cents(r.acompte), compliant: r.conforme }
  })
}

// End of a fixed-term contract or a temporary mission (L1243-8, L1251-32)

/** End-of-contract indemnity of a CDD: 10 % of the total gross pay paid (L1243-8). Whether it is owed (L1243-10) and a 6 % rate by agreement (L1243-9) are not decided here. */
export function fixedTermEndIndemnity(input: { asOf: string; totalGrossPayCents: number }): Dated<{ rate: number; indemnityCents: number }> {
  return dated(input.asOf, L1243_8.texteApplicable, one(`${CT}L1243-8`, 'LEGIARTI000006901219'), (asOf) => {
    const r = L1243_8.indemniteFinDeContrat({ dateAppreciationIn: asOf, remunerationTotaleBruteIn: amount(input.totalGrossPayCents, 'totalGrossPayCents') })
    return { rate: num(r.taux), indemnityCents: cents(r.indemnite) }
  })
}

/** End-of-mission indemnity of a temporary worker: 10 % of the total gross pay owed (L1251-32). Whether it is owed (L1251-33) is not decided here. */
export function temporaryWorkEndIndemnity(input: { asOf: string; totalGrossPayCents: number }): Dated<{ rate: number; indemnityCents: number }> {
  return dated(input.asOf, L1251_32.texteApplicable, one(`${CT}L1251-32`, 'LEGIARTI000006901285'), (asOf) => {
    const r = L1251_32.indemniteFinDeMission({ dateAppreciationIn: asOf, remunerationTotaleBruteIn: amount(input.totalGrossPayCents, 'totalGrossPayCents') })
    return { rate: num(r.taux), indemnityCents: cents(r.indemnite) }
  })
}

// Attachable share of wages (R3252-2, R3252-3, R3252-5)

const R3252_2_IDS: Record<string, string> = {
  Travailr32522_2019_01_01: 'LEGIARTI000037821358',
  Travailr32522_2020_01_01: 'LEGIARTI000039806110',
  Travailr32522_2022_01_01: 'LEGIARTI000044466485',
  Travailr32522_2023_01_01: 'LEGIARTI000046816318',
  Travailr32522_2024_01_01: 'LEGIARTI000048653279',
  Travailr32522_2025_01_01: 'LEGIARTI000050923216',
  Travailr32522_2026_01_01: 'LEGIARTI000053193584',
}
const R3252_3_IDS: Record<string, string> = {
  Travailr32523_2019_01_01: 'LEGIARTI000037821361',
  Travailr32523_2020_01_01: 'LEGIARTI000039806114',
  Travailr32523_2022_01_01: 'LEGIARTI000044466489',
  Travailr32523_2023_01_01: 'LEGIARTI000046816321',
  Travailr32523_2024_01_01: 'LEGIARTI000048653288',
  Travailr32523_2025_01_01: 'LEGIARTI000050923221',
  Travailr32523_2026_01_01: 'LEGIARTI000053193590',
}

export interface AttachableWagesInput {
  asOf: string
  /** Net pay of the period as L3252-3 defines it: after compulsory social contributions and the income tax withheld, benefits in kind included, without sums that cannot be attached. */
  netPayCents: number
  /** Months of the period: 1 for a monthly payslip (default), 12 for the yearly scale. */
  months?: number
  /** Dependants of R3252-3 (spouse, child, ascendant, under its conditions); default 0. */
  dependants?: number
  /** RSA amount for a single person over the same period (CASF L262-2), left to the employee in all cases (L3252-3, R3252-5). Without it the floor is not applied. */
  rsaCents?: number
}

export interface AttachableWages {
  /** The six thresholds of the scale for the period, dependants included. */
  thresholdsCents: number[]
  /** Share given by the scale. */
  scaleCents: number
  /** Share that may be withheld: the scale's, capped so that the RSA amount is left when `rsaCents` is given. */
  attachableCents: number
  /** Yearly increase of each threshold per dependant. */
  dependantIncreaseCents: number
}

/** Attachable or assignable share of wages: the yearly scale by bands (1/20 to the whole) of R3252-2, each threshold raised per dependant (R3252-3), taken for months/12 and rounded to the cent; the RSA amount is left to the employee (R3252-5). */
export function attachableWages(input: AttachableWagesInput): Dated<AttachableWages> {
  const months = input.months ?? 1
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new RangeError(`months must be 1 to 12, got ${months}`)
  return dated(
    input.asOf,
    R3252_2.texteApplicable,
    (tag) => [art(`${CT}R3252-2`, R3252_2_IDS[tag] ?? ''), art(`${CT}R3252-3`, R3252_3_IDS[tag.replace('r32522', 'r32523')] ?? ''), ...(input.rsaCents === undefined ? [] : [art(`${CT}R3252-5`, 'LEGIARTI000031694644')])],
    (asOf) => {
      const pay = amount(input.netPayCents, 'netPayCents')
      const r = R3252_2.quotiteSaisissable({ dateAppreciationIn: asOf, remunerationIn: pay, moisDeLaPeriodeIn: BigInt(months), personnesAChargeIn: whole(input.dependants ?? 0, 'dependants') })
      const scale = r.partSaisissable
      const kept = input.rsaCents === undefined ? scale : R3252_5.sommeLaissee({ dateAppreciationIn: asOf, remunerationIn: pay, retenueDemandeeIn: scale, montantForfaitaireRsaIn: amount(input.rsaCents, 'rsaCents') }).retenue
      return {
        thresholdsCents: [r.seuil1, r.seuil2, r.seuil3, r.seuil4, r.seuil5, r.seuil6].map(cents),
        scaleCents: cents(scale),
        attachableCents: cents(kept),
        dependantIncreaseCents: cents(R3252_3.majorationPersonneACharge({ dateAppreciationIn: asOf }).montantAnnuel),
      }
    },
  )
}

// Training report (R6352-23)

/** Deadline of the bilan pédagogique et financier of a training provider: sent before 30 April of the filing year, so 29 April at the latest (R6352-23). Campaign extensions announced by the ministry are not law and not given. */
export function trainingReportDeadline(input: { asOf: string; filingYear: number }): Dated<{ before: string; lastDay: string }> {
  if (!Number.isInteger(input.filingYear) || input.filingYear < 1) throw new RangeError(`filingYear must be a year, got ${input.filingYear}`)
  return dated(input.asOf, R6352_23.texteApplicable, byVersion(`${CT}R6352-23`, { Travailr635223_2008_05_01: 'LEGIARTI000018522306', Travailr635223_2019_11_09: 'LEGIARTI000039355604', Travailr635223_2021_07_08: 'LEGIARTI000043766609' }), (asOf) => {
    const r = R6352_23.echeanceBilan({ dateAppreciationIn: asOf, anneeDepotIn: BigInt(input.filingYear) })
    return { before: iso(r.avantLe), lastDay: iso(r.dernierJour) }
  })
}
