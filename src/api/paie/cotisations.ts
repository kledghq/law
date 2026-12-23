/**
 * Payroll: contributions of the régime général on a payslip. Ceiling of the
 * period (CSS art. R242-2, D242-17, D242-19), maladie, vieillesse,
 * allocations familiales, CSA, FNAL, AT/MP pricing mode, CSG and CRDS,
 * forfait social, versement mobilité, severance pay (contributions, and the
 * CSG and CRDS base of CSS art. L136-1-1, III, 5°).
 *
 * Amounts are integer cents, rates are basis points (1 bp = 0,01 %). The
 * values set by yearly arrêtés (monthly ceiling, SMIC) and by the employer's
 * own notifications (AT/MP rate, local versement mobilité rate) are inputs.
 * No text fixes the rounding of a payslip line: each contribution is rounded
 * to the nearest cent.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import * as Ceiling from '../../generated/Securite_sociale_r242_2.js'
import * as CeilingValues from '../../generated/Securite_sociale_d242_19.js'
import * as DailyCeiling from '../../generated/Securite_sociale_d242_17.js'
import * as OldAge from '../../generated/Securite_sociale_d242_4.js'
import * as Health from '../../generated/Securite_sociale_d242_3.js'
import * as HealthReduction from '../../generated/Securite_sociale_l241_2_1.js'
import * as Family from '../../generated/Securite_sociale_d241_3_1.js'
import * as FamilyReduction from '../../generated/Securite_sociale_l241_6_1.js'
import * as Csa from '../../generated/Securite_sociale_l137_40.js'
import * as AtMp from '../../generated/Securite_sociale_d242_6_2.js'
import * as CsgBase from '../../generated/Securite_sociale_l136_2.js'
import * as Csg from '../../generated/Securite_sociale_l136_8.js'
import * as CsgDeductible from '../../generated/Cgi_154_quinquies.js'
import * as Crds from '../../generated/Ordonnance_96_50_19.js'
import * as ForfaitLiability from '../../generated/Securite_sociale_l137_15.js'
import * as Forfait from '../../generated/Securite_sociale_l137_16.js'
import * as Fnal from '../../generated/Construction_et_de_l_habitation_l813_5.js'
import * as MobilityLiability from '../../generated/General_des_collectivites_territoriales_l2333_64.js'
import * as Mobility from '../../generated/General_des_collectivites_territoriales_l2333_67.js'
import * as Severance from '../../generated/Securite_sociale_l242_1.js'
import * as SeveranceCsg from '../../generated/Securite_sociale_l136_1_1.js'
import * as Rounding from '../../generated/Securite_sociale_l133_10.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, string>

/** The result of a rule with the version of the article that gave it, or no rule. */
function dated<T extends { tag: string }, V>(asOf: string, texte: T, label: string, ids: Versions<T>, result: () => V): Dated<V> {
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const sources: LawSource[] = [art(label, (ids as Record<string, string>)[texte.tag])]
  return { applicable: true, asOf, version: texte.tag, sources, ...result() }
}

const bp = (d: R.Decimal): number => {
  const n = d.num * 10_000n
  if (n % d.den !== 0n) throw new RangeError(`Rate is not a whole number of basis points: ${d.num}/${d.den}`)
  return Number(n / d.den)
}
const fromBp = (n: number, name: string): R.Decimal => {
  if (!Number.isSafeInteger(n) || n < 0 || n > 10_000) throw new RangeError(`${name} must be a whole number of basis points between 0 and 10000, got ${n}`)
  return new R.Decimal(BigInt(n), 10_000n)
}
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}
/** A headcount, zero or more, possibly with decimals (the annual average of CSS art. L130-1), kept to four decimals. */
const headcount = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number, zero or more, got ${x}`)
  return new R.Decimal(BigInt(Math.round(x * 10_000)), 10_000n)
}
const positive = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x <= 0) throw new RangeError(`${name} must be a positive number, got ${x}`)
  return R.Decimal.of(String(x))
}

// Ceiling of the pay period (CSS art. R242-2, D242-17, D242-19)

export interface PeriodCeilingInput {
  asOf: string
  /** Monthly value of the ceiling set by the yearly arrêté. */
  monthlyCeilingCents: number
  /** Pay frequency: monthly, twice a month (50 %), or another one with `monthShare`. */
  frequency?: 'monthly' | 'twice_monthly' | 'other'
  /** For `other`: the part of the monthly value that answers the pay frequency. */
  monthShare?: number
  /** Days of the pay period, days covered by the contract, and days of absence that reduce the ceiling. */
  daysInPeriod: number
  daysEmployed: number
  daysAbsent?: number
  /** Part time, when the employer applies the correction: contractual hours (complementary hours included) and legal or conventional hours, on the same base. */
  partTime?: { contractHours: number; referenceHours: number }
}

const CEILING_IDS: Versions<Ceiling.Texte> = { Securitesocialer2422_2018_01_01: 'LEGIARTI000034668676', Securitesocialer2422_2020_01_01: 'LEGIARTI000039222466' }

/** Ceiling of a pay period: the monthly value for the pay frequency, reduced in proportion of the days employed and not absent, then of part time (CSS art. R242-2, I). */
export function periodCeiling(input: PeriodCeilingInput): Dated<{ ceilingCents: number; frequencyCeilingCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ceiling.texteApplicable({ dateAppreciationIn: asOf })
  const P = Ceiling.Periodicite
  const frequency = input.frequency === 'twice_monthly' ? P.DeuxFoisParMois(null) : input.frequency === 'other' ? P.AutrePeriodicite(positive(input.monthShare ?? NaN, 'monthShare')) : P.Mensuelle(null)
  return dated(input.asOf, texte, 'CSS, art. R242-2, I', CEILING_IDS, () => {
    const r = Ceiling.plafondPeriode({
      dateAppreciationIn: asOf,
      valeurMensuelleIn: money(input.monthlyCeilingCents, 'monthlyCeilingCents'),
      periodiciteIn: frequency,
      joursPeriodeIn: whole(input.daysInPeriod, 'daysInPeriod'),
      joursEmployesIn: whole(input.daysEmployed, 'daysEmployed'),
      joursAbsenceIn: whole(input.daysAbsent ?? 0, 'daysAbsent'),
      correctionTempsPartielIn: input.partTime !== undefined,
      dureeContractuelleIn: positive(input.partTime?.contractHours ?? 1, 'partTime.contractHours'),
      dureeReferenceIn: positive(input.partTime?.referenceHours ?? 1, 'partTime.referenceHours'),
    })
    return { ceilingCents: cents(r.plafond), frequencyCeilingCents: cents(r.plafondPeriodicite) }
  })
}

/** Capped base of a pay period by progressive regularisation: the pay since 1 January within the sum of the period ceilings, less the capped base already retained (CSS art. R242-2, II). */
export function cappedBase(input: { asOf: string; cumulativePayCents: number; cumulativeCeilingsCents: number; previousCappedBaseCents: number }): Dated<{ cumulativeCappedBaseCents: number; periodCappedBaseCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ceiling.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. R242-2, II', CEILING_IDS, () => {
    const r = Ceiling.regularisationProgressive({
      dateAppreciationIn: asOf,
      remunerationsCumuleesIn: money(input.cumulativePayCents, 'cumulativePayCents'),
      plafondsCumulesIn: money(input.cumulativeCeilingsCents, 'cumulativeCeilingsCents'),
      assiettePlafonneeAnterieureIn: money(input.previousCappedBaseCents, 'previousCappedBaseCents'),
    })
    return { cumulativeCappedBaseCents: cents(r.assiettePlafonneeCumulee), periodCappedBaseCents: cents(r.assiettePlafonneePeriode) }
  })
}

/** Hourly, weekly, fortnightly, quarterly and yearly values of the ceiling from its monthly value, each rounded to the euro (CSS art. D242-19). */
export function ceilingValues(input: { asOf: string; monthlyCeilingCents: number; annualHours?: number }): Dated<{ hourlyCents: number; weeklyCents: number; fortnightlyCents: number; quarterlyCents: number; yearlyCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = CeilingValues.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. D242-19', { Securitesocialed24219_2012_01_01: 'LEGIARTI000025103320', Securitesocialed24219_2017_01_01: 'LEGIARTI000033516173' }, () => {
    const r = CeilingValues.valeursPlafond({ dateAppreciationIn: asOf, valeurMensuelleIn: money(input.monthlyCeilingCents, 'monthlyCeilingCents'), heuresAnnuellesIn: whole(input.annualHours ?? 1607, 'annualHours') })
    return { hourlyCents: cents(r.valeurHoraire), weeklyCents: cents(r.valeurHebdomadaire), fortnightlyCents: cents(r.valeurQuinzaine), quarterlyCents: cents(r.valeurTrimestrielle), yearlyCents: cents(r.valeurAnnuelle) }
  })
}

/** Daily value of the ceiling from its monthly value (CSS art. D242-17, IV). */
export function dailyCeiling(input: { asOf: string; monthlyCeilingCents: number; workedDays?: number }): Dated<{ dailyCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = DailyCeiling.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. D242-17', { Securitesocialed24217_2017_01_01: 'LEGIARTI000033516182', Securitesocialed24217_2021_07_30: 'LEGIARTI000043870904' }, () => {
    const r = DailyCeiling.valeurJournaliere({ dateAppreciationIn: asOf, valeurMensuelleIn: money(input.monthlyCeilingCents, 'monthlyCeilingCents'), joursTravaillesIn: whole(input.workedDays ?? 218, 'workedDays') })
    return { dailyCents: cents(r.valeurJournaliere) }
  })
}

// Vieillesse (CSS art. D242-4)

export interface OldAgeContributions {
  cappedEmployerRateBp: number
  cappedEmployeeRateBp: number
  uncappedEmployerRateBp: number
  uncappedEmployeeRateBp: number
  cappedEmployerCents: number
  cappedEmployeeCents: number
  uncappedEmployerCents: number
  uncappedEmployeeCents: number
}

/** Assurance vieillesse: capped and uncapped contributions of the employer and of the employee (CSS art. D242-4). */
export function oldAgeContributions(input: { asOf: string; cappedBaseCents: number; totalBaseCents: number }): Dated<OldAgeContributions> {
  const asOf = day(input.asOf)
  const { texte } = OldAge.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<OldAge.Texte> = { Securitesocialed2424_2015_01_01: 'LEGIARTI000029924557', Securitesocialed2424_2023_12_31: 'LEGIARTI000048852488', Securitesocialed2424_2026_01_01: 'LEGIARTI000053302465' }
  return dated(input.asOf, texte, 'CSS, art. D242-4', ids, () => {
    const r = OldAge.cotisationsVieillesse({ dateAppreciationIn: asOf, assiettePlafonneeIn: money(input.cappedBaseCents, 'cappedBaseCents'), assietteTotaleIn: money(input.totalBaseCents, 'totalBaseCents') })
    return {
      cappedEmployerRateBp: bp(r.tauxPlafonneEmployeur),
      cappedEmployeeRateBp: bp(r.tauxPlafonneSalarie),
      uncappedEmployerRateBp: bp(r.tauxDeplafonneEmployeur),
      uncappedEmployeeRateBp: bp(r.tauxDeplafonneSalarie),
      cappedEmployerCents: cents(r.cotisationPlafonneeEmployeur),
      cappedEmployeeCents: cents(r.cotisationPlafonneeSalarie),
      uncappedEmployerCents: cents(r.cotisationDeplafonneeEmployeur),
      uncappedEmployeeCents: cents(r.cotisationDeplafonneeSalarie),
    }
  })
}

// Maladie (CSS art. D242-3, L241-2-1)

export interface RateReductionInput {
  asOf: string
  /** Pay of the period (base of CSS art. L242-1). */
  payCents: number
  /** SMIC of the same period, computed as for the general reduction, with the SMIC of the period, of 31 December 2023 and of 1 January 2025. */
  smicCents: number
  smicEnd2023Cents: number
  smicStart2025Cents: number
  /** Employer within CSS art. L241-13, II. */
  eligibleEmployer: boolean
}

export interface RateReduction {
  applies: boolean
  reductionBp: number
  /** Pay up to which the reduction applies. */
  payLimitCents: number
}

/** Reduction of 6 points of the employer's maladie rate on pay up to the limit (2,5 SMIC, 2,25 SMIC in 2025); no rule from 2026, the article being repealed (CSS art. L241-2-1, D241-1-2). */
export function healthRateReduction(input: RateReductionInput): Dated<RateReduction> {
  const asOf = day(input.asOf)
  const { texte } = HealthReduction.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<HealthReduction.Texte> = { Securitesocialel24121_2019_01_01: 'LEGIARTI000037947559', Securitesocialel24121_2023_12_28: 'LEGIARTI000048684728', Securitesocialel24121_2025_01_01: 'LEGIARTI000051285461' }
  return dated(input.asOf, texte, 'CSS, art. L241-2-1', ids, () => {
    const r = HealthReduction.reductionTauxMaladie({
      dateAppreciationIn: asOf,
      revenusActiviteIn: money(input.payCents, 'payCents'),
      smicPeriodeIn: money(input.smicCents, 'smicCents'),
      smic31Decembre2023In: money(input.smicEnd2023Cents, 'smicEnd2023Cents'),
      smic1erJanvier2025In: money(input.smicStart2025Cents, 'smicStart2025Cents'),
      employeurEligibleIn: input.eligibleEmployer,
    })
    return { applies: r.reductionApplicable, reductionBp: bp(r.reductionTaux), payLimitCents: cents(r.plafondRevenus) }
  })
}

/** Assurance maladie: 13 % for the employer, less the reduction of art. L241-2-1 when given; 5,50 % for the employee of art. L131-9 only (CSS art. D242-3). */
export function healthContribution(input: { asOf: string; baseCents: number; rateReductionBp?: number; employeeOfL131_9?: boolean }): Dated<{ employerRateBp: number; employeeRateBp: number; employerCents: number; employeeCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Health.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. D242-3', { Securitesocialed2423_2018_03_08: 'LEGIARTI000036679615' }, () => {
    const r = Health.cotisationMaladie({
      dateAppreciationIn: asOf,
      assietteIn: money(input.baseCents, 'baseCents'),
      salarieArticleL131_9In: input.employeeOfL131_9 ?? false,
      reductionTauxEmployeurIn: fromBp(input.rateReductionBp ?? 0, 'rateReductionBp'),
    })
    return { employerRateBp: bp(r.tauxEmployeur), employeeRateBp: bp(r.tauxSalarie), employerCents: cents(r.cotisationEmployeur), employeeCents: cents(r.cotisationSalarie) }
  })
}

export interface ContributionSplit {
  /** The reduction of the rate applies to this pay (the pay does not exceed its limit, and the employer is eligible). */
  reductionApplies: boolean
  /** Limit of pay of the reduction, cents. */
  payLimitCents: number
  /** Employer rate less the points of the reduction, borne on every pay, and its amount. */
  reducedRateBp: number
  reducedCents: number
  /** The points of the reduction, owed on top when the reduction does not apply (0 otherwise), and their amount. */
  complementRateBp: number
  complementCents: number
  /** Sum of the two parts. */
  totalCents: number
}

/** The reduced part and the complement of a contribution whose rate the law reduces by some points, each rounded to the cent. */
function split(applies: boolean, payLimit: R.Money, pointsBp: number, line: (reductionBp: number) => { rate: R.Decimal; amount: R.Money }): ContributionSplit {
  const fullBp = bp(line(0).rate)
  const reduced = line(pointsBp)
  const complement = applies ? null : line(fullBp - pointsBp)
  const complementCents = complement ? cents(complement.amount) : 0
  return {
    reductionApplies: applies,
    payLimitCents: cents(payLimit),
    reducedRateBp: bp(reduced.rate),
    reducedCents: cents(reduced.amount),
    complementRateBp: complement ? bp(complement.rate) : 0,
    complementCents,
    totalCents: cents(reduced.amount) + complementCents,
  }
}

/**
 * Employer maladie contribution in two parts, as URSSAF and the DSN declare
 * it until 2025: the rate reduced by the 6 points of CSS art. L241-2-1 on
 * every pay, and the complement of 6 points on the pay above the limit of
 * the reduction (2,5 SMIC, 2,25 SMIC in 2025) or of an employer outside
 * L241-13, II (CSS art. D242-3, L241-2-1). No rule from 2026, L241-2-1 being
 * repealed: healthContribution gives the single rate.
 */
export function healthContributionSplit(input: RateReductionInput & { baseCents: number }): Dated<ContributionSplit> {
  const asOf = day(input.asOf)
  const health = Health.texteApplicable({ dateAppreciationIn: asOf }).texte
  const reduction = HealthReduction.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (health.tag === 'AucunTexte' || reduction.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = HealthReduction.reductionTauxMaladie({
    dateAppreciationIn: asOf,
    revenusActiviteIn: money(input.payCents, 'payCents'),
    smicPeriodeIn: money(input.smicCents, 'smicCents'),
    smic31Decembre2023In: money(input.smicEnd2023Cents, 'smicEnd2023Cents'),
    smic1erJanvier2025In: money(input.smicStart2025Cents, 'smicStart2025Cents'),
    employeurEligibleIn: input.eligibleEmployer,
  })
  const base = money(input.baseCents, 'baseCents')
  const line = (reductionBp: number) => {
    const c = Health.cotisationMaladie({ dateAppreciationIn: asOf, assietteIn: base, salarieArticleL131_9In: false, reductionTauxEmployeurIn: fromBp(reductionBp, 'reduction') })
    return { rate: c.tauxEmployeur, amount: c.cotisationEmployeur }
  }
  const ids: Versions<HealthReduction.Texte> = { Securitesocialel24121_2019_01_01: 'LEGIARTI000037947559', Securitesocialel24121_2023_12_28: 'LEGIARTI000048684728', Securitesocialel24121_2025_01_01: 'LEGIARTI000051285461' }
  return {
    applicable: true,
    asOf: input.asOf,
    version: reduction.tag,
    sources: [art('CSS, art. L241-2-1', ids[reduction.tag]), art('CSS, art. D242-3', 'LEGIARTI000036679615')],
    ...split(r.reductionApplicable, r.plafondRevenus, bp(r.pointsReduction), line),
  }
}

// Allocations familiales (CSS art. D241-3-1, L241-6-1)

/** Reduction of 1,8 point of the allocations familiales rate on pay up to the limit (3,5 SMIC, 3,3 SMIC in 2025); no rule from 2026, the article being repealed (CSS art. L241-6-1, D241-3-2). */
export function familyRateReduction(input: RateReductionInput): Dated<RateReduction> {
  const asOf = day(input.asOf)
  const { texte } = FamilyReduction.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<FamilyReduction.Texte> = { Securitesocialel24161_2019_01_01: 'LEGIARTI000037947548', Securitesocialel24161_2023_12_28: 'LEGIARTI000048684719', Securitesocialel24161_2025_01_01: 'LEGIARTI000051285453' }
  return dated(input.asOf, texte, 'CSS, art. L241-6-1', ids, () => {
    const r = FamilyReduction.reductionTauxAllocationsFamiliales({
      dateAppreciationIn: asOf,
      revenusActiviteIn: money(input.payCents, 'payCents'),
      smicPeriodeIn: money(input.smicCents, 'smicCents'),
      smic31Decembre2023In: money(input.smicEnd2023Cents, 'smicEnd2023Cents'),
      smic1erJanvier2025In: money(input.smicStart2025Cents, 'smicStart2025Cents'),
      employeurEligibleIn: input.eligibleEmployer,
    })
    return { applies: r.reductionApplicable, reductionBp: bp(r.reductionTaux), payLimitCents: cents(r.plafondRevenus) }
  })
}

/** Allocations familiales: 5,25 % for the employer, less the reduction of art. L241-6-1 when given (CSS art. D241-3-1). */
export function familyContribution(input: { asOf: string; baseCents: number; rateReductionBp?: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Family.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. D241-3-1', { Securitesocialed24131_2018_01_01: 'LEGIARTI000036475197', Securitesocialed24131_2026_01_01: 'LEGIARTI000052196883' }, () => {
    const r = Family.cotisationAllocationsFamiliales({ dateAppreciationIn: asOf, assietteIn: money(input.baseCents, 'baseCents'), reductionTauxIn: fromBp(input.rateReductionBp ?? 0, 'rateReductionBp') })
    return { rateBp: bp(r.taux), contributionCents: cents(r.cotisation) }
  })
}

/**
 * Employer allocations familiales contribution in two parts until 2025: the
 * rate reduced by the 1,8 point of CSS art. L241-6-1 on every pay, and the
 * complement of 1,8 point on the pay above the limit of the reduction (3,5
 * SMIC, 3,3 SMIC in 2025) or of an employer outside L241-13, II (CSS art.
 * D241-3-1, L241-6-1). No rule from 2026, L241-6-1 being repealed:
 * familyContribution gives the single rate.
 */
export function familyContributionSplit(input: RateReductionInput & { baseCents: number }): Dated<ContributionSplit> {
  const asOf = day(input.asOf)
  const family = Family.texteApplicable({ dateAppreciationIn: asOf }).texte
  const reduction = FamilyReduction.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (family.tag === 'AucunTexte' || reduction.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = FamilyReduction.reductionTauxAllocationsFamiliales({
    dateAppreciationIn: asOf,
    revenusActiviteIn: money(input.payCents, 'payCents'),
    smicPeriodeIn: money(input.smicCents, 'smicCents'),
    smic31Decembre2023In: money(input.smicEnd2023Cents, 'smicEnd2023Cents'),
    smic1erJanvier2025In: money(input.smicStart2025Cents, 'smicStart2025Cents'),
    employeurEligibleIn: input.eligibleEmployer,
  })
  const base = money(input.baseCents, 'baseCents')
  const line = (reductionBp: number) => {
    const c = Family.cotisationAllocationsFamiliales({ dateAppreciationIn: asOf, assietteIn: base, reductionTauxIn: fromBp(reductionBp, 'reduction') })
    return { rate: c.taux, amount: c.cotisation }
  }
  const ids: Versions<FamilyReduction.Texte> = { Securitesocialel24161_2019_01_01: 'LEGIARTI000037947548', Securitesocialel24161_2023_12_28: 'LEGIARTI000048684719', Securitesocialel24161_2025_01_01: 'LEGIARTI000051285453' }
  return {
    applicable: true,
    asOf: input.asOf,
    version: reduction.tag,
    sources: [art('CSS, art. L241-6-1', ids[reduction.tag]), art('CSS, art. D241-3-1', 'LEGIARTI000036475197')],
    ...split(r.reductionApplicable, r.plafondRevenus, bp(r.pointsReduction), line),
  }
}

// Contribution solidarité autonomie (CSS art. L137-40), FNAL (CCH art. L813-5), AT/MP (CSS art. D242-6-2)

/** Contribution solidarité autonomie of the employer: 0,3 % of the maladie base (CSS art. L137-40, from 2021). */
export function solidarityAutonomyContribution(input: { asOf: string; baseCents: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Csa.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. L137-40', { Securitesocialel13740_2021_01_01: 'LEGIARTI000042675240' }, () => {
    const r = Csa.contributionSolidariteAutonomie({ dateAppreciationIn: asOf, assietteIn: money(input.baseCents, 'baseCents') })
    return { rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

/** FNAL: 0,1 % of the capped base under 50 employees (20 in 2019) and for agricultural employers, 0,5 % of the whole base otherwise (CCH art. L813-5, from September 2019). */
export function fnalContribution(input: { asOf: string; headcount: number; agriculturalEmployer?: boolean; cappedBaseCents: number; totalBaseCents: number }): Dated<{ capped: boolean; headcountThreshold: number; rateBp: number; baseCents: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fnal.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<Fnal.Texte> = { Constructionetdelhabitationl8135_2019_09_01: 'LEGIARTI000038815002', Constructionetdelhabitationl8135_2020_01_01: 'LEGIARTI000038839912' }
  return dated(input.asOf, texte, 'CCH, art. L813-5', ids, () => {
    const r = Fnal.contributionFnal({
      dateAppreciationIn: asOf,
      effectifIn: headcount(input.headcount, 'headcount'),
      employeurAgricoleIn: input.agriculturalEmployer ?? false,
      assiettePlafonneeIn: money(input.cappedBaseCents, 'cappedBaseCents'),
      assietteTotaleIn: money(input.totalBaseCents, 'totalBaseCents'),
    })
    return { capped: r.plafonnee, headcountThreshold: Number(r.seuilEffectif), rateBp: bp(r.taux), baseCents: cents(r.assiette), contributionCents: cents(r.contribution) }
  })
}

/** How the AT/MP rate of an employer is set, by headcount: collective under 20, mixed from 20 to 149, individual from 150. The rate itself is notified to each establishment (CSS art. D242-6-2). */
export function workAccidentPricingMode(input: { asOf: string; headcount: number }): Dated<{ mode: 'collective' | 'mixed' | 'individual' }> {
  const asOf = day(input.asOf)
  const { texte } = AtMp.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. D242-6-2', { Securitesocialed24262_2018_01_01: 'LEGIARTI000034668407' }, () => {
    const r = AtMp.modeTarification({ dateAppreciationIn: asOf, effectifIn: headcount(input.headcount, 'headcount') })
    const mode = ({ Collective: 'collective', Mixte: 'mixed', Individuelle: 'individual' } as const)[r.mode.tag]
    return { mode }
  })
}

// CSG and CRDS (CSS art. L136-2, L136-8; CGI art. 154 quinquies; ordonnance 96-50 art. 19)

/** Base of the CSG and CRDS on pay: the pay less 1,75 % on its part up to 4 ceilings of the same period, plus the income taken without reduction (CSS art. L136-2, I). */
export function csgBase(input: { asOf: string; payCents: number; otherIncomeCents?: number; ceilingCents: number }): Dated<{ baseCents: number; reductionCents: number; reducedPartCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = CsgBase.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. L136-2, I', { Securitesocialel1362_2018_09_01: 'LEGIARTI000037074485', Securitesocialel1362_2020_12_16: 'LEGIARTI000042683568' }, () => {
    const r = CsgBase.assietteCsg({
      dateAppreciationIn: asOf,
      revenusAvecReductionIn: money(input.payCents, 'payCents'),
      revenusSansReductionIn: money(input.otherIncomeCents ?? 0, 'otherIncomeCents'),
      plafondIn: money(input.ceilingCents, 'ceilingCents'),
    })
    return { baseCents: cents(r.assiette), reductionCents: cents(r.reduction), reducedPartCents: cents(r.partReduite) }
  })
}

export type CsgIncome = 'activity' | 'unemployment' | 'sick_pay' | 'pension'

const CSG_IDS: Versions<Csg.Texte> = {
  Securitesocialel1368_2019_01_01: 'LEGIARTI000037947799',
  Securitesocialel1368_2019_12_28: 'LEGIARTI000041398360',
  Securitesocialel1368_2020_12_16: 'LEGIARTI000042683546',
  Securitesocialel1368_2025_07_01: 'LEGIARTI000051287395',
  Securitesocialel1368_2025_12_31: 'LEGIARTI000053278668',
  Securitesocialel1368_2026_06_27: 'LEGIARTI000054336623',
}

/** CSG on a base: 9,2 % on pay, 6,2 % on unemployment benefits and sick pay, 8,3 % on pensions (full rates of CSS art. L136-8, I and II; the reduced rates by taxable income are not written). */
export function csgContribution(input: { asOf: string; income?: CsgIncome; baseCents: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Csg.texteApplicable({ dateAppreciationIn: asOf })
  const C = Csg.CategorieRevenu
  const category = { activity: C.RevenusActivite, unemployment: C.AllocationsChomage, sick_pay: C.IndemnitesJournalieres, pension: C.PensionsRetraiteInvalidite }[input.income ?? 'activity']
  return dated(input.asOf, texte, 'CSS, art. L136-8', CSG_IDS, () => {
    const r = Csg.contributionSocialeGeneralisee({ dateAppreciationIn: asOf, categorieIn: category(null), assietteIn: money(input.baseCents, 'baseCents') })
    return { rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

/** Part of the CSG deductible from the taxable income and part that is not: 6,8 points on pay; 3,8, 4,2 or 5,9 points on replacement income by its rate (CGI art. 154 quinquies, I). */
export function csgDeductibleSplit(input: { asOf: string; replacementIncome?: boolean; rateBp: number; baseCents: number }): Dated<{ deductibleBp: number; nonDeductibleBp: number; deductibleCents: number; nonDeductibleCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = CsgDeductible.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<CsgDeductible.Texte> = { Cgi154quinquies2018_12_27: 'LEGIARTI000037995064', Cgi154quinquies2019_10_01: 'LEGIARTI000038836652', Cgi154quinquies2023_03_11: 'LEGIARTI000047288608', Cgi154quinquies2026_06_27: 'LEGIARTI000054336634' }
  return dated(input.asOf, texte, 'CGI, art. 154 quinquies, I', ids, () => {
    const r = CsgDeductible.csgDeductible({
      dateAppreciationIn: asOf,
      revenuDeRemplacementIn: input.replacementIncome ?? false,
      tauxContributionIn: fromBp(input.rateBp, 'rateBp'),
      assietteIn: money(input.baseCents, 'baseCents'),
    })
    return { deductibleBp: bp(r.pointsDeductibles), nonDeductibleBp: bp(r.pointsNonDeductibles), deductibleCents: cents(r.contributionDeductible), nonDeductibleCents: cents(r.contributionNonDeductible) }
  })
}

/** CRDS: 0,5 % of the CSG base; not deductible from the taxable income (ordonnance n° 96-50 du 24 janvier 1996, art. 14 and 19). */
export function crdsContribution(input: { asOf: string; baseCents: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Crds.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'Ordonnance n° 96-50 du 24 janvier 1996, art. 19', { Ordonnance965019_2010_05_13: 'LEGIARTI000022209279', Ordonnance965019_2020_01_01: 'LEGIARTI000041466982' }, () => {
    const r = Crds.contributionRemboursementDetteSociale({ dateAppreciationIn: asOf, assietteIn: money(input.baseCents, 'baseCents') })
    return { rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

// Forfait social (CSS art. L137-15, L137-16)

export type ForfaitSocialSum = 'supplementary_benefits' | 'profit_sharing' | 'incentive_bonus' | 'savings_plan_payment' | 'agreed_termination' | 'other'

/** Whether a sum paid by the employer, excluded from contributions and subject to CSG, bears the forfait social, by its nature, the headcount and the obligation to set up participation (from 2019; before, participation, intéressement and savings plan payments always bear it) (CSS art. L137-15, from 2016). */
export function forfaitSocialLiability(input: { asOf: string; sum: ForfaitSocialSum; headcount: number; participationRequired: boolean }): Dated<{ liable: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = ForfaitLiability.texteApplicable({ dateAppreciationIn: asOf })
  const N = ForfaitLiability.NatureSomme
  const nature = { supplementary_benefits: N.PrevoyanceComplementaire, profit_sharing: N.Participation, incentive_bonus: N.Interessement, savings_plan_payment: N.VersementPlanEpargne, agreed_termination: N.RuptureConventionnelle, other: N.AutreSomme }[input.sum]
  const ids: Versions<ForfaitLiability.Texte> = { Securitesocialel13715_2016_01_01: 'LEGIARTI000031843575', Securitesocialel13715_2018_09_01: 'LEGIARTI000037074849', Securitesocialel13715_2018_12_24: 'LEGIARTI000038037421', Securitesocialel13715_2019_01_01: 'LEGIARTI000037947840', Securitesocialel13715_2020_01_01: 'LEGIARTI000038610242', Securitesocialel13715_2022_01_01: 'LEGIARTI000044626648', Securitesocialel13715_2023_09_01: 'LEGIARTI000047452686' }
  return dated(input.asOf, texte, 'CSS, art. L137-15', ids, () => {
    const r = ForfaitLiability.assujettissementForfaitSocial({ dateAppreciationIn: asOf, natureIn: nature(null), effectifIn: headcount(input.headcount, 'headcount'), obligationParticipationIn: input.participationRequired })
    return { liable: r.assujetti }
  })
}

export type ForfaitSocialCategory = 'standard' | 'supplementary_benefits' | 'cooperative_participation_reserve' | 'company_shares_matching' | 'company_shares_unilateral' | 'retirement_savings_sme' | 'first_agreement_sme'

/** Forfait social on a base: 20 %, 8 % (prévoyance, SCOP reserve; until 2018 also participation and intéressement of a company not bound to participation in the six years of a first agreement, category first_agreement_sme), 10 % (employer's payments to buy the company's shares, from 2019; unilateral payments from 31 December 2020) or 16 % (retirement savings invested in SMEs) (CSS art. L137-16, from 8 August 2015). */
export function forfaitSocial(input: { asOf: string; category?: ForfaitSocialCategory; baseCents: number }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Forfait.texteApplicable({ dateAppreciationIn: asOf })
  const C = Forfait.CategorieForfait
  const category = {
    standard: C.DroitCommun,
    supplementary_benefits: C.PrevoyanceComplementaire,
    cooperative_participation_reserve: C.ReserveParticipationCooperative,
    company_shares_matching: C.AbondementTitresEntreprise,
    company_shares_unilateral: C.VersementUnilateralTitresEntreprise,
    retirement_savings_sme: C.EpargneRetraiteTitresPme,
    first_agreement_sme: C.PremierAccordParticipationInteressement,
  }[input.category ?? 'standard']
  const ids: Versions<Forfait.Texte> = { Securitesocialel13716_2015_08_08: 'LEGIARTI000031012057', Securitesocialel13716_2019_01_01: 'LEGIARTI000037947832', Securitesocialel13716_2019_10_01: 'LEGIARTI000038611100', Securitesocialel13716_2020_12_31: 'LEGIARTI000042915221', Securitesocialel13716_2022_01_01: 'LEGIARTI000044626637' }
  return dated(input.asOf, texte, 'CSS, art. L137-16', ids, () => {
    const r = Forfait.forfaitSocial({ dateAppreciationIn: asOf, categorieIn: category(null), assietteIn: money(input.baseCents, 'baseCents') })
    return { rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

// Versement mobilité (CGCT art. L2333-64, L2333-67), outside Île-de-France

/** Whether an employer can owe the versement mobilité where it is set up: 11 employees or more in the zone, unless exempt; and the part due (dispense and reductions after crossing the threshold, 2019 wording only) (CGCT art. L2333-64). */
export function mobilityPaymentLiability(input: { asOf: string; headcount: number; recognisedSocialNonProfit?: boolean; intermediaryAssociation?: boolean; yearRankSinceThreshold?: number }): Dated<{ liable: boolean; exempt: boolean; dueShareBp: number }> {
  const asOf = day(input.asOf)
  const { texte } = MobilityLiability.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<MobilityLiability.Texte> = {
    Generaldescollectivitesterritorialesl233364_2016_01_01: 'LEGIARTI000031843605',
    Generaldescollectivitesterritorialesl233364_2020_01_01: 'LEGIARTI000039802375',
    Generaldescollectivitesterritorialesl233364_2020_12_31: 'LEGIARTI000042913444',
  }
  return dated(input.asOf, texte, 'CGCT, art. L2333-64', ids, () => {
    const r = MobilityLiability.assujettissementVersementMobilite({
      dateAppreciationIn: asOf,
      effectifIn: headcount(input.headcount, 'headcount'),
      organismeSocialReconnuUtilitePubliqueIn: input.recognisedSocialNonProfit ?? false,
      associationIntermediaireIn: input.intermediaryAssociation ?? false,
      rangAnneeFranchissementIn: whole(input.yearRankSinceThreshold ?? 0, 'yearRankSinceThreshold'),
    })
    return { liable: r.assujetti, exempt: r.exonere, dueShareBp: bp(r.fractionDue) }
  })
}

export interface MobilityPaymentInput {
  asOf: string
  baseCents: number
  /** Rate voted by the mobility authority. */
  rateBp: number
  /** Part due, from `mobilityPaymentLiability`; the whole by default. */
  dueShareBp?: number
  /** Facts that set the highest rate the authority may vote. */
  population: number
  infrastructureDecided?: boolean
  canIncrease?: boolean
  touristCommune?: boolean
}

/** Versement mobilité: the base times the local rate, and the highest rate the law allows the authority, to check the rate received (CGCT art. L2333-67). */
export function mobilityPayment(input: MobilityPaymentInput): Dated<{ paymentCents: number; maxRateBp: number; rateWithinLimit: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Mobility.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<Mobility.Texte> = {
    Generaldescollectivitesterritorialesl233367_2017_01_01: 'LEGIARTI000033816774',
    Generaldescollectivitesterritorialesl233367_2019_12_27: 'LEGIARTI000039802359',
    Generaldescollectivitesterritorialesl233367_2022_01_01: 'LEGIARTI000043343028',
  }
  return dated(input.asOf, texte, 'CGCT, art. L2333-67', ids, () => {
    const r = Mobility.versementMobilite({
      dateAppreciationIn: asOf,
      assietteIn: money(input.baseCents, 'baseCents'),
      tauxIn: fromBp(input.rateBp, 'rateBp'),
      fractionDueIn: fromBp(input.dueShareBp ?? 10_000, 'dueShareBp'),
      populationIn: whole(input.population, 'population'),
      infrastructureDecideeIn: input.infrastructureDecided ?? false,
      faculteMajorationIn: input.canIncrease ?? false,
      communeTouristiqueIn: input.touristCommune ?? false,
    })
    return { paymentCents: cents(r.versement), maxRateBp: bp(r.tauxMaximal), rateWithinLimit: r.tauxDansLaLimite }
  })
}

/**
 * Highest rate of the versement mobilité a mobility authority may vote, by
 * the population of its area and the facts L2333-67 names (CGCT art.
 * L2333-67). The rate actually voted is a local deliberation, which LEGI
 * does not hold: the caller supplies it to `mobilityPayment`.
 */
export function mobilityPaymentMaxRate(input: { asOf: string; population: number; infrastructureDecided?: boolean; canIncrease?: boolean; touristCommune?: boolean }): Dated<{ maxRateBp: number }> {
  const r = mobilityPayment({ asOf: input.asOf, baseCents: 0, rateBp: 0, population: input.population, infrastructureDecided: input.infrastructureDecided, canIncrease: input.canIncrease, touristCommune: input.touristCommune })
  if (!r.applicable) return r
  return { applicable: true, asOf: r.asOf, version: r.version, sources: r.sources, maxRateBp: r.maxRateBp }
}

// Severance pay (CSS art. L242-1, II, 7°)

/** Severance pay: the part not taxable is excluded from contributions within 2 yearly ceilings; nothing is excluded above 10 yearly ceilings (5 for a corporate officer, or for both together) (CSS art. L242-1, II, 7°). */
export function severancePayBase(input: { asOf: string; severanceCents: number; officerTerminationCents?: number; nonTaxableCents: number; yearlyCeilingCents: number }): Dated<{ fullySubject: boolean; excludedCents: number; subjectCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Severance.texteApplicable({ dateAppreciationIn: asOf })
  const ids: Versions<Severance.Texte> = {
    Securitesocialel2421_2018_09_01: 'LEGIARTI000037074487',
    Securitesocialel2421_2019_10_01: 'LEGIARTI000038836902',
    Securitesocialel2421_2022_01_01: 'LEGIARTI000044626664',
    Securitesocialel2421_2023_09_01: 'LEGIARTI000047452667',
    Securitesocialel2421_2023_12_28: 'LEGIARTI000048684738',
    Securitesocialel2421_2025_02_16: 'LEGIARTI000051218352',
    Securitesocialel2421_2025_12_31: 'LEGIARTI000053282401',
  }
  return dated(input.asOf, texte, 'CSS, art. L242-1, II, 7°', ids, () => {
    const r = Severance.indemnitesRupture({
      dateAppreciationIn: asOf,
      indemnitesRuptureIn: money(input.severanceCents, 'severanceCents'),
      indemnitesCessationFonctionsIn: money(input.officerTerminationCents ?? 0, 'officerTerminationCents'),
      partNonImposableIn: money(input.nonTaxableCents, 'nonTaxableCents'),
      plafondAnnuelIn: money(input.yearlyCeilingCents, 'yearlyCeilingCents'),
    })
    return { fullySubject: r.integralementAssujetties, excludedCents: cents(r.partExclue), subjectCents: cents(r.partAssujettie) }
  })
}

// CSG and CRDS on severance pay (CSS art. L136-1-1, III, 5°)

export interface SeveranceCsgBaseInput {
  /** Day of the payment. */
  asOf: string
  /** Indemnities paid on the termination of the employment contract. */
  severanceCents: number
  /** Amount of the indemnity set by the collective agreement, the branch agreement or the law. */
  legalOrConventionalCents: number
  /** Part of those indemnities that is not taxable income (CGI art. 80 duodecies). */
  nonTaxableCents: number
  /** Indemnities of forced departure of a corporate officer, and their part not taxable. */
  officerTerminationCents?: number
  officerNonTaxableCents?: number
  /** Yearly ceiling of the social security (PASS) of the year of the payment. */
  yearlyCeilingCents: number
}

const SEVERANCE_CSG_IDS: Versions<SeveranceCsg.Texte> = {
  Securitesocialel13611_2024_12_01: 'LEGIARTI000046454956',
  Securitesocialel13611_2025_02_16: 'LEGIARTI000051218225',
  Securitesocialel13611_2025_03_01: 'LEGIARTI000051284754',
  Securitesocialel13611_2025_12_31: 'LEGIARTI000053282440',
  Securitesocialel13611_2026_10_22: 'LEGIARTI000055004433',
}

/**
 * The part of severance pay outside the base of the CSG (and of the CRDS,
 * which shares it): the indemnities are excluded within the legal or
 * conventional amount and the part excluded from contributions (CSS art.
 * L242-1, II, 7°); a corporate officer's indemnity within its part not
 * taxable and the rest of 2 PASS. Nothing is excluded above 10 PASS, or 5
 * PASS for the whole when an officer's indemnity is paid (CSS art. L136-1-1,
 * III, 5°).
 */
export function severanceCsgBase(input: SeveranceCsgBaseInput): Dated<{ fullySubject: boolean; wholeSumSubject: boolean; excludedSeveranceCents: number; excludedOfficerCents: number; excludedCents: number; subjectCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = SeveranceCsg.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. L136-1-1, III, 5°', SEVERANCE_CSG_IDS, () => {
    const r = SeveranceCsg.indemnitesRupture({
      dateAppreciationIn: asOf,
      indemnitesRuptureIn: money(input.severanceCents, 'severanceCents'),
      montantLegalOuConventionnelIn: money(input.legalOrConventionalCents, 'legalOrConventionalCents'),
      partNonImposableRuptureIn: money(input.nonTaxableCents, 'nonTaxableCents'),
      indemnitesCessationFonctionsIn: money(input.officerTerminationCents ?? 0, 'officerTerminationCents'),
      partNonImposableCessationIn: money(input.officerNonTaxableCents ?? 0, 'officerNonTaxableCents'),
      plafondAnnuelIn: money(input.yearlyCeilingCents, 'yearlyCeilingCents'),
    })
    return {
      fullySubject: r.ruptureIntegralementAssujetties,
      wholeSumSubject: r.masseIntegralementAssujettie,
      excludedSeveranceCents: cents(r.partExclueRupture),
      excludedOfficerCents: cents(r.partExclueCessation),
      excludedCents: cents(r.partExclue),
      subjectCents: cents(r.partAssujettie),
    }
  })
}

// Declared amounts (CSS art. L133-10)

/** A contribution or its base as declared to the URSSAF: rounded to the nearest euro, 0,50 counting as 1. Payslip lines stay in cents (CSS art. L133-10). */
export function declaredAmount(input: { asOf: string; amountCents: number }): Dated<{ roundedCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Rounding.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CSS, art. L133-10', { Securitesocialel13310_2015_01_01: 'LEGIARTI000029956107' }, () => {
    const r = Rounding.arrondiDeclaration({ dateAppreciationIn: asOf, montantIn: money(input.amountCents, 'amountCents') })
    return { roundedCents: cents(r.montantArrondi) }
  })
}
