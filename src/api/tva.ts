/** VAT rules: franchise en base, CA3 periodicity, deduction coefficient. */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, money, optionalCents, type CeilingPair, type Dated, type LawSource } from './common.js'
import * as Cgi293B from '../generated/Cgi_293_b.js'
import * as CibsL2333 from '../generated/Cibs_l233_3.js'
import * as Ca3 from '../generated/Cgi_287.js'
import * as Coef from '../generated/Cgian2_206.js'
import * as Ded from '../generated/Cgian2_205.js'
import * as FuelCgi from '../generated/Cgi_298.js'
import * as Prorata from '../generated/Cgi_293_d.js'
import * as ProrataCibs from '../generated/Cibs_l233_13.js'
import * as FuelCibs from '../generated/Cibs_l221_38.js'
import * as Rate278 from '../generated/Cgi_278.js'
import * as Rate279 from '../generated/Cgi_279.js'
import * as Rate2780bis from '../generated/Cgi_278_0_bis.js'
import * as RateDom from '../generated/Cgi_296.js'
import * as FilingDay from '../generated/Cibs_a161_29.js'
import * as FilingDayImport from '../generated/Cibs_a161_30.js'
import * as FilingDayCgi from '../generated/Cgian4_39.js'
import * as RateCibs from '../generated/Cibs_l213_151.js'
import * as PartDom from '../generated/Cgi_296_bis.js'
import * as PartCorse from '../generated/Cgi_297.js'
import * as PartAgri from '../generated/Cibs_l213_167.js'
import * as PartEnergy from '../generated/Cibs_l213_190.js'
import * as PartPress from '../generated/Cibs_l213_212.js'
import * as PartShows from '../generated/Cibs_l213_230.js'

// Franchise en base de TVA

export type FranchiseActivity = 'general' | 'lawyer_author_performer'

/**
 * Turnover of an evaluation period, cents. For the general activity: all
 * operations and, among them, services other than sales to consume on the
 * spot and lodging. For avocats, auteurs and artistes-interprètes: their
 * professional operations (293 B, I bis, B; L233-11) and the others.
 */
export type FranchiseTurnover =
  | { allCents: number; servicesCents: number }
  | { professionalCents: number; otherCents: number }

export interface FranchiseInput {
  /** The day of the check; its calendar year is the current year. */
  asOf: string
  activity: FranchiseActivity
  previousYear: FranchiseTurnover
  /** From 1 January of the current year up to `asOf`. */
  currentYear: FranchiseTurnover
  /** Established in France (293 B) or attached to metropolitan France (L233-3, 1°); default true. */
  eligibleTerritory?: boolean
  /** Option for paying VAT (293 F) or renonciation (L233-3, 3°); default false. */
  waived?: boolean
}


export interface Franchise {
  eligible: boolean
  /** A previous-year ceiling is exceeded: the franchise ended on 1 January. */
  exceededPreviousYear: boolean
  /** A current-year ceiling is exceeded: the franchise ends on the day of the excess. */
  exceededCurrentYear: boolean
  /** All operations, or professional operations. */
  mainCeiling: CeilingPair
  /** Services, or other operations. */
  secondaryCeiling: CeilingPair
}

/** The text that applies: CGI 293 B until 2026, then CIBS L233-3, 9 and 10. */
export type FranchiseVersion = 'Cgi293B' | 'Cibs'

const FRANCHISE_SOURCES: Record<FranchiseVersion, LawSource[]> = {
  Cgi293B: [art('CGI, art. 293 B, I, I bis et II', 'LEGIARTI000052488142')],
  Cibs: [art('CIBS, art. L233-3', 'LEGIARTI000054524584'), art('CIBS, art. L233-9', 'LEGIARTI000054524566'), art('CIBS, art. L233-10', 'LEGIARTI000054524564')],
}

interface Turnover {
  toutesOperations: bigint
  prestationsDeServices: bigint
  operationsMetiers: bigint
  autresOperations: bigint
}

function franchiseTurnover(t: FranchiseTurnover, name: string): Turnover {
  const zero = BigInt(0)
  if ('allCents' in t) {
    return { toutesOperations: money(t.allCents, `${name}.allCents`), prestationsDeServices: money(t.servicesCents, `${name}.servicesCents`), operationsMetiers: zero, autresOperations: zero }
  }
  const professional = money(t.professionalCents, `${name}.professionalCents`)
  const other = money(t.otherCents, `${name}.otherCents`)
  return { toutesOperations: professional + other, prestationsDeServices: zero, operationsMetiers: professional, autresOperations: other }
}

/**
 * Whether a company benefits from the franchise en base de TVA on `asOf`.
 * Each article is its own Catala module: CIBS L233-3 (with L233-9 and
 * L233-10) from 2027, CGI 293 B from 1 March 2025 to 31 December 2026; each
 * says through its TexteApplicable scope whether it applies on that day.
 */
export function franchiseEligibility(input: FranchiseInput): Dated<Franchise & { version: FranchiseVersion }> {
  const general = input.activity === 'general'
  for (const [name, t] of [['previousYear', input.previousYear], ['currentYear', input.currentYear]] as const) {
    if (general !== 'allCents' in t) throw new TypeError(`${name}: the turnover split does not match the activity ${input.activity}`)
  }
  const asOf = day(input.asOf)
  const common = {
    dateAppreciationIn: asOf,
    territoireIn: input.eligibleTerritory ?? true,
    renonciationIn: input.waived ?? false,
    chiffreAffairesAnneePrecedenteIn: franchiseTurnover(input.previousYear, 'previousYear'),
    chiffreAffairesAnneeEnCoursIn: franchiseTurnover(input.currentYear, 'currentYear'),
  }
  let version: FranchiseVersion
  let r: { franchisee: boolean; depassementAnneePrecedente: boolean; depassementAnneeEnCours: boolean; plafondPrincipal: Ceiling; plafondSecondaire: Ceiling }
  if (CibsL2333.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'Cibs') {
    version = 'Cibs'
    r = CibsL2333.entrepriseFranchisee({ ...common, activiteIn: general ? CibsL2333.Activite.Generale(null) : CibsL2333.Activite.AvocatAuteurArtisteInterprete(null) })
  } else if (Cgi293B.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'Cgi293B') {
    version = 'Cgi293B'
    r = Cgi293B.entrepriseFranchisee({ ...common, activiteIn: general ? Cgi293B.Activite.Generale(null) : Cgi293B.Activite.AvocatAuteurArtisteInterprete(null) })
  } else {
    return { applicable: false, asOf: input.asOf }
  }
  const pair = (p: Ceiling): CeilingPair => ({ previousYearCents: cents(p.anneeCivilePrecedente), currentYearCents: cents(p.anneeEnCours) })
  return {
    applicable: true,
    asOf: input.asOf,
    version,
    sources: FRANCHISE_SOURCES[version],
    eligible: r.franchisee,
    exceededPreviousYear: r.depassementAnneePrecedente,
    exceededCurrentYear: r.depassementAnneeEnCours,
    mainCeiling: pair(r.plafondPrincipal),
    secondaryCeiling: pair(r.plafondSecondaire),
  }
}

interface Ceiling {
  anneeCivilePrecedente: bigint
  anneeEnCours: bigint
}

// CA3 periodicity (CGI art. 287)

export interface Ca3PeriodicityInput {
  /** First day of the period declared (month or quarter). */
  asOf: string
  /** Chiffre d'affaires majoré des acquisitions taxables of the previous calendar year, cents HT (2027 version). */
  previousYearCents: number
  /** The same, from 1 January to the end of the month considered. */
  currentYearCents: number
  /** VAT due over the year, cents (2011-2026 versions: quarterly under 4 000 €). Required before 2027. */
  annualVatCents?: number
  /** Monthly returns chosen although quarterly ones are allowed; default false. */
  monthlyOption?: boolean
}

export interface Ca3Periodicity {
  periodicity: 'monthly' | 'quarterly'
  /** The conditions for quarterly returns are met (quarterly unless monthly is chosen). */
  quarterlyConditionsMet: boolean
  /** The current-year threshold is exceeded (2027 version): monthly from the first day of the month of the excess. */
  exceededCurrentYear: boolean
  /** Threshold of the annual VAT (2011-2026 versions), else null. */
  annualVatThresholdCents: number | null
  /** Turnover thresholds of 287, 3, a and b (2027 version), else null. */
  turnoverThresholds: CeilingPair | null
}

const CA3_SOURCES: Record<Exclude<Ca3.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgi287_2011_01_01: [art('CGI, art. 287, 2 (version 2011-2014)', 'LEGIARTI000023374020')],
  Cgi287_2015_01_01: [art('CGI, art. 287, 2 (version 2015-2016)', 'LEGIARTI000030061485')],
  Cgi287_2017_01_01: [art('CGI, art. 287, 2 (version 2017-2019)', 'LEGIARTI000033816998')],
  Cgi287_2020_01_01: [art('CGI, art. 287, 2 (version 2020)', 'LEGIARTI000041534878')],
  Cgi287_2021_01_01: [art('CGI, art. 287, 2 (version du 1er janvier 2021)', 'LEGIARTI000038049500')],
  Cgi287_2021_07_01: [art('CGI, art. 287, 2 (version du 1er juillet 2021)', 'LEGIARTI000043012134')],
  Cgi287_2022_01_01: [art('CGI, art. 287, 2 (version 2022-2024)', 'LEGIARTI000044983781')],
  Cgi287_2026: [art('CGI, art. 287, 2 (version 2025-2026)', 'LEGIARTI000048826856')],
  Cgi287_2027: [art('CGI, art. 287, 3 et 3 bis', 'LEGIARTI000051190827')],
}

/**
 * Monthly or quarterly CA3 for a period starting on `asOf`. The 2011-2026
 * versions cover the régime réel normal only (simplified regime:
 * simplifiedRegimeFiling, 287, 3 to 3 ter).
 */
export function ca3Periodicity(input: Ca3PeriodicityInput): Dated<Ca3Periodicity> {
  const asOf = day(input.asOf)
  const { texte } = Ca3.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (texte.tag !== 'Cgi287_2027' && input.annualVatCents === undefined) throw new TypeError(`annualVatCents is required on ${input.asOf} (CGI 287, 2, version before 2027)`)
  const r = Ca3.periodiciteCA3({
    dateAppreciationIn: asOf,
    chiffreAffairesAnneePrecedenteIn: money(input.previousYearCents, 'previousYearCents'),
    chiffreAffairesAnneeEnCoursIn: money(input.currentYearCents, 'currentYearCents'),
    taxeExigibleAnnuelleIn: money(input.annualVatCents ?? 0, 'annualVatCents'),
    optionMensuelleIn: input.monthlyOption ?? false,
  })
  const previous = optionalCents(r.seuilAnneePrecedente)
  const current = optionalCents(r.seuilAnneeEnCours)
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CA3_SOURCES[texte.tag],
    periodicity: r.periodicite.tag === 'Mensuelle' ? 'monthly' : 'quarterly',
    quarterlyConditionsMet: r.conditionsTrimestriellesRemplies,
    exceededCurrentYear: r.depassementEnCoursDAnnee,
    annualVatThresholdCents: optionalCents(r.seuilTaxeAnnuelle),
    turnoverThresholds: previous !== null && current !== null ? { previousYearCents: previous, currentYearCents: current } : null,
  }
}

// Coefficient de déduction (CGI ann. II art. 205 and 206)

export type OperationsUse = 'deductible' | 'non_deductible' | 'mixed'

export interface DeductionCoefficientInput {
  /** Last day of the calendar year. */
  asOf: string
  use: OperationsUse
  /** Turnover of the year, excluding VAT, of the operations opening a right to deduct (mixed use). */
  deductibleTurnoverCents?: number
  /** Turnover of the year, excluding VAT, of all the taxable operations, without the sums of ann. II 206, III, 3, 3° (mixed use). */
  taxableTurnoverCents?: number
  /** Coefficient d'assujettissement as a proportion, 0 to 1; default 1. */
  liabilityShare?: number
  /** Coefficient d'admission as a proportion, 0 to 1; default 1. */
  admissionShare?: number
  /** Became liable to VAT during the year. */
  liableDuringYear?: boolean
}

export interface DeductionCoefficient {
  /** Each factor and the product, rounded up to the second decimal, in whole percents. */
  liabilityPercent: number
  taxationPercent: number
  admissionPercent: number
  deductionPercent: number
  /** Last day to set the coefficients of the year for good. */
  settleBy: string
}

const COEFFICIENT_SOURCES: Record<Exclude<Coef.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgian2206_2023_01_01: [art('CGI, ann. II, art. 206 (version janvier-juin 2023)', 'LEGIARTI000046086731')],
  Cgian2206_2023_06_03: [art('CGI, ann. II, art. 206 (version 2023-2024)', 'LEGIARTI000047623534')],
  Cgian2206_2024_07_08: [art('CGI, ann. II, art. 206', 'LEGIARTI000049904359')],
}

const share = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError(`${name} must be between 0 and 1`)
  return R.Decimal.of(String(x))
}
const percent = (d: R.Decimal): number => Number((d.num * 100n) / d.den)

/** Coefficient de déduction of a good or service: assujettissement x taxation x admission, each and the product rounded up to the second decimal (CGI ann. II art. 206). */
export function deductionCoefficient(input: DeductionCoefficientInput): Dated<DeductionCoefficient> {
  const asOf = day(input.asOf)
  const { texte } = Coef.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const use = input.use === 'deductible' ? Coef.UsageOperations.OuvrantDroit(null) : input.use === 'non_deductible' ? Coef.UsageOperations.NonOuvrantDroit(null) : Coef.UsageOperations.Mixte(null)
  const r = Coef.coefficientDeduction({
    dateAppreciationIn: asOf,
    coefficientAssujettissementIn: share(input.liabilityShare ?? 1, 'liabilityShare'),
    usageIn: use,
    chiffreAffairesOuvrantDroitIn: money(input.deductibleTurnoverCents ?? 0, 'deductibleTurnoverCents'),
    chiffreAffairesImposableIn: money(input.taxableTurnoverCents ?? 0, 'taxableTurnoverCents'),
    coefficientAdmissionIn: share(input.admissionShare ?? 1, 'admissionShare'),
    redevableEnCoursDAnneeIn: input.liableDuringYear ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: COEFFICIENT_SOURCES[texte.tag],
    liabilityPercent: percent(r.assujettissement),
    taxationPercent: percent(r.taxation),
    admissionPercent: percent(r.admission),
    deductionPercent: percent(r.coefficient),
    settleBy: `${r.dateLimiteArrete.year}-${String(r.dateLimiteArrete.month).padStart(2, '0')}-${String(r.dateLimiteArrete.day).padStart(2, '0')}`,
  }
}

// Exclusions from the right of deduction (CGI ann. II art. 206, IV, 2)

export type VehicleException = 'resale_new' | 'rented_out' | 'staff_shuttle_over_8_seats' | 'driving_school' | 'ski_area_off_road' | 'public_passenger_transport' | 'horse_transport'

/** What the expense is, as art. 206, IV, 2 sorts it. */
export type ExcludedExpense =
  | { kind: 'other' }
  /** 1°: share of use foreign to the business, 0 to 1. */
  | { kind: 'private_use'; share: number }
  /** 2°: free lodging of directors or staff; caretakers, security and surveillance staff excepted. */
  | { kind: 'free_lodging'; caretaker?: boolean }
  /** 3°: good given away or for a price far below its value; very low value gifts excepted (ann. IV art. 28-00 A). */
  | { kind: 'gift'; veryLowValue?: boolean }
  /** 4°: advertising prohibited by the code de la santé publique. */
  | { kind: 'prohibited_advertising' }
  /** 5°: passenger transport (train, plane, taxi, VTC...); transport for a public transport company or by a permanent staff shuttle contract excepted. */
  | { kind: 'passenger_transport'; publicOperatorOrStaffShuttle?: boolean }
  /** 6°: vehicle designed to carry persons or mixed use. */
  | { kind: 'passenger_vehicle'; exception?: VehicleException }
  /** 7°: parts and accessories of such a vehicle. */
  | { kind: 'passenger_vehicle_part'; exception?: VehicleException }
  /** 8°: jet fuel and petroleum products of art. 298, 4, 1°, d and e; the cases of 1° bis excepted. */
  | { kind: 'jet_fuel_or_petroleum'; article298Case1Bis?: boolean }
  /** 9°: goods and services counted for art. 266, 1, e or 297 A. */
  | { kind: 'article_266_or_297a' }

const VEHICLE_EXCEPTIONS: Record<VehicleException, Coef.ExceptionVehicule> = {
  resale_new: Coef.ExceptionVehicule.DestineALaReventeALEtatNeuf(null),
  rented_out: Coef.ExceptionVehicule.DonneEnLocation(null),
  staff_shuttle_over_8_seats: Coef.ExceptionVehicule.PlusDeHuitPlacesRamassageDuPersonnel(null),
  driving_school: Coef.ExceptionVehicule.EnseignementDeLaConduite(null),
  ski_area_off_road: Coef.ExceptionVehicule.ToutTerrainRemonteesMecaniques(null),
  public_passenger_transport: Coef.ExceptionVehicule.TransportPublicDeVoyageurs(null),
  horse_transport: Coef.ExceptionVehicule.TransportDesEquides(null),
}
const vehicleException = (e?: VehicleException): Coef.ExceptionVehicule => (e ? VEHICLE_EXCEPTIONS[e] : Coef.ExceptionVehicule.AucuneException(null))

function expenseOf(e: ExcludedExpense): Coef.Depense {
  switch (e.kind) {
    case 'other': return Coef.Depense.AutreDepense(null)
    case 'private_use': return Coef.Depense.UsageEtrangerALEntreprise(share(e.share, 'expense.share'))
    case 'free_lodging': return Coef.Depense.LogementGratuitDirigeantsOuPersonnel(e.caretaker ?? false)
    case 'gift': return Coef.Depense.BienCedeSansRemuneration(e.veryLowValue ?? false)
    case 'prohibited_advertising': return Coef.Depense.PubliciteProhibee(null)
    case 'passenger_transport': return Coef.Depense.TransportDePersonnes(e.publicOperatorOrStaffShuttle ?? false)
    case 'passenger_vehicle': return Coef.Depense.VehiculeTransportDePersonnes(vehicleException(e.exception))
    case 'passenger_vehicle_part': return Coef.Depense.ElementDeVehicule(vehicleException(e.exception))
    case 'jet_fuel_or_petroleum': return Coef.Depense.CarbureacteurOuProduitPetrolier(e.article298Case1Bis ?? false)
    case 'article_266_or_297a': return Coef.Depense.BienOuServiceArticle266Ou297A(null)
  }
}

/**
 * Whether an expense is excluded from the right of deduction (CGI ann. II art.
 * 206, IV, 2): the case (1 to 10, 0 for none) and the coefficient d'admission
 * (0 when excluded, else 1). `relatedService`: the expense is a service (rental,
 * upkeep...) for the good described, excluded under 10° when the good is under
 * 1° to 8°. Fuels with a partial deduction are in fuelVatDeduction.
 */
export function vatDeductionExclusion(input: { asOf: string; expense: ExcludedExpense; relatedService?: boolean }): Dated<{ excluded: boolean; exclusionCase: number; admissionPercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = Coef.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Coef.admissionNulle({ dateAppreciationIn: asOf, depenseIn: expenseOf(input.expense), serviceAfferentIn: input.relatedService ?? false })
  const exclusionCase = Number(r.cas)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: COEFFICIENT_SOURCES[texte.tag], excluded: exclusionCase > 0, exclusionCase, admissionPercent: percent(r.coefficientAdmission) }
}

/** VAT deductible on a good or service: the VAT borne times its coefficient de déduction in whole percents, rounded to the cent (CGI ann. II art. 205). */
export function deductibleVat(input: { asOf: string; vatCents: number; deductionPercent: number }): Dated<{ deductibleCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ded.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isInteger(input.deductionPercent) || input.deductionPercent < 0 || input.deductionPercent > 100) throw new RangeError('deductionPercent must be a whole percent')
  const r = Ded.taxeDeductible({ dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents'), coefficientDeductionIn: new R.Decimal(BigInt(input.deductionPercent), 100n) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. II, art. 205', 'LEGIARTI000006294407')], deductibleCents: cents(r.taxeDeductible) }
}

// VAT on fuel (CGI art. 298, 4, 1°; CIBS art. L221-38 from 2027)

export type Fuel = 'diesel' | 'petrol' | 'natural_gas' | 'lpg' | 'jet_fuel' | 'lubricant'

export interface FuelVatInput {
  asOf: string
  fuel: Fuel
  /** Vehicle or engine excluded from the right to deduct (a passenger car), or rented without deduction of the rental's VAT. */
  excludedVehicle: boolean
  /** Resold as is (CGI 298, 4, 1° bis), engine tests (a), or a case of CIBS L221-39. */
  outsideLimit?: boolean
  vatCents: number
}

/** VAT deductible on a fuel: 80 % for diesel and petrol, 50 % for gas, none for jet fuel (and lubricants until 2026) when the vehicle is excluded from deduction. */
export function fuelVatDeduction(input: FuelVatInput): Dated<{ nonDeductiblePercent: number; deductibleCents: number }> {
  const asOf = day(input.asOf)
  const cibs = FuelCibs.texteApplicable({ dateAppreciationIn: asOf }).texte
  const pct = (d: R.Decimal) => Number((d.num * 100n) / d.den)
  if (cibs.tag !== 'AucunTexte') {
    const C = FuelCibs.CategorieCarburant
    const category = { diesel: C.Gazoles, petrol: C.Essences, natural_gas: C.GazNaturels, lpg: C.GazDePetrolesLiquefies, jet_fuel: C.Carbureacteurs, lubricant: null }[input.fuel]
    // CIBS L221-38 names fuels only; lubricants are not written here.
    if (category === null) return { applicable: false, asOf: input.asOf }
    const r = FuelCibs.deductionCarburant({ dateAppreciationIn: asOf, categorieIn: category(null), vehiculeExcluIn: input.excludedVehicle, exceptionL221_39In: input.outsideLimit ?? false, taxeIn: money(input.vatCents, 'vatCents') })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L221-38', 'LEGIARTI000054525189')], nonDeductiblePercent: pct(r.fractionNonDeductible), deductibleCents: cents(r.taxeDeductible) }
  }
  const { texte } = FuelCgi.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const K = FuelCgi.Carburant
  const fuel = { diesel: K.Gazole, petrol: K.Essence, natural_gas: K.GazNaturel, lpg: K.GazDePetroleLiquefie, jet_fuel: K.Carbureacteur, lubricant: K.Lubrifiant }[input.fuel]
  const r = FuelCgi.deductionCarburant({ dateAppreciationIn: asOf, carburantIn: fuel(null), vehiculeExcluIn: input.excludedVehicle, horsLimitationIn: input.outsideLimit ?? false, taxeIn: money(input.vatCents, 'vatCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 298, 4, 1°', 'LEGIARTI000044873424')], nonDeductiblePercent: pct(r.fractionNonDeductible), deductibleCents: cents(r.taxeDeductible) }
}

// Franchise ceilings of the first year (CGI art. 293 D, III; CIBS art. L233-13 from 2027)

/** A franchise ceiling of `year`, in proportion of the days left in the year from the start of the activity (start day included), rounded to the nearest cent; the whole ceiling in any other year. */
export function proratedFranchiseCeiling(input: { asOf: string; year: number; activityStart: string; ceilingCents: number }): Dated<{ ceilingCents: number }> {
  const asOf = day(input.asOf)
  const args = { dateAppreciationIn: asOf, anneeIn: count(input.year, 'year'), debutActiviteIn: day(input.activityStart), plafondIn: money(input.ceilingCents, 'ceilingCents') }
  const cibs = ProrataCibs.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = ProrataCibs.plafondAjuste(args)
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L233-13', 'LEGIARTI000054524556')], ceilingCents: cents(r.plafondAjuste) }
  }
  const { texte } = Prorata.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const id = { Cgi293d2008_08_06: 'LEGIARTI000019288097', Cgi293d2025_01_01: 'LEGIARTI000048826679', Cgi293d2025_03_01: 'LEGIARTI000052488147' }[texte.tag]
  const r = Prorata.plafondAjuste(args)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 293 D, III', id)], ceilingCents: cents(r.plafondAjuste) }
}

// VAT rates (CGI art. 278, 279, 278-0 bis and 296; CIBS art. L213-151 from 2027)

export type VatTerritory = 'mainland' | 'corsica' | 'overseas'

/** The general VAT rates on a day, in basis points (2000 = 20 %). */
export interface VatRates {
  /** Taux normal. */
  normalBp: number
  /** Taux intermédiaire (CIBS), taux réduit of CGI 279. */
  intermediateBp: number
  /** Taux réduit (CGI 278-0 bis). */
  reducedBp: number
  /** Taux très réduit; from 2027 only (CIBS L213-151): before, the 2,1 % rates are set article by article. */
  superReducedBp?: number
  /** Taux nul; from 2027 only (CIBS L213-151). */
  zeroBp?: number
  /**
   * The taux particuliers of the territory, highest first: Corsica 13 % and
   * 0,9 %, overseas 1,75 % and 1,05 %; none in mainland France. CGI 297
   * applies until 2026-12-31 (LEGI's end on 2026-09-01 is the first entry
   * into force of ordonnance n° 2025-1247, moved to 2027-01-01 by its art. 49).
   */
  particularBp?: number[]
}

const bp = (d: R.Decimal): number => Number((d.num * 10000n) / d.den)

type Particular = { corse: readonly R.Decimal[]; outreMer: readonly R.Decimal[] }
const particularOf = (territory: VatTerritory, rs: Particular[]): number[] =>
  territory === 'mainland' ? [] : [...new Set(rs.flatMap((r) => (territory === 'corsica' ? r.corse : r.outreMer).map(bp)))].sort((a, b) => b - a)

/**
 * The general VAT rates in force on `asOf` in a territory: mainland France
 * and Corsica (its particular rates of CGI 297 / CIBS L213-152 aside), or
 * Guadeloupe, Martinique and La Réunion. Which rate applies to a good or a
 * service is not computed here.
 */
export function vatRates(input: { asOf: string; territory: VatTerritory }): Dated<VatRates> {
  const asOf = day(input.asOf)
  const overseas = input.territory === 'overseas'
  const cibs = RateCibs.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const T = RateCibs.Territoire
    const r = RateCibs.niveauxTaux({ dateAppreciationIn: asOf, territoireIn: (overseas ? T.GuadeloupeMartiniqueReunion : T.Metropole)(null) })
    const a = { dateAppreciationIn: asOf }
    const particularBp = particularOf(input.territory, [PartAgri.tauxParticuliers(a), PartEnergy.tauxParticuliers(a), PartPress.tauxParticuliers(a), PartShows.tauxParticuliers(a)])
    const particularSources = input.territory === 'mainland' ? [] : [art('CIBS, art. L213-167', 'LEGIARTI000054525972'), art('CIBS, art. L213-190', 'LEGIARTI000054525892'), art('CIBS, art. L213-212', 'LEGIARTI000054525829'), art('CIBS, art. L213-230', 'LEGIARTI000054525777')]
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L213-151', 'LEGIARTI000054526012'), ...particularSources],
      normalBp: bp(r.normal), intermediateBp: bp(r.intermediaire), reducedBp: bp(r.reduit), superReducedBp: bp(r.tresReduit), zeroBp: bp(r.nul), particularBp }
  }
  const t278 = Rate278.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t278.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (overseas) {
    const t = RateDom.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (t.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = RateDom.taux({ dateAppreciationIn: asOf })
    const particularBp = particularOf('overseas', [PartDom.tauxParticuliers({ dateAppreciationIn: asOf })])
    return { applicable: true, asOf: input.asOf, version: t.tag, sources: [art('CGI, art. 296', 'LEGIARTI000028419532'), art('CGI, art. 296 bis', 'LEGIARTI000006309578')],
      normalBp: bp(r.tauxNormal), intermediateBp: bp(r.tauxReduit), reducedBp: bp(r.tauxReduit), particularBp }
  }
  const normal = Rate278.taux({ dateAppreciationIn: asOf }).taux
  const intermediate = Rate279.taux({ dateAppreciationIn: asOf }).taux
  const reduced = Rate2780bis.taux({ dateAppreciationIn: asOf }).taux
  const sources = [art('CGI, art. 278', 'LEGIARTI000026950057'), art('CGI, art. 279', 'LEGIARTI000053562872'), art('CGI, art. 278-0 bis', 'LEGIARTI000053562844')]
  let particularBp: number[] | undefined = []
  if (input.territory === 'corsica') {
    const t297 = PartCorse.texteApplicable({ dateAppreciationIn: asOf }).texte
    particularBp = t297.tag === 'AucunTexte' ? undefined : particularOf('corsica', [PartCorse.tauxParticuliers({ dateAppreciationIn: asOf })])
    if (t297.tag !== 'AucunTexte') sources.push(art('CGI, art. 297', 'LEGIARTI000048827176'))
  }
  return { applicable: true, asOf: input.asOf, version: t278.tag, sources,
    normalBp: bp(normal), intermediateBp: bp(intermediate), reducedBp: bp(reduced), ...(particularBp ? { particularBp } : {}) }
}

// Day of the monthly or quarterly return (CIBS art. A161-29 and A161-30; CGI ann. IV art. 39 until 2024)

export type VatFilingPlace = 'paris_inner_ring' | 'other' | 'non_residents'
export type VatFilingLegalForm = 'sole_trader' | 'company' | 'sa' | 'other'

/** Paris, Hauts-de-Seine, Seine-Saint-Denis and Val-de-Marne. */
export const vatFilingPlaceOfPostalCode = (postalCode: string): VatFilingPlace => (/^(75|92|93|94)\d{3}$/.test(postalCode.trim()) ? 'paris_inner_ring' : 'other')

/** The versions of CGI ann. IV art. 39 that set the day themselves (the one of 2025 refers to the CIBS). */
const FILING_DAY_CGI_IDS: Record<Exclude<FilingDayCgi.Texte['tag'], 'AucunTexte' | 'Cgian439_2025_01_01'>, string> = {
  Cgian439_2012_02_23: 'LEGIARTI000025393144',
  Cgian439_2015_01_01: 'LEGIARTI000030190488',
  Cgian439_2021_01_16: 'LEGIARTI000043055856',
  Cgian439_2022_02_05: 'LEGIARTI000045120090',
}

/**
 * The day of the month following the period, from the 15th to the 24th, by
 * which the CA3 is due: by place of filing, legal form, SIREN (companies) or
 * first letter of the name (sole traders); the 19th for the taxpayers not
 * established in France. From 2025 (CIBS art. A161-29 and A161-30), the 24th
 * when VAT became due in the period on an import or on petroleum products
 * leaving suspension. Until 2024 (CGI ann. IV art. 39, from its version of
 * 23 February 2012), the 24th for a return showing imports (from 5 February
 * 2022) and for a taxpayer liable to the VAT of petroleum products (from 16
 * January 2021). Weekends and holidays are not applied.
 */
export function vatFilingDay(input: { asOf: string; place: VatFilingPlace; legalForm: VatFilingLegalForm; siren?: string; surname?: string; importVat?: boolean; petroleumVat?: boolean }): Dated<{ day: number }> {
  const asOf = day(input.asOf)
  const { texte } = FilingDay.texteApplicable({ dateAppreciationIn: asOf })
  const cgi = FilingDayCgi.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (texte.tag === 'AucunTexte' && (cgi.tag === 'AucunTexte' || cgi.tag === 'Cgian439_2025_01_01')) return { applicable: false, asOf: input.asOf }
  const paris = input.place === 'paris_inner_ring'
  const needsSiren = paris && (input.legalForm === 'company' || input.legalForm === 'sa')
  if (needsSiren && !/^\d{9}$/.test(input.siren ?? '')) throw new TypeError('siren (9 digits) is required for a company filing in Paris, Hauts-de-Seine, Seine-Saint-Denis or Val-de-Marne')
  const needsName = input.place !== 'non_residents' && input.legalForm === 'sole_trader'
  const initial = (input.surname ?? '').trim().normalize('NFD').charAt(0).toUpperCase()
  if (needsName && !/^[A-Z]$/.test(initial)) throw new TypeError('surname is required for a sole trader')
  const nameAToH = needsName && initial <= 'H'
  const sirenStart = BigInt(needsSiren ? Number(input.siren!.slice(0, 2)) : 0)
  if (texte.tag === 'AucunTexte') {
    // Before the CIBS: the grid of CGI ann. IV art. 39, 1, 1°, b, c and e.
    if (cgi.tag === 'AucunTexte' || cgi.tag === 'Cgian439_2025_01_01') return { applicable: false, asOf: input.asOf }
    const L = FilingDayCgi.LieuImposition
    const F = FilingDayCgi.FormeJuridique
    const lieu = { paris_inner_ring: L.ParisPetiteCouronne, other: L.AutresDepartements, non_residents: L.NonEtablis }[input.place]
    const forme = { sole_trader: F.EntrepriseIndividuelle, company: F.SocieteAutreQueSA, sa: F.SocieteAnonyme, other: F.Autre }[input.legalForm]
    const r = FilingDayCgi.jourLimite({
      dateAppreciationIn: asOf,
      lieuIn: lieu(null),
      formeIn: forme(null),
      nomDeAAHIn: nameAToH,
      sirenDeuxPremiersChiffresIn: sirenStart,
      declarationRecapitulativeGroupeIn: false,
      tvaProduitsPetroliersIn: input.petroleumVat ?? false,
      importationsDeclareesIn: input.importVat ?? false,
    })
    if (r.jourLimite.tag !== 'Present') return { applicable: false, asOf: input.asOf }
    return { applicable: true, asOf: input.asOf, version: cgi.tag, sources: [art('CGI, annexe IV, art. 39', FILING_DAY_CGI_IDS[cgi.tag])], day: Number(r.jourLimite.value) }
  }
  const L = FilingDay.LieuDepot
  const F = FilingDay.FormeJuridique
  const lieu = { paris_inner_ring: L.ParisPetiteCouronne, other: L.AutresDepartements, non_residents: L.NonResidents }[input.place]
  const forme = { sole_trader: F.EntrepriseIndividuelle, company: F.SocieteAutreQueSA, sa: F.SocieteAnonyme, other: F.Autre }[input.legalForm]
  const base = FilingDay.jourLimite({ dateAppreciationIn: asOf, lieuIn: lieu(null), formeIn: forme(null), nomDeAAHIn: nameAToH, sirenDeuxPremiersChiffresIn: sirenStart })
  const on24 = (input.importVat ?? false) || (input.petroleumVat ?? false)
  const r = FilingDayImport.jour({ dateAppreciationIn: asOf, jourA161_29In: base.jourLimite, tvaImportationOuSortieDeSuspensionIn: on24 })
  const sources = [art('CIBS, art. A161-29', texte.tag === 'Cibsa16129_2025_01_01' ? 'LEGIARTI000049803720' : 'LEGIARTI000051359495')]
  if (on24) sources.push(art('CIBS, art. A161-30', 'LEGIARTI000049803722'))
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, day: Number(r.jourLimite) }
}
