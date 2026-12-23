/**
 * Payroll: valuation of benefits in kind for social contributions, arrêté du
 * 25 février 2025 (periods of activity from 2025-02-01, art. 10; it replaced
 * the arrêté du 10 décembre 2002, not held here): meals (art. 1), housing
 * (art. 2), company vehicle (art. 3), NTIC tools (art. 5).
 *
 * Amounts in euros of the arrêté are its 2025 values. Art. 8 revalues them
 * each 1 January by the forecast rate of consumer prices excluding tobacco
 * of the year, from the rapport économique, social et financier annexed to
 * the finance bill, rounded to the nearest 10 cents. That rate is not in a
 * legal text: for a date in 2026 or later the caller passes the rates of
 * 2026 to that year (`revaluationRatesBp`); the URSSAF publishes the
 * resulting amounts each year, which these functions should reproduce.
 *
 * Amounts are integer cents.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import { socialSecurityCeiling } from './securite-sociale.js'
import * as Meal from '../../generated/Arrete_2025_02_25_254024_1.js'
import * as Housing from '../../generated/Arrete_2025_02_25_254024_2.js'
import * as Vehicle from '../../generated/Arrete_2025_02_25_254024_3.js'
import * as Ntic from '../../generated/Arrete_2025_02_25_254024_5.js'

const LABEL = 'Arrêté du 25 février 2025 relatif à l’évaluation des avantages en nature pour le calcul des cotisations de sécurité sociale'
const ART: Record<string, string> = {
  '1': 'LEGIARTI000051257101',
  '2': 'LEGIARTI000051257103',
  '3': 'LEGIARTI000051257105',
  '5': 'LEGIARTI000051257109',
  '6': 'LEGIARTI000051257111',
  '8': 'LEGIARTI000051257115',
  '10': 'LEGIARTI000051257119',
}
const source = (n: string): LawSource => art(`${LABEL}, art. ${n}`, ART[n])

export interface Revaluation {
  /** Any day of the period of activity. */
  asOf: string
  /**
   * Forecast rates of consumer prices excluding tobacco, in basis points, of
   * each year from 2026 to the year of asOf, in order (art. 8): empty in
   * 2025. From the rapport économique, social et financier annexed to each
   * finance bill, not from a legal text.
   */
  revaluationRatesBp?: number[]
}

function rates(input: Revaluation, needed = true): R.Decimal[] {
  const years = Math.max(0, Number(input.asOf.slice(0, 4)) - 2025)
  const given = input.revaluationRatesBp ?? []
  if (!needed) return given.map((bp) => new R.Decimal(BigInt(bp), 10_000n))
  if (given.length !== years) throw new RangeError(`revaluationRatesBp must give the ${years} forecast rate(s) of 2026 to ${2025 + years} (arrêté du 25 février 2025, art. 8), got ${given.length}`)
  return given.map((bp, i) => {
    if (!Number.isSafeInteger(bp) || bp < -10_000 || bp > 10_000) throw new RangeError(`revaluationRatesBp[${i}] must be a whole number of basis points, got ${bp}`)
    return new R.Decimal(BigInt(bp), 10_000n)
  })
}

const monthlyOf = (yearlyCents: number) => Math.round(yearlyCents / 12)

// Meals (art. 1)

export interface MealBenefitInput extends Revaluation {
  /** Meals provided in the month (outside business travel). */
  meals: number
  /** What the employee pays per meal, cents. Default 0. */
  employeeContributionPerMealCents?: number
  /** Meals taken in a company canteen (restaurant d'entreprise). Default false. */
  canteen?: boolean
}

/**
 * Meals provided by the employer: forfait per day (10,90 € in 2025, revalued
 * each year, art. 8) and per meal (half), art. 1. The employee's
 * contribution is deducted, and in a canteen the benefit is disregarded when
 * that contribution is at least half the forfait: those two rules are URSSAF
 * doctrine (Bulletin officiel de la sécurité sociale, avantages en nature),
 * not the arrêté (`contributionRule: 'urssaf-doctrine'`). The forfait of the
 * hotel-café-restaurant and other agreements of art. 1, second and third
 * paragraphs (C. trav. D3231-10, minimum garanti) is not computed.
 */
export function mealBenefit(input: MealBenefitInput): Dated<{
  perDayCents: number
  perMealCents: number
  /** Benefit per meal after the employee's contribution. */
  benefitPerMealCents: number
  monthlyCents: number
  contributionRule: 'urssaf-doctrine'
}> {
  const asOf = day(input.asOf)
  if (!Number.isSafeInteger(input.meals) || input.meals < 0) throw new RangeError(`meals must be a whole number, zero or more, got ${input.meals}`)
  const r = Meal.forfaitNourriture({ dateAppreciationIn: asOf, tauxRevalorisationIn: rates(input) })
  const { texte } = Meal.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const perMeal = cents(r.parRepas)
  const contribution = input.employeeContributionPerMealCents ?? 0
  money(contribution, 'employeeContributionPerMealCents')
  const benefitPerMeal = input.canteen && contribution * 2 >= perMeal ? 0 : Math.max(0, perMeal - contribution)
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('1'), source('8'), source('10')],
    perDayCents: cents(r.parJournee), perMealCents: perMeal, benefitPerMealCents: benefitPerMeal, monthlyCents: benefitPerMeal * input.meals, contributionRule: 'urssaf-doctrine',
  }
}

// Housing (art. 2)

export interface HousingBenefitInput extends Revaluation {
  /** Gross pay of the month, cents. */
  monthlyGrossCents: number
  /** Rooms of the housing, 1 or more. */
  rooms: number
  /** Monthly social security ceiling, cents; default: socialSecurityCeiling for asOf. */
  monthlyCeilingCents?: number
}

/**
 * Housing provided by the employer, flat-rate valuation (art. 2, III): a
 * monthly amount by band of gross pay over the monthly social security
 * ceiling and by number of rooms, ancillary benefits included; the weekly
 * value is a quarter of it rounded to 10 cents. The amounts are those of
 * 2025 revalued each year (art. 8). The employer may instead use the
 * cadastral or real rental value (II): that is the caller's figure. The
 * forfaits are minimums (art. 6).
 */
export function housingBenefit(input: HousingBenefitInput): Dated<{ oneRoomCents: number; perExtraRoomCents: number; monthlyCents: number; weeklyCents: number }> {
  const asOf = day(input.asOf)
  if (!Number.isSafeInteger(input.rooms) || input.rooms < 1) throw new RangeError(`rooms must be a whole number, 1 or more, got ${input.rooms}`)
  let ceiling = input.monthlyCeilingCents
  const sources = [source('2'), source('6'), source('8'), source('10')]
  if (ceiling === undefined) {
    const pss = socialSecurityCeiling({ asOf: input.asOf })
    if (!pss.applicable) return { applicable: false, asOf: input.asOf }
    ceiling = pss.monthlyCents
    sources.push(...pss.sources)
  }
  const r = Housing.forfaitLogement({
    dateAppreciationIn: asOf,
    tauxRevalorisationIn: rates(input),
    remunerationBruteMensuelleIn: money(input.monthlyGrossCents, 'monthlyGrossCents'),
    plafondMensuelIn: money(ceiling, 'monthlyCeilingCents'),
    nombrePiecesIn: BigInt(input.rooms),
  })
  const { texte } = Housing.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources,
    oneRoomCents: cents(r.pourUnePiece), perExtraRoomCents: cents(r.parPieceSupplementaire), monthlyCents: cents(r.mensuel), weeklyCents: cents(r.hebdomadaire),
  }
}

// Company vehicle (art. 3)

export interface VehicleBenefitInput extends Revaluation {
  /** Day the vehicle was put at the employee's disposal (before or from 2025-02-01 changes the rates). */
  providedOn: string
  /** 'flat': forfait (art. 3, I, 2°); 'actual': actual expenses (I, 1°). */
  method: 'flat' | 'actual'
  /** Leased (with or without purchase option); false: bought. */
  leased: boolean
  olderThanFiveYears: boolean
  /** The employer pays the fuel. */
  fuelPaidByEmployer: boolean
  /** Flat method with fuel paid: the global forfait including fuel; false: actual fuel added. Default false. */
  fuelInFlatRate?: boolean
  /**
   * Exclusively electric, and for a vehicle provided from 2025-02-01 meeting
   * c of 6° of I of C. énergie D251-1 (the caller checks it). Default false.
   */
  electricEligible?: boolean
  /** Purchase cost all taxes included (bought vehicle), cents. */
  purchaseCostCents?: number
  /** Yearly cost of lease, maintenance and insurance all taxes included (leased vehicle), cents. */
  yearlyLeaseCostCents?: number
  /** Fuel paid by the employer over the year, cents. */
  yearlyFuelCents?: number
  /** Insurance and maintenance over the year (bought vehicle, actual method), cents. */
  yearlyInsuranceAndMaintenanceCents?: number
}

/**
 * Private use of a vehicle permanently provided (art. 3): actual expenses
 * (II) or forfait (III) as a percentage of the purchase cost (9 % / 6 %
 * after five years, 12 % / 9 % with fuel, for vehicles provided until
 * 2025-01-31; 15 % / 10 %, 20 % / 15 % from 2025-02-01) or of the yearly
 * lease cost (30 % / 40 % with fuel; 50 % / 67 %). For an exclusively
 * electric vehicle, electricity is not counted and the forfait is reduced
 * by 50 % within 2 000,30 € a year (provided 2020-01-01 to 2025-01-31) or
 * 70 % within 4 582 € a year (provided 2025-02-01 to 2027-12-31); the caps
 * are revalued each year (art. 8), so the rates are needed from 2026 for an
 * electric vehicle. The forfait is rounded to 10 cents (art. 8); the
 * monthly amount is a twelfth of the yearly one, rounded to the cent.
 * Reading kept: the reduction applies to the forfait only (C and D refer to
 * A and B).
 */
export function vehicleBenefit(input: VehicleBenefitInput): Dated<{ yearlyCents: number; electricAllowanceCents: number; monthlyCents: number }> {
  const asOf = day(input.asOf)
  const electric = input.electricEligible ?? false
  const r = Vehicle.avantageVehicule({
    dateAppreciationIn: asOf,
    tauxRevalorisationIn: rates(input, electric && input.method === 'flat'),
    dateMiseADispositionIn: day(input.providedOn),
    forfaitIn: input.method === 'flat',
    loueIn: input.leased,
    plusDeCinqAnsIn: input.olderThanFiveYears,
    carburantPayeIn: input.fuelPaidByEmployer,
    forfaitGlobalCarburantIn: input.fuelInFlatRate ?? false,
    electriqueEligibleIn: electric,
    coutAchatIn: money(input.purchaseCostCents ?? 0, 'purchaseCostCents'),
    coutGlobalAnnuelIn: money(input.yearlyLeaseCostCents ?? 0, 'yearlyLeaseCostCents'),
    carburantAnnuelIn: money(input.yearlyFuelCents ?? 0, 'yearlyFuelCents'),
    assuranceEntretienAnnuelsIn: money(input.yearlyInsuranceAndMaintenanceCents ?? 0, 'yearlyInsuranceAndMaintenanceCents'),
  })
  const { texte } = Vehicle.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const yearly = cents(r.annuel)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('3'), source('6'), source('8'), source('10')], yearlyCents: yearly, electricAllowanceCents: input.method === 'flat' ? cents(r.abattement) : 0, monthlyCents: monthlyOf(yearly) }
}

// NTIC tools (art. 5)

export interface NticBenefitInput {
  asOf: string
  /** 'flat': 10 % of the cost; 'actual': actual expenses of the private use. */
  method: 'flat' | 'actual'
  /** Purchase cost or, where there is one, yearly subscription, all taxes included, cents. */
  costCents: number
  /** Actual yearly expenses of the private use (actual method), cents. */
  actualYearlyCents?: number
}

/**
 * Private use of NTIC tools (phone, computer...) permanently provided
 * (art. 5): actual expenses, or a yearly forfait of 10 % of the purchase
 * cost or of the subscription, rounded to 10 cents (art. 8). Monthly: a
 * twelfth, rounded to the cent.
 */
export function nticBenefit(input: NticBenefitInput): Dated<{ yearlyCents: number; monthlyCents: number }> {
  const asOf = day(input.asOf)
  const r = Ntic.avantageOutilsNtic({ dateAppreciationIn: asOf, forfaitIn: input.method === 'flat', coutIn: money(input.costCents, 'costCents'), depensesReellesIn: money(input.actualYearlyCents ?? 0, 'actualYearlyCents') })
  const { texte } = Ntic.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  const yearly = cents(r.annuel)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('5'), source('6'), source('8'), source('10')], yearlyCents: yearly, monthlyCents: monthlyOf(yearly) }
}
