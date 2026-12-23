/**
 * Payroll: reductions of employer and employee contributions.
 *
 * Réduction générale des cotisations patronales (CSS L241-13, D241-7 to
 * D241-11), overtime (CSS L241-17, D241-21, L241-18, L241-18-1, D241-24;
 * CGI 81 quater), apprentices (code du travail L6243-2, D6243-5) and the
 * age and pay ceiling of the home-help exemption (CSS D241-5).
 *
 * `asOf` is a day of the employment period, not the day of computation.
 * The SMIC, the rates of contributions and the headcount are inputs.
 * Rates and coefficients are plain numbers (0.3194 for 31,94 %).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import * as L24113 from '../../generated/Securite_sociale_l241_13.js'
import * as D2417 from '../../generated/Securite_sociale_d241_7.js'
import * as D2418 from '../../generated/Securite_sociale_d241_8.js'
import * as D2419 from '../../generated/Securite_sociale_d241_9.js'
import * as D24110 from '../../generated/Securite_sociale_d241_10.js'
import * as D24111 from '../../generated/Securite_sociale_d241_11.js'
import * as D24121 from '../../generated/Securite_sociale_d241_21.js'
import * as L24117 from '../../generated/Securite_sociale_l241_17.js'
import * as D24124 from '../../generated/Securite_sociale_d241_24.js'
import * as L24118 from '../../generated/Securite_sociale_l241_18.js'
import * as L241181 from '../../generated/Securite_sociale_l241_18_1.js'
import * as D2415 from '../../generated/Securite_sociale_d241_5.js'
import * as Cgi81Quater from '../../generated/Cgi_81_quater.js'
import * as D62435 from '../../generated/Travail_d6243_5.js'
import * as L62432 from '../../generated/Travail_l6243_2.js'
import { complementaryPensionRates } from './autres.js'

// Versions of the law (Texte enumeration of each module) and their LEGIARTI

const IDS: Record<string, readonly [string, string]> = {
  Securitesocialel24113_2019_01_01: ['CSS, art. L241-13', 'LEGIARTI000037947519'],
  Securitesocialel24113_2019_08_23: ['CSS, art. L241-13', 'LEGIARTI000038952255'],
  Securitesocialel24113_2019_09_01: ['CSS, art. L241-13', 'LEGIARTI000038834546'],
  Securitesocialel24113_2021_01_01: ['CSS, art. L241-13', 'LEGIARTI000042912368'],
  Securitesocialel24113_2025_02_28: ['CSS, art. L241-13', 'LEGIARTI000051285243'],
  Securitesocialel24113_2025_12_31: ['CSS, art. L241-13', 'LEGIARTI000053284930'],
  Securitesocialel24113_2026_01_01: ['CSS, art. L241-13', 'LEGIARTI000053280526'],
  Securitesocialel24113_2028_01_01: ['CSS, art. L241-13', 'LEGIARTI000054466849'],
  Securitesocialed2417_2019_01_01: ['CSS, art. D241-7', 'LEGIARTI000038043333'],
  Securitesocialed2417_2020_01_01: ['CSS, art. D241-7', 'LEGIARTI000041460935'],
  Securitesocialed2417_2020_02_27: ['CSS, art. D241-7', 'LEGIARTI000041639738'],
  Securitesocialed2417_2020_12_30: ['CSS, art. D241-7', 'LEGIARTI000042869486'],
  Securitesocialed2417_2022_01_01: ['CSS, art. D241-7', 'LEGIARTI000044944431'],
  Securitesocialed2417_2023_01_01: ['CSS, art. D241-7', 'LEGIARTI000046843821'],
  Securitesocialed2417_2023_08_24: ['CSS, art. D241-7', 'LEGIARTI000047987478'],
  Securitesocialed2417_2023_12_31: ['CSS, art. D241-7', 'LEGIARTI000048852497'],
  Securitesocialed2417_2025_04_07: ['CSS, art. D241-7', 'LEGIARTI000051434526'],
  Securitesocialed2417_2026_01_01: ['CSS, art. D241-7', 'LEGIARTI000053302444'],
  Securitesocialed2417_2026_06_15: ['CSS, art. D241-7', 'LEGIARTI000054252241'],
  Securitesocialed2417_2026_11_11: ['CSS, art. D241-7', 'LEGIARTI000055077174'],
  Securitesocialed2418_2012_09_24: ['CSS, art. D241-8', 'LEGIARTI000026406992'],
  Securitesocialed2418_2026_06_15: ['CSS, art. D241-8', 'LEGIARTI000054252229'],
  Securitesocialed2419_2012_09_24: ['CSS, art. D241-9', 'LEGIARTI000026406988'],
  Securitesocialed24110_2017_01_01: ['CSS, art. D241-10', 'LEGIARTI000033606427'],
  Securitesocialed24110_2026_01_01: ['CSS, art. D241-10', 'LEGIARTI000052196854'],
  Securitesocialed24110_2026_06_15: ['CSS, art. D241-10', 'LEGIARTI000054252223'],
  Securitesocialed24111_2015_01_01: ['CSS, art. D241-11', 'LEGIARTI000030067265'],
  Securitesocialed24111_2023_08_24: ['CSS, art. D241-11', 'LEGIARTI000047987509'],
  Securitesocialed24121_2019_01_01: ['CSS, art. D241-21', 'LEGIARTI000038056813'],
  Securitesocialel24117_2019_01_01: ['CSS, art. L241-17', 'LEGIARTI000037947458'],
  Securitesocialed24124_2012_09_01: ['CSS, art. D241-24', 'LEGIARTI000026407027'],
  Securitesocialed24124_2025_04_07: ['CSS, art. D241-24', 'LEGIARTI000051434562'],
  Securitesocialel24118_2019_01_01: ['CSS, art. L241-18', 'LEGIARTI000037947448'],
  Securitesocialel24118_2020_01_01: ['CSS, art. L241-18', 'LEGIARTI000038610232'],
  Securitesocialel241181_2022_12_25: ['CSS, art. L241-18-1', 'LEGIARTI000046982267'],
  Securitesocialel241181_2025_12_31: ['CSS, art. L241-18-1', 'LEGIARTI000053278678'],
  Securitesocialed2415_2011_07_01: ['CSS, art. D241-5', 'LEGIARTI000023397630'],
  Securitesocialed2415_2023_09_01: ['CSS, art. D241-5', 'LEGIARTI000047634579'],
  Securitesocialed2415_2026_04_11: ['CSS, art. D241-5', 'LEGIARTI000053789256'],
  Cgi81quater2019_01_01: ['CGI, art. 81 quater', 'LEGIARTI000037995061'],
  Cgi81quater2020_04_26: ['CGI, art. 81 quater', 'LEGIARTI000041822851'],
  Cgi81quater2022_08_18: ['CGI, art. 81 quater', 'LEGIARTI000046195916'],
  Travaild62435_2019_01_01: ['Code du travail, art. D6243-5', 'LEGIARTI000038027062'],
  Travaild62435_2025_03_31: ['Code du travail, art. D6243-5', 'LEGIARTI000051400212'],
  Travaill62432_2019_01_01: ['Code du travail, art. L6243-2', 'LEGIARTI000037947681'],
  Travaill62432_2025_03_01: ['Code du travail, art. L6243-2', 'LEGIARTI000051284811'],
}

const NONE = 'AucunTexte'

/** Sources of the versions named, or null when one of them is no text. */
function sourcesOf(...tags: string[]): LawSource[] | null {
  const out: LawSource[] = []
  for (const tag of tags) {
    if (tag === NONE) return null
    const s = IDS[tag]
    if (!s) throw new Error(`Unknown version of the law: ${tag}`)
    out.push(art(s[0], s[1]))
  }
  return out
}

const rate = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0 || /e/i.test(String(x))) throw new RangeError(`${name} must be a non-negative decimal number, got ${x}`)
  return R.Decimal.of(String(x))
}

/** A Catala decimal as a number, rounded to `places` decimals (half up). */
const num = (d: R.Decimal, places = 4): number => {
  const scale = 10n ** BigInt(places)
  const n = d.num * scale * 2n + d.den
  const q = n / (d.den * 2n)
  return Number(n < 0n && n % (d.den * 2n) !== 0n ? q - 1n : q) / Number(scale)
}

const headcount = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// Réduction générale des cotisations patronales

/**
 * Rate of the FNAL contribution of the employer: 'reduced' is the rate of
 * the 1° of article L813-5 of the code de la construction et de
 * l'habitation (0,10 %, employers under 50 employees; under 20 before
 * 2020), 'full' the rate of its 2° (0,50 %).
 */
export type FnalRate = 'reduced' | 'full'

const fnal = (f: FnalRate): D2417.TauxFnal => {
  if (f === 'reduced') return D2417.TauxFnal.FnalPremier(null)
  if (f === 'full') return D2417.TauxFnal.FnalSecond(null)
  throw new RangeError(`fnal must be 'reduced' or 'full', got ${String(f)}`)
}

const effective = (x: number | undefined): R.Option<R.Decimal> => (x === undefined ? R.absent : R.present(rate(x, 'effectiveRatesSum')))

/**
 * Employees of article D241-10: hours of equivalence of road transport
 * (1° or 2° of article D3312-45 of the code des transports), temporary
 * work (indemnité compensatrice de congé payé), paid-leave funds, and
 * paid-leave funds of road transport.
 */
export type GeneralReductionCategory =
  | 'equivalence_45'
  | 'equivalence_40'
  | 'temporary_work'
  | 'paid_leave_fund'
  | 'paid_leave_fund_equivalence_45'
  | 'paid_leave_fund_equivalence_40'

const CATEGORY: Record<GeneralReductionCategory, D24110.Categorie> = {
  equivalence_45: D24110.Categorie.EquivalencePremier(null),
  equivalence_40: D24110.Categorie.EquivalenceSecond(null),
  temporary_work: D24110.Categorie.IndemniteCompensatriceDeConge(null),
  paid_leave_fund: D24110.Categorie.CaisseDeConges(null),
  paid_leave_fund_equivalence_45: D24110.Categorie.CaisseDeCongesEquivalencePremier(null),
  paid_leave_fund_equivalence_40: D24110.Categorie.CaisseDeCongesEquivalenceSecond(null),
}

/**
 * Maximal value of the coefficient (D241-7, I): T until 2025; Tmin + Tdelta
 * from 2026. `effectiveRatesSum` is the sum of the employer rates in the
 * scope of the reduction when it is lower than the value of the decree.
 */
export function generalReductionMaximum(input: { asOf: string; fnal: FnalRate; effectiveRatesSum?: number }): Dated<{ tMin: number; tDelta: number; maximum: number }> {
  const asOf = day(input.asOf)
  const texte = D2417.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D2417.valeurMaximale({ dateAppreciationIn: asOf, fnalIn: fnal(input.fnal), sommeTauxEffectifsIn: effective(input.effectiveRatesSum) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, tMin: num(r.tMin), tDelta: num(r.tDelta), maximum: num(r.valeurMaximale) }
}

export interface MinimumWageInput {
  asOf: string
  period: 'year' | 'month'
  /** Hourly SMIC to retain, cents. */
  hourlySmicCents: number
  /** Contractual working time over the legal one, 1 for full time. */
  workingTimeShare?: number
  /** Days of an annual day-based agreement (forfait en jours), if any. */
  dayAgreementDays?: number
  /** Month with an absence: pay due, and pay had the employee been present. */
  absence?: { payDueCents: number; payWithoutAbsenceCents: number }
  /** Overtime and complementary hours paid in the period. */
  overtimeHours?: number
}

/**
 * SMIC of reference of the general reduction (D241-7, II; IV from 2026):
 * 1 820 hours a year or a twelfth a month, prorated for part time, day
 * agreements under 218 days and absences, plus overtime hours.
 */
export function generalReductionMinimumWage(input: MinimumWageInput): Dated<{ minimumWageCents: number }> {
  const asOf = day(input.asOf)
  const texte = D2417.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  if (input.period !== 'year' && input.period !== 'month') throw new RangeError(`period must be 'year' or 'month', got ${String(input.period)}`)
  const r = D2417.salaireMinimum({
    dateAppreciationIn: asOf,
    periodeIn: input.period === 'year' ? D2417.Periode.Annee(null) : D2417.Periode.Mois(null),
    smicHoraireIn: money(input.hourlySmicCents, 'hourlySmicCents'),
    quotiteIn: rate(input.workingTimeShare ?? 1, 'workingTimeShare'),
    joursForfaitIn: input.dayAgreementDays === undefined ? R.absent : R.present(headcount(input.dayAgreementDays, 'dayAgreementDays')),
    remunerationDueIn: money(input.absence?.payDueCents ?? 0, 'absence.payDueCents'),
    remunerationSansAbsenceIn: money(input.absence?.payWithoutAbsenceCents ?? 0, 'absence.payWithoutAbsenceCents'),
    heuresSupplementairesIn: rate(input.overtimeHours ?? 0, 'overtimeHours'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, minimumWageCents: cents(r.salaireMinimum) }
}

export interface GeneralReductionInput {
  asOf: string
  fnal: FnalRate
  effectiveRatesSum?: number
  /** SMIC of reference of the period, cents (generalReductionMinimumWage). */
  minimumWageCents: number
  /** Gross pay of the same period, cents. */
  remunerationCents: number
  /** Article D241-10, if the employee is in one of its categories. */
  category?: GeneralReductionCategory
  /** D241-10, II: share of the equivalent duration the pay is set on. */
  equivalentDurationShare?: number
}

export interface GeneralReductionResult {
  /** Pay under this number of SMIC gives right to the reduction. */
  smicMultiple: number
  ceilingCents: number
  eligible: boolean
  /** Rounded to four decimals (D241-7, I). */
  coefficient: number
  maximum: number
  /** Factor b of article D241-10, 1 otherwise. */
  factorB: number
  amountCents: number
}

/**
 * Réduction générale of a year (L241-13, III; D241-7; D241-10): the
 * coefficient, a function of the SMIC over the pay, times the pay. The
 * limit of article D241-11 is generalReductionLimit.
 */
export function generalReduction(input: GeneralReductionInput): Dated<GeneralReductionResult> {
  const asOf = day(input.asOf)
  const law = L24113.texteApplicable({ dateAppreciationIn: asOf }).texte
  const decree = D2417.texteApplicable({ dateAppreciationIn: asOf }).texte
  const special = input.category === undefined ? null : D24110.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(law.tag, decree.tag, ...(special ? [special.tag] : []))
  if (!sources) return { applicable: false, asOf: input.asOf }
  const minimumWage = money(input.minimumWageCents, 'minimumWageCents')
  const pay = money(input.remunerationCents, 'remunerationCents')
  const common = { dateAppreciationIn: asOf, fnalIn: fnal(input.fnal), sommeTauxEffectifsIn: effective(input.effectiveRatesSum), salaireMinimumIn: minimumWage, remunerationIn: pay }
  let coefficient: R.Decimal
  let maximum: R.Decimal
  let factorB = 1
  if (input.category === undefined) {
    const c = D2417.coefficient({ ...common, facteurAIn: R.Decimal.of('1') })
    coefficient = c.coefficient
    maximum = c.valeurMaximale
  } else {
    const category = CATEGORY[input.category]
    if (!category) throw new RangeError(`Unknown category: ${String(input.category)}`)
    const c = D24110.coefficientCorrige({ ...common, categorieIn: category, proportionDureeEquivalenteIn: rate(input.equivalentDurationShare ?? 1, 'equivalentDurationShare') })
    coefficient = c.coefficient
    maximum = c.valeurMaximale
    factorB = num(c.facteurB, 6)
  }
  const r = L24113.reduction({ dateAppreciationIn: asOf, remunerationIn: pay, salaireMinimumIn: minimumWage, coefficientIn: coefficient })
  return {
    applicable: true,
    asOf: input.asOf,
    version: law.tag,
    sources,
    smicMultiple: num(r.multiple, 2),
    ceilingCents: cents(r.plafond),
    eligible: r.eligible,
    coefficient: num(coefficient),
    maximum: num(maximum, 6),
    factorB,
    amountCents: cents(r.montant),
  }
}

/**
 * Réduction générale of a month, by anticipation (D241-8): the formula of
 * article D241-7 with the SMIC and the pay of the month.
 */
export function generalReductionMonthly(input: { asOf: string; fnal: FnalRate; effectiveRatesSum?: number; minimumWageCents: number; remunerationCents: number }): Dated<{ coefficient: number; amountCents: number }> {
  const asOf = day(input.asOf)
  const texte = D2418.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag, D2417.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D2418.reductionMensuelle({
    dateAppreciationIn: asOf,
    fnalIn: fnal(input.fnal),
    sommeTauxEffectifsIn: effective(input.effectiveRatesSum),
    salaireMinimumDuMoisIn: money(input.minimumWageCents, 'minimumWageCents'),
    remunerationDuMoisIn: money(input.remunerationCents, 'remunerationCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, coefficient: num(r.coefficient), amountCents: cents(r.montant) }
}

/**
 * Regularisation (D241-9): the reduction computed on the year (or to
 * date, for a progressive regularisation) less the reductions already
 * applied. Positive: more reduction to apply; negative: contributions due.
 */
export function generalReductionRegularisation(input: { asOf: string; computedCents: number; appliedCents: number }): Dated<{ differenceCents: number }> {
  const asOf = day(input.asOf)
  const texte = D2419.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D2419.regularisation({ dateAppreciationIn: asOf, reductionCalculeeIn: money(input.computedCents, 'computedCents'), reductionsAppliqueesIn: money(input.appliedCents, 'appliedCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, differenceCents: cents(r.differentiel) }
}

export interface GeneralReductionLimitInput {
  asOf: string
  reductionCents: number
  /** Contributions in the scope of the reduction (L241-13, I) due for the employee on the year. */
  contributionsInScopeCents: number
  /** Factor b of article D241-10 (generalReduction), 1 otherwise. */
  factorB?: number
  /** All employer contributions due for the employee. */
  employerContributionsDueCents: number
  /** D241-11, II: modulated unemployment rate under the rate retained for the reduction. */
  reducedUnemploymentRate?: boolean
}

/** Limit of the general reduction (D241-11). */
export function generalReductionLimit(input: GeneralReductionLimitInput): Dated<{ limitCents: number; reductionCents: number }> {
  const asOf = day(input.asOf)
  const texte = D24111.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const b = input.factorB ?? 1
  const r = D24111.plafonnement({
    dateAppreciationIn: asOf,
    reductionIn: money(input.reductionCents, 'reductionCents'),
    cotisationsDansLeChampIn: money(input.contributionsInScopeCents, 'contributionsInScopeCents'),
    // 100/90 (paid-leave funds) is not a finite decimal: take it exactly.
    facteurBIn: Math.abs(b - 100 / 90) < 1e-6 ? new R.Decimal(100n, 90n) : rate(b, 'factorB'),
    cotisationsPatronalesDuesIn: money(input.employerContributionsDueCents, 'employerContributionsDueCents'),
    tauxChomageMinoreIn: input.reducedUnemploymentRate ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, limitCents: cents(r.limite), reductionCents: cents(r.reductionRetenue) }
}

/**
 * Split of the reduction between the contributions declared to the URSSAF
 * and those of supplementary pension (D241-7): in proportion of the rates.
 */
export function generalReductionAllocation(input: { asOf: string; reductionCents: number; urssafRatesSum: number; maximum: number }): Dated<{ urssafCents: number; supplementaryPensionCents: number }> {
  const asOf = day(input.asOf)
  const texte = D2417.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D2417.imputation({ dateAppreciationIn: asOf, reductionIn: money(input.reductionCents, 'reductionCents'), tauxRecouvrementIn: rate(input.urssafRatesSum, 'urssafRatesSum'), valeurMaximaleIn: rate(input.maximum, 'maximum') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, urssafCents: cents(r.partRecouvrement), supplementaryPensionCents: cents(r.partRetraiteComplementaire) }
}

/**
 * Split of the reduction between the URSSAF and the AGIRC-ARRCO (D241-7):
 * generalReductionAllocation with the rates of the day, so the caller does
 * not pass them. The supplementary pension part of the maximum is the
 * employer rate of the AGIRC-ARRCO pension and CEG on tranche 1
 * (complementaryPensionRates, from the AGIRC-ARRCO agreement of 17 November
 * 2017 in accords/), the URSSAF part the rest of the maximum of the coefficient
 * (generalReductionMaximum, with the same `fnal` and `effectiveRatesSum`).
 */
export function generalReductionSplit(input: { asOf: string; reductionCents: number; fnal: FnalRate; effectiveRatesSum?: number }): Dated<{ maximum: number; supplementaryPensionRate: number; urssafRatesSum: number; urssafCents: number; supplementaryPensionCents: number }> {
  const max = generalReductionMaximum({ asOf: input.asOf, fnal: input.fnal, effectiveRatesSum: input.effectiveRatesSum })
  const rates = complementaryPensionRates({ asOf: input.asOf })
  if (!max.applicable || !rates.applicable) return { applicable: false, asOf: input.asOf }
  const pension = rates.generalReductionPercent / 100
  const urssaf = Math.max(Math.round((max.maximum - pension) * 1_000_000) / 1_000_000, 0)
  const split = generalReductionAllocation({ asOf: input.asOf, reductionCents: input.reductionCents, urssafRatesSum: urssaf, maximum: max.maximum })
  if (!split.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: split.version,
    sources: [...split.sources, ...rates.sources],
    maximum: max.maximum,
    supplementaryPensionRate: pension,
    urssafRatesSum: urssaf,
    urssafCents: split.urssafCents,
    supplementaryPensionCents: split.supplementaryPensionCents,
  }
}

// Overtime: employee reduction, employer flat deduction, income tax

/** Rate of the employee reduction on overtime (D241-21): the old-age rates borne by the employee, at most 11,31 %. */
export function overtimeEmployeeReductionRate(input: { asOf: string; oldAgeRatesSum: number }): Dated<{ maximumRate: number; rate: number }> {
  const asOf = day(input.asOf)
  const texte = D24121.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D24121.taux({ dateAppreciationIn: asOf, sommeTauxVieillesseIn: rate(input.oldAgeRatesSum, 'oldAgeRatesSum') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, maximumRate: num(r.tauxMaximal, 6), rate: num(r.taux, 6) }
}

/**
 * Pay of overtime hours retained for the reduction (L241-17, IV, 1°): the
 * base pay and its increase, within the conventional or legal rate.
 */
export function overtimeEligiblePay(input: { asOf: string; basePayCents: number; increaseRate: number; increaseRateLimit: number }): Dated<{ increaseCents: number; payCents: number }> {
  const asOf = day(input.asOf)
  const texte = L24117.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = L24117.remunerationRetenue({ dateAppreciationIn: asOf, remunerationDeBaseIn: money(input.basePayCents, 'basePayCents'), tauxMajorationIn: rate(input.increaseRate, 'increaseRate'), tauxMajorationLimiteIn: rate(input.increaseRateLimit, 'increaseRateLimit') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, increaseCents: cents(r.majorationRetenue), payCents: cents(r.remuneration) }
}

export interface OvertimeEmployeeReductionInput {
  asOf: string
  /** Pay of the hours giving right (overtimeEligiblePay), cents. */
  overtimePayCents: number
  oldAgeRatesSum: number
  /** Employee contributions due on these hours, cents. */
  contributionsOnOvertimeCents: number
  /** Employee old-age contributions (L241-3) due on the whole pay of the period, cents. */
  oldAgeContributionsDueCents: number
}

/** Employee reduction of contributions on overtime (L241-17, II; D241-21). */
export function overtimeEmployeeReduction(input: OvertimeEmployeeReductionInput): Dated<{ rate: number; amountCents: number }> {
  const asOf = day(input.asOf)
  const texte = L24117.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag, D24121.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = L24117.reductionSalariale({
    dateAppreciationIn: asOf,
    remunerationHeuresIn: money(input.overtimePayCents, 'overtimePayCents'),
    sommeTauxVieillesseIn: rate(input.oldAgeRatesSum, 'oldAgeRatesSum'),
    cotisationsSurHeuresIn: money(input.contributionsOnOvertimeCents, 'contributionsOnOvertimeCents'),
    cotisationsVieillesseDuesIn: money(input.oldAgeContributionsDueCents, 'oldAgeContributionsDueCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, rate: num(r.taux, 6), amountCents: cents(r.montant) }
}

export interface OvertimeEmployerDeductionInput {
  asOf: string
  /** Headcount of the company (CSS L130-1). */
  headcount: number
  /** L241-18, V bis (2019 only): kept for three years after reaching 20 employees for 2016, 2017 or 2018. */
  keptAfterThreshold?: boolean
  overtimeHours: number
  /** Rest days given up by an employee on a day-based agreement. */
  restDaysGivenUp?: number
  /** Sums still due to the URSSAF for the employee on the pay of the period, cents. */
  contributionsDueCents: number
}

export interface OvertimeEmployerDeductionResult {
  article: 'L241-18' | 'L241-18-1'
  eligible: boolean
  perHourCents: number
  computedCents: number
  /** Within the contributions due. */
  deductionCents: number
}

/**
 * Employer flat deduction on overtime: 1,50 € an hour under 20 employees
 * (L241-18), 0,50 € from 20 employees (L241-18-1; under 250 for periods
 * before 2026).
 */
export function overtimeEmployerDeduction(input: OvertimeEmployerDeductionInput): Dated<OvertimeEmployerDeductionResult> {
  const asOf = day(input.asOf)
  const staff = headcount(input.headcount, 'headcount')
  const common = {
    dateAppreciationIn: asOf,
    effectifIn: staff,
    heuresSupplementairesIn: rate(input.overtimeHours, 'overtimeHours'),
    joursDeReposRenoncesIn: rate(input.restDaysGivenUp ?? 0, 'restDaysGivenUp'),
    cotisationsRestantDuesIn: money(input.contributionsDueCents, 'contributionsDueCents'),
  }
  const small = staff < 20n || (input.keptAfterThreshold ?? false)
  const amounts = D24124.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (small) {
    const texte = L24118.texteApplicable({ dateAppreciationIn: asOf }).texte
    const sources = sourcesOf(texte.tag, amounts.tag)
    if (!sources) return { applicable: false, asOf: input.asOf }
    const r = L24118.deductionForfaitaire({ ...common, maintienApresFranchissementIn: input.keptAfterThreshold ?? false })
    if (r.eligible || staff < 20n) {
      return { applicable: true, asOf: input.asOf, version: texte.tag, sources, article: 'L241-18', eligible: r.eligible, perHourCents: cents(r.montantParHeure), computedCents: cents(r.deductionCalculee), deductionCents: cents(r.deduction) }
    }
  }
  const texte = L241181.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag, amounts.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = L241181.deductionForfaitaire(common)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, article: 'L241-18-1', eligible: r.eligible, perHourCents: cents(r.montantParHeure), computedCents: cents(r.deductionCalculee), deductionCents: cents(r.deduction) }
}

/**
 * Income tax exemption of overtime pay (CGI 81 quater): 5 000 € a year for
 * 2019; 5 000 €, or 7 500 € with the hours of the 2020-2021 health
 * emergency; 7 500 € for hours from 1 January 2022. `asOf` is a day of the
 * year the hours are worked in; amounts are those of the whole year.
 */
export function overtimeTaxExemption(input: { asOf: string; overtimePayCents: number; healthEmergencyOvertimePayCents?: number }): Dated<{ limitCents: number; exemptCents: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const texte = Cgi81Quater.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = Cgi81Quater.exoneration({ dateAppreciationIn: asOf, remunerationsIn: money(input.overtimePayCents, 'overtimePayCents'), remunerationsEtatDUrgenceIn: money(input.healthEmergencyOvertimePayCents ?? 0, 'healthEmergencyOvertimePayCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, limitCents: cents(r.limite), exemptCents: cents(r.montantExonere), taxableCents: cents(r.montantImposable) }
}

// Apprentices

export interface ApprenticeExemptionInput {
  /** A day of the month of pay. */
  asOf: string
  /** Day the apprenticeship contract was concluded. */
  contractDate: string
  remunerationCents: number
  /** SMIC of the month, cents. */
  monthlyMinimumWageCents: number
}

/**
 * Apprentice exemption of employee contributions (code du travail L6243-2,
 * D6243-5): the part of the pay under 79 % of the SMIC, 50 % for contracts
 * concluded from 1 March 2025.
 */
export function apprenticeExemption(input: ApprenticeExemptionInput): Dated<{ smicShare: number; ceilingCents: number; exemptCents: number; subjectCents: number }> {
  const asOf = day(input.asOf)
  const contract = day(input.contractDate)
  const texte = L62432.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag, D62435.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const minimumWage = money(input.monthlyMinimumWageCents, 'monthlyMinimumWageCents')
  const ceiling = D62435.plafond({ dateAppreciationIn: asOf, dateDeConclusionDuContratIn: contract, salaireMinimumDuMoisIn: minimumWage })
  const r = L62432.exonerationApprenti({ dateAppreciationIn: asOf, dateDeConclusionDuContratIn: contract, remunerationIn: money(input.remunerationCents, 'remunerationCents'), salaireMinimumDuMoisIn: minimumWage })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, smicShare: num(ceiling.partDuSalaireMinimum, 2), ceilingCents: cents(r.plafond), exemptCents: cents(r.partExoneree), subjectCents: cents(r.partSoumise) }
}

// Home help

/**
 * Home-help exemption of article L241-10, I, a (D241-5): required age (70,
 * 80 from 11 April 2026) and monthly ceiling of pay, 65 hourly SMIC.
 * `asOf` is the first day of the month.
 */
export function homeHelpExemptionConditions(input: { asOf: string; age: number; hourlySmicCents: number }): Dated<{ requiredAge: number; ageConditionMet: boolean; monthlyCeilingCents: number }> {
  const asOf = day(input.asOf)
  const texte = D2415.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = sourcesOf(texte.tag)
  if (!sources) return { applicable: false, asOf: input.asOf }
  const r = D2415.aideADomicile({ dateAppreciationIn: asOf, ageIn: headcount(input.age, 'age'), smicHoraireIn: money(input.hourlySmicCents, 'hourlySmicCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, requiredAge: Number(r.ageRequis), ageConditionMet: r.conditionDAgeRemplie, monthlyCeilingCents: cents(r.plafondMensuel) }
}
