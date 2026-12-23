/** VAT rules: franchise en base, CA3 periodicity, deduction coefficient. */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, optionalCents, type CeilingPair, type Dated, type LawSource } from '../commun/common.js'
import * as Cgi293B from '../../generated/Cgi_293_b.js'
import * as Cgi293E from '../../generated/Cgi_293_e.js'
import * as CibsL2333 from '../../generated/Cibs_l233_3.js'
import * as CibsL23321 from '../../generated/Cibs_l233_21.js'
import * as Ca3 from '../../generated/Cgi_287.js'
import * as Coef from '../../generated/Cgian2_206.js'
import * as Terr294 from '../../generated/Cgi_294.js'
import * as TerrL2117 from '../../generated/Cibs_l211_7.js'
import * as Ex261 from '../../generated/Cgi_261.js'
import * as Ex261C from '../../generated/Cgi_261_c.js'
import * as Ex261D from '../../generated/Cgi_261_d.js'
import * as ExL21393 from '../../generated/Cibs_l213_93.js'
import * as ExL213121 from '../../generated/Cibs_l213_121.js'
import * as ExL213129 from '../../generated/Cibs_l213_129.js'
import * as ExL213137 from '../../generated/Cibs_l213_137.js'
import * as ExL213140 from '../../generated/Cibs_l213_140.js'
import * as ExL23128 from '../../generated/Cibs_l231_28.js'
import * as ExL213123 from '../../generated/Cibs_l213_123.js'
import * as Opt260 from '../../generated/Cgi_260.js'
import * as Opt260B from '../../generated/Cgi_260_b.js'
import * as OptL213134 from '../../generated/Cibs_l213_134.js'
import * as OptL23127 from '../../generated/Cibs_l231_27.js'
import * as Ded from '../../generated/Cgian2_205.js'
import * as FuelCgi from '../../generated/Cgi_298.js'
import * as Prorata from '../../generated/Cgi_293_d.js'
import * as ProrataCibs from '../../generated/Cibs_l233_13.js'
import * as FuelCibs from '../../generated/Cibs_l221_38.js'
import * as Rate278 from '../../generated/Cgi_278.js'
import * as Rate279 from '../../generated/Cgi_279.js'
import * as Catering2027 from '../../generated/Cibs_l213_262.js'
import * as Rate2780bis from '../../generated/Cgi_278_0_bis.js'
import * as RateDom from '../../generated/Cgi_296.js'
import * as FilingDay from '../../generated/Cibs_a161_29.js'
import * as FilingDayImport from '../../generated/Cibs_a161_30.js'
import * as FilingDayCgi from '../../generated/Cgian4_39.js'
import * as RateCibs from '../../generated/Cibs_l213_151.js'
import * as PartDom from '../../generated/Cgi_296_bis.js'
import * as PartCorse from '../../generated/Cgi_297.js'
import * as Ord202512474 from '../../generated/Ordonnance_2025_1247_49.js'
import * as Rate281quater from '../../generated/Cgi_281_quater.js'
import * as Rate281sexies from '../../generated/Cgi_281_sexies.js'
import * as PartAgri from '../../generated/Cibs_l213_167.js'
import * as PartEnergy from '../../generated/Cibs_l213_190.js'
import * as PartPress from '../../generated/Cibs_l213_212.js'
import * as PartShows from '../../generated/Cibs_l213_230.js'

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
  /**
   * First day of the economic activities. In its calendar year, the
   * ceilings of that year are adjusted in proportion of the days from it to
   * 31 December (CGI art. 293 D, III; CIBS art. L233-13): the current-year
   * ceilings that year, the previous-year ceilings the year after. Leave out
   * for an activity started before the previous year.
   */
  activityStart?: string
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
  /**
   * The company pays no VAT on its sales and services, so collects none: the
   * franchise « dispense du paiement de la taxe » (CGI art. 293 B, I and I
   * bis) until 2026; from 2027 its operations fall under the exonération
   * dérogatoire of CIBS art. L233-21. False when the company is not under
   * the franchise (ceiling exceeded, option for payment, not established).
   */
  vatPaymentWaived: boolean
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
    debutActiviteIn: input.activityStart === undefined ? R.absent : R.present(day(input.activityStart)),
  }
  let version: FranchiseVersion
  let r: { franchisee: boolean; depassementAnneePrecedente: boolean; depassementAnneeEnCours: boolean; plafondPrincipal: Ceiling; plafondSecondaire: Ceiling }
  let waived: boolean
  let sources: LawSource[]
  if (CibsL2333.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'Cibs') {
    version = 'Cibs'
    r = CibsL2333.entrepriseFranchisee({ ...common, activiteIn: general ? CibsL2333.Activite.Generale(null) : CibsL2333.Activite.AvocatAuteurArtisteInterprete(null) })
    const e = CibsL23321.operationFranchisee({ dateAppreciationIn: asOf, soumiseALaFranchiseFrancaiseIn: r.franchisee })
    waived = e.exonerationDerogatoire
    sources = [...FRANCHISE_SOURCES.Cibs, art('CIBS, art. L233-21', 'LEGIARTI000054524534')]
    if (input.activityStart !== undefined) sources.push(art('CIBS, art. L233-13', 'LEGIARTI000054524556'))
  } else if (Cgi293B.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'Cgi293B') {
    version = 'Cgi293B'
    const c = Cgi293B.entrepriseFranchisee({ ...common, activiteIn: general ? Cgi293B.Activite.Generale(null) : Cgi293B.Activite.AvocatAuteurArtisteInterprete(null) })
    r = c
    waived = c.dispenseDuPaiement
    sources = input.activityStart === undefined ? FRANCHISE_SOURCES.Cgi293B : [...FRANCHISE_SOURCES.Cgi293B, art('CGI, art. 293 D, III', 'LEGIARTI000052488147')]
  } else {
    return { applicable: false, asOf: input.asOf }
  }
  const pair = (p: Ceiling): CeilingPair => ({ previousYearCents: cents(p.anneeCivilePrecedente), currentYearCents: cents(p.anneeEnCours) })
  return {
    applicable: true,
    asOf: input.asOf,
    version,
    sources,
    eligible: r.franchisee,
    vatPaymentWaived: waived,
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

/** Minimum length of the option for monthly returns, in calendar quarters (CGI art. 287, 3 bis, wording of 2027: four); null under an earlier wording, which has no such option. */
export function ca3MonthlyOptionRules(input: { asOf: string }): Dated<{ minimumQuarters: number | null }> {
  const asOf = day(input.asOf)
  const { texte } = Ca3.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ca3.optionMensuelle({ dateAppreciationIn: asOf })
  const quarters = r.dureeMinimaleTrimestres.tag === 'Present' ? Number(r.dureeMinimaleTrimestres.value) : null
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: CA3_SOURCES[texte.tag], minimumQuarters: quarters }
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

// Turnover compared with the franchise ceilings before 2027 (CGI art. 293 D, I and II)

/** Amounts excluding VAT of a period, by category of CGI art. 293 D, I, B, cents. Each defaults to 0. */
export interface FranchiseTurnoverOperations {
  /** 1° Supplies that would be taxed without the franchise. */
  taxableCents?: number
  /** 2° Exempt with a right to deduct (art. 262, II, 8° to 10°; art. 298 undecies). */
  exemptWithDeductionCents?: number
  /** 3° Exempt under art. 262, I and II, 1° to 7°, 12° and 14°, art. 262-00 bis and 263. */
  exempt262And263Cents?: number
  /** 4° Exempt under art. 262 ter, I, 1° and 3°. */
  exempt262TerCents?: number
  /** 5° Real estate, financial, insurance and reinsurance operations (art. 261 C, 1° and 2°) that are not accessory. */
  realEstateAndFinancialCents?: number
  /** Disposals of tangible or intangible capital goods included in the amounts above: not taken into account. */
  capitalGoodsDisposalsCents?: number
}

/**
 * Turnover compared with the franchise ceilings from 1 January 2025 to 31
 * December 2026 (CGI art. 293 D, I and II): the turnover realised in France,
 * the sum of the five categories of I, B, without the disposals of capital
 * goods; and the turnover in the Union, the same plus the turnover realised
 * in the other member states (II). No rule under the 2008 wording (before
 * 2025) nor from 2027 (franchiseReferenceAmounts, CIBS art. L233-14).
 */
export function franchiseTurnover293D(input: { asOf: string; operations: FranchiseTurnoverOperations; otherMemberStatesCents?: number }): Dated<{ franceCents: number; unionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Prorata.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag !== 'Cgi293d2025_01_01' && texte.tag !== 'Cgi293d2025_03_01') return { applicable: false, asOf: input.asOf }
  const o = input.operations
  const r = Prorata.chiffreAffairesDeReference({
    dateAppreciationIn: asOf,
    operationsIn: {
      taxables: money(o.taxableCents ?? 0, 'operations.taxableCents'),
      exonereesAvecDeduction: money(o.exemptWithDeductionCents ?? 0, 'operations.exemptWithDeductionCents'),
      exonerees262_263: money(o.exempt262And263Cents ?? 0, 'operations.exempt262And263Cents'),
      exonerees262Ter: money(o.exempt262TerCents ?? 0, 'operations.exempt262TerCents'),
      immobilieresFinancieres: money(o.realEstateAndFinancialCents ?? 0, 'operations.realEstateAndFinancialCents'),
      cessionsBiensInvestissement: money(o.capitalGoodsDisposalsCents ?? 0, 'operations.capitalGoodsDisposalsCents'),
    },
    chiffreAffairesAutresEtatsMembresIn: money(input.otherMemberStatesCents ?? 0, 'otherMemberStatesCents'),
  })
  const id = texte.tag === 'Cgi293d2025_01_01' ? 'LEGIARTI000048826679' : 'LEGIARTI000052488147'
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 293 D, I et II', id)], franceCents: cents(r.chiffreAffairesFrance), unionCents: cents(r.chiffreAffairesUnion) }
}

// Dispense of payment of the franchise before 2027 (CGI art. 293 B, I and I bis)

/**
 * From 1 March 2025 to 31 December 2026, the franchise "dispense du paiement
 * de la taxe sur la valeur ajoutée" the company under it, for its supplies of
 * goods and services (CGI art. 293 B, I and I bis, A): it collects no VAT.
 * Whether the company is under the franchise is franchiseEligibility. From
 * 2027: franchiseOperationExemption (CIBS art. L233-21).
 */
export function franchisePaymentDispense(input: { asOf: string; underFranchise: boolean }): Dated<{ dispensed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi293B.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi293B.dispensePaiement({ dateAppreciationIn: asOf, franchiseIn: input.underFranchise })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 293 B, I et I bis', 'LEGIARTI000052488142')], dispensed: r.dispenseDuPaiement }
}

// Consequences of the franchise: no deduction, no VAT on invoices, mention (CGI art. 293 E)

/** Legal basis of the franchise: CGI art. 293 B, 293 B bis, or the franchise of another member state (directive 2006/112/CE, title XII, chapter 1, section 2). */
export type FranchiseBasis = '293B' | '293Bbis' | 'otherMemberState'

const FRANCHISE_MENTIONS: Record<Cgi293E.Mention['tag'], string | null> = {
  AucuneMention: null,
  TvaNonApplicableArticle293B: 'TVA non applicable, article 293 B du CGI',
  TvaNonApplicableArticle293BBis: 'TVA non applicable, article 293 B bis du CGI',
}

export interface FranchiseConsequences {
  /** I: no deduction of the VAT on goods and services used for the operations under the franchise. */
  deductionBarred: boolean
  /** II: the VAT may not appear on invoices, fee notes or documents in their place (293 B and 293 B bis). */
  vatOnInvoiceBarred: boolean
  /** II: the mention the invoice carries, word for word; null for a franchise of another member state. */
  invoiceMention: string | null
  /** II: a reference to art. 284 of directive 2006/112/CE may take the mention's place. */
  directiveArticle284ReferenceAllowed: boolean
}

/**
 * What the franchise entails (CGI art. 293 E, wording from 1 January 2025):
 * no deduction (I), no VAT on invoices and the mention of the legal basis
 * (II). LEGI gives the wording no end; the franchise of art. 293 B ends on 31
 * December 2026 (from 2027: franchiseOperationExemption, CIBS art. L233-21).
 */
export function franchiseConsequences(input: { asOf: string; basis: FranchiseBasis }): Dated<FranchiseConsequences> {
  const asOf = day(input.asOf)
  const { texte } = Cgi293E.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const B = Cgi293E.BaseDeLaFranchise
  const base = { '293B': B.Article293B, '293Bbis': B.Article293BBis, otherMemberState: B.AutreEtatMembre }[input.basis](null)
  const r = Cgi293E.consequencesFranchise({ dateAppreciationIn: asOf, baseIn: base })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 293 E', 'LEGIARTI000048826675')],
    deductionBarred: r.deductionInterdite,
    vatOnInvoiceBarred: r.taxeSurFactureInterdite,
    invoiceMention: FRANCHISE_MENTIONS[r.mention.tag],
    directiveArticle284ReferenceAllowed: r.referenceArticle284DirectiveAdmise,
  }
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
  /**
   * Taux très réduit (CIBS L213-151) from 2027. Before, in mainland France
   * and Corsica, the 2,1 % that CGI 281 quater (medicines reimbursed by
   * social security, from its version of 31 December 2012) and 281 sexies
   * (from 31 March 2001) set: the same rate in both. Absent overseas before
   * 2027 and when neither article applies.
   */
  superReducedBp?: number
  /** Taux nul; from 2027 only (CIBS L213-151): no CGI article sets a 0 % rate before (exemptions are not a rate). */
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
  const a = { dateAppreciationIn: asOf }
  const superReduced: number[] = []
  if (Rate281quater.texteApplicable(a).texte.tag !== 'AucunTexte') {
    superReduced.push(bp(Rate281quater.taux(a).taux))
    sources.push(art('CGI, art. 281 quater', 'LEGIARTI000028416981'))
  }
  if (Rate281sexies.texteApplicable(a).texte.tag !== 'AucunTexte') {
    superReduced.push(bp(Rate281sexies.taux(a).taux))
    sources.push(art('CGI, art. 281 sexies', 'LEGIARTI000006309516'))
  }
  if (new Set(superReduced).size > 1) throw new Error('CGI 281 quater and 281 sexies give two rates')
  return { applicable: true, asOf: input.asOf, version: t278.tag, sources,
    normalBp: bp(normal), intermediateBp: bp(intermediate), reducedBp: bp(reduced), ...(superReduced.length ? { superReducedBp: superReduced[0] } : {}), ...(particularBp ? { particularBp } : {}) }
}

// Entry into force of the recodification of VAT in the CIBS (ordonnance n° 2025-1247, art. 49)

const ORD_2025_1247_49: Record<Exclude<Ord202512474.Texte['tag'], 'AucunTexte'>, string> = {
  Ordonnance2025124749_2025_12_21: 'LEGIARTI000053100911',
  Ordonnance2025124749_2026_07_29: 'LEGIARTI000054587047',
}

/**
 * The day ordonnance n° 2025-1247 (VAT moved from the CGI to the CIBS)
 * enters into force, by the wording of its article 49 in force on `asOf`
 * (any day): 1 September 2026 in the original wording, 1 January 2027 from
 * the wording of 29 July 2026; and whether it is in force on `asOf`. The
 * provisions article 49 excepts, which have their own dates, are left out.
 * Not applicable before 21 December 2025.
 */
export function cibsVatEntryIntoForce(asOf: string): Dated<{ entryIntoForce: string; inForce: boolean }> {
  const t = Ord202512474.texteApplicable({ dateAppreciationIn: day(asOf) }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Ord202512474.entreeEnVigueur({ dateAppreciationIn: day(asOf) })
  return {
    applicable: true,
    asOf,
    version: t.tag,
    sources: [art('Ordonnance n° 2025-1247 du 17 décembre 2025, art. 49', ORD_2025_1247_49[t.tag])],
    entryIntoForce: iso(r.dateDEntreeEnVigueur),
    inForce: r.enVigueur,
  }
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

// Energy subscriptions (CGI art. 278-0 bis, B)

/** A subscription to an energy distributed by networks; `powerKva` is the sum of the maximum powers subscribed by the subscriber on the site. */
export type EnergySubscription = { energy: 'electricity'; powerKva: number } | { energy: 'natural_gas' } | { energy: 'heat' }

const RATE_2780BIS_IDS: Record<Exclude<Rate2780bis.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi2780bis2014_01_01: 'LEGIARTI000028416983',
  Cgi2780bis2015_01_01: 'LEGIARTI000030021929',
  Cgi2780bis2016_01_01: 'LEGIARTI000031776596',
  Cgi2780bis2017_01_01: 'LEGIARTI000033810485',
  Cgi2780bis2017_12_30: 'LEGIARTI000036365728',
  Cgi2780bis2018_01_01: 'LEGIARTI000036426482',
  Cgi2780bis2019_01_01: 'LEGIARTI000037985965',
  Cgi2780bis2020_01_01: 'LEGIARTI000041467632',
  Cgi2780bis2020_04_26: 'LEGIARTI000041822855',
  Cgi2780bis2021_01_01: 'LEGIARTI000038046954',
  Cgi2780bis2021_05_01: 'LEGIARTI000043002420',
  Cgi2780bis2022_01_01: 'LEGIARTI000044983686',
  Cgi2780bis2023_01_01: 'LEGIARTI000046869157',
  Cgi2780bis2023_06_03: 'LEGIARTI000047622738',
  Cgi2780bis2024_01_01: 'LEGIARTI000048835271',
  Cgi2780bis2025_01_01: 'LEGIARTI000048852420',
  Cgi2780bis2025_03_01: 'LEGIARTI000051215148',
  Cgi2780bis2025_08_01: 'LEGIARTI000051240906',
  Cgi2780bis2025_10_01: 'LEGIARTI000051242372',
  Cgi2780bis2026_02_21: 'LEGIARTI000053574645',
  Cgi2780bis2026_03_01: 'LEGIARTI000053562844',
}

/**
 * The VAT rate of a subscription to an energy distributed by networks, in
 * mainland France: the reduced rate of CGI art. 278-0 bis, B for
 * electricity of 36 kVA at most, natural gas and calorific energy until 31
 * July 2025; from 1 August 2025 (loi n° 2025-127 du 14 février 2025, art.
 * 20) for calorific energy only, electricity and gas subscriptions taking
 * the normal rate of art. 278. Not applicable from 2027, when the rates are
 * those of the CIBS (art. L213-192 for heat, not written), nor before 2014.
 */
export function energySubscriptionVatRate(input: { asOf: string; subscription: EnergySubscription }): Dated<{ reducedRate: boolean; rateBasisPoints: number }> {
  const asOf = day(input.asOf)
  if (RateCibs.texteApplicable({ dateAppreciationIn: asOf }).texte.tag !== 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const t = Rate2780bis.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const sub = input.subscription
  if (sub.energy === 'electricity' && !(Number.isFinite(sub.powerKva) && sub.powerKva >= 0)) throw new RangeError(`powerKva must be a power in kVA, got ${sub.powerKva}`)
  const E = Rate2780bis.Energie
  const energie = sub.energy === 'electricity' ? E.Electricite(R.Decimal.of(String(sub.powerKva))) : sub.energy === 'natural_gas' ? E.GazNaturel(null) : E.EnergieCalorifique(null)
  const r = Rate2780bis.abonnement({ dateAppreciationIn: asOf, energieIn: energie })
  const sources = [art('CGI, art. 278-0 bis', RATE_2780BIS_IDS[t.tag])]
  if (r.tauxReduit) return { applicable: true, asOf: input.asOf, version: t.tag, sources, reducedRate: true, rateBasisPoints: bp(Rate2780bis.taux({ dateAppreciationIn: asOf }).taux) }
  return { applicable: true, asOf: input.asOf, version: t.tag, sources: [...sources, art('CGI, art. 278', 'LEGIARTI000026950057')], reducedRate: false, rateBasisPoints: bp(Rate278.taux({ dateAppreciationIn: asOf }).taux) }
}

// Exempt operations (CGI art. 261, 4, 4° a and 11°, 261 C, 261 D, 2° until 2026; CIBS art. L213-93, L213-121, L213-123, L213-129, L213-137, L213-140, L231-28 from 2027) and the options to tax them (CGI art. 260, 2° and 260 B; CIBS art. L213-134 and L231-27)

/** An operation that may be exempt from VAT, with the facts the exemption turns on. */
export type VatExemptOperation =
  /** Granting (or negotiating) a credit. */
  | { kind: 'credit' }
  /** Managing a credit or its guarantees; exempt when done by the lender. */
  | { kind: 'credit_management'; byLender: boolean }
  /** Deposits, current accounts, payments, transfers, debts, cheques (bank fees); debt collection is taxed. */
  | { kind: 'money_transfer'; debtCollection?: boolean }
  /** Insurance or reinsurance. */
  | { kind: 'insurance' }
  /** Insurance brokerage and intermediation. */
  | { kind: 'insurance_intermediation' }
  /** Continuing vocational training, by a public body or a certified (recognised) private body. */
  | { kind: 'vocational_training'; publicBody?: boolean; certifiedPrivateBody?: boolean }
  /** Postal service of the universal service, supplied by the universal service provider (La Poste). */
  | { kind: 'universal_postal_service'; byUniversalProvider: boolean }
  /** Tax or postage stamps (France, and from 2027 Monaco and Andorra); exempt when sold at their official (face) value, the default. */
  | { kind: 'stamps'; atOfficialValue?: boolean }
  /**
   * Rental of bare land or of unfurnished premises. For the lessor's option
   * (CGI art. 260, 2°, until 2026): the tenant is liable to VAT
   * (`tenantLiable`, default true); for a tenant who is not, the lease is
   * concluded from 1 January 1991 (`leaseFrom1991`, default true) and
   * mentions the option (`leaseMentionsOption`, default false); no option
   * for housing (`housing`) nor agricultural use, nor for land.
   */
  | { kind: 'bare_rental'; land?: boolean; parking?: boolean; lessorContinuesBusinessOrSharesProfits?: boolean; closelyAssociatedActivity?: boolean; agricultural?: boolean; housing?: boolean; tenantLiable?: boolean; leaseFrom1991?: boolean; leaseMentionsOption?: boolean }

export interface VatExemption {
  exempt: boolean
  /** The provision, e.g. 'article 261 C, 1°, c du CGI' or 'article L. 213-140 du CIBS'. */
  provision: string
  /** Mention for the invoice (CGI ann. II art. 242 nonies A, I, 12°): the exemption and its provision. */
  invoiceMention: string
  /**
   * The supplier may tax the exempt operation on option: the lessor of bare
   * premises (CGI art. 260, 2° until 2026; CIBS art. L231-27 from 2027), a
   * bank or financial operation (CGI art. 260 B; CIBS art. L213-134 from
   * 2027). Always false for an operation that is not exempt.
   */
  optionPossible: boolean
  /** The article of that option ('article 260 B du CGI', 'article 260, 2° du CGI', 'article L. 213-134 du CIBS', 'article L. 231-27 du CIBS'), null when there is none. */
  optionProvision: string | null
}

const exemptionOf = (exempt: boolean, provision: string, optionPossible = false, optionProvision: string | null = null): VatExemption => ({
  exempt,
  provision,
  invoiceMention: `Exonération de TVA, ${provision}`,
  optionPossible,
  optionProvision: optionPossible ? optionProvision : null,
})

const OPT_260B_IDS: Record<Exclude<Opt260B.Texte['tag'], 'AucunTexte'>, string> = { Cgi260b2010_03_11: 'LEGIARTI000021948727', Cgi260b2022_01_01: 'LEGIARTI000044983610' }

/**
 * The option to tax an exempt bank or financial operation: CIBS art.
 * L213-134 when it applies (from 2027, operations exempt by its paragraph,
 * L213-132 to L213-144), else CGI art. 260 B (operations of the banking and
 * financial activities, which `credit`, `credit_management` and
 * `money_transfer` are).
 */
function financialOption(asOf: R.CDate, exempt: boolean): { possible: boolean; provision: string; sources: LawSource[] } {
  const c = OptL213134.option({ dateAppreciationIn: asOf, exonereeParLeParagrapheIn: exempt })
  if (c.applicable) return { possible: c.optionPossible, provision: 'article L. 213-134 du CIBS', sources: c.optionPossible ? [art('CIBS, art. L213-134', 'LEGIARTI000054526062')] : [] }
  const t = Opt260B.texteApplicable({ dateAppreciationIn: asOf }).texte
  const r = Opt260B.option({ dateAppreciationIn: asOf, operationBancaireOuFinanciereIn: true, exonereeIn: exempt })
  return { possible: r.optionPossible, provision: 'article 260 B du CGI', sources: r.optionPossible && t.tag !== 'AucunTexte' ? [art('CGI, art. 260 B', OPT_260B_IDS[t.tag])] : [] }
}

/**
 * Whether an operation is exempt from VAT and under which provision, with
 * the mention the invoice carries. Until 31 December 2026 the CGI (art. 261,
 * 4, 4° a and 11°; 261 C, 1° and 2°; 261 D, 2°), from 1 January 2027 the CIBS
 * (art. L213-93, L213-121, L213-129, L213-137, L213-140, L231-28).
 */
export function vatExemption(input: { asOf: string; operation: VatExemptOperation }): Dated<VatExemption> {
  const asOf = day(input.asOf)
  const op = input.operation
  const done = (version: string, sources: LawSource[], r: VatExemption): Dated<VatExemption> => ({ applicable: true, asOf: input.asOf, version, sources, ...r })
  const cibs = (label: string, id: string): LawSource[] => [art(`CIBS, art. ${label}`, id)]
  switch (op.kind) {
    case 'credit':
    case 'credit_management': {
      const t = ExL213137.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (t.tag !== 'AucunTexte') {
        const r = ExL213137.exoneration({ dateAppreciationIn: asOf, octroiDUnCreditIn: op.kind === 'credit', gestionDUnCreditIn: op.kind === 'credit_management', parLePreteurIn: op.kind === 'credit_management' && op.byLender })
        const o = financialOption(asOf, r.exoneree)
        return done(t.tag, [...cibs('L213-137', 'LEGIARTI000054526054'), ...o.sources], exemptionOf(r.exoneree, `article L. 213-137, ${op.kind === 'credit' ? '1°' : '2°'} du CIBS`, o.possible, o.provision))
      }
      const c = Ex261C.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const credit = op.kind === 'credit' || op.byLender
      const r = Ex261C.exoneration({ dateAppreciationIn: asOf, operationIn: credit ? Ex261C.OperationExonerable.Credit(null) : Ex261C.OperationExonerable.AutreOperation(null) })
      const o = financialOption(asOf, r.exoneree)
      return done(c.tag, [art('CGI, art. 261 C', 'LEGIARTI000041467574'), ...o.sources], exemptionOf(r.exoneree, 'article 261 C, 1°, a du CGI', o.possible, o.provision))
    }
    case 'money_transfer': {
      const collection = op.debtCollection ?? false
      const t = ExL213140.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (t.tag !== 'AucunTexte') {
        const r = ExL213140.exoneration({ dateAppreciationIn: asOf, transfertDArgentIn: true, recouvrementDeCreancesIn: collection })
        const o = financialOption(asOf, r.exoneree)
        return done(t.tag, [...cibs('L213-140', 'LEGIARTI000054526046'), ...o.sources], exemptionOf(r.exoneree, 'article L. 213-140 du CIBS', o.possible, o.provision))
      }
      const c = Ex261C.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const r = Ex261C.exoneration({ dateAppreciationIn: asOf, operationIn: Ex261C.OperationExonerable.DepotsEtPaiements(collection) })
      const o = financialOption(asOf, r.exoneree)
      return done(c.tag, [art('CGI, art. 261 C', 'LEGIARTI000041467574'), ...o.sources], exemptionOf(r.exoneree, 'article 261 C, 1°, c du CGI', o.possible, o.provision))
    }
    case 'insurance':
    case 'insurance_intermediation': {
      const t = ExL213129.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (t.tag !== 'AucunTexte') {
        const r = ExL213129.exoneration({ dateAppreciationIn: asOf, assuranceOuReassuranceIn: op.kind === 'insurance', intermediationEnAssuranceIn: op.kind === 'insurance_intermediation', serviceAfferentDeLIntermediaireIn: false, releveDeLArticleL213_25In: false })
        return done(t.tag, cibs('L213-129', 'LEGIARTI000054526076'), exemptionOf(r.exoneree, `article L. 213-129, ${op.kind === 'insurance' ? '1°' : '2°'} du CIBS`))
      }
      const c = Ex261C.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const r = Ex261C.exoneration({ dateAppreciationIn: asOf, operationIn: Ex261C.OperationExonerable.Assurance(null) })
      return done(c.tag, [art('CGI, art. 261 C', 'LEGIARTI000041467574')], exemptionOf(r.exoneree, 'article 261 C, 2° du CGI'))
    }
    case 'stamps': {
      const official = op.atOfficialValue ?? true
      const t = ExL213123.exoneration({ dateAppreciationIn: asOf, timbreIn: true, aSaValeurOfficielleIn: official })
      if (t.applicable) return done('Cibsl213123_2027_01_01', cibs('L213-123', 'LEGIARTI000054526102'), exemptionOf(t.exoneree, 'article L. 213-123 du CIBS'))
      const c = Ex261C.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      // 261 C, 3°: « Les livraisons à leur valeur officielle de timbres fiscaux et de timbres-poste »
      const r = Ex261C.exoneration({ dateAppreciationIn: asOf, operationIn: official ? Ex261C.OperationExonerable.Timbres(null) : Ex261C.OperationExonerable.AutreOperation(null) })
      return done(c.tag, [art('CGI, art. 261 C', 'LEGIARTI000041467574')], exemptionOf(r.exoneree, 'article 261 C, 3° du CGI'))
    }
    case 'vocational_training':
    case 'universal_postal_service': {
      if (op.kind === 'vocational_training') {
        const t = ExL21393.texteApplicable({ dateAppreciationIn: asOf }).texte
        if (t.tag !== 'AucunTexte') {
          const r = ExL21393.exoneration({ dateAppreciationIn: asOf, formationProfessionnelleContinueIn: true, organismePublicIn: op.publicBody ?? false, organismePriveReconnuIn: op.certifiedPrivateBody ?? false })
          return done(t.tag, cibs('L213-93', 'LEGIARTI000054526207'), exemptionOf(r.exoneree, 'article L. 213-93 du CIBS'))
        }
      } else {
        const t = ExL213121.texteApplicable({ dateAppreciationIn: asOf }).texte
        if (t.tag !== 'AucunTexte') {
          const r = ExL213121.exoneration({ dateAppreciationIn: asOf, serviceUniverselPostalIn: true, fourniParLePrestataireIn: op.byUniversalProvider })
          return done(t.tag, cibs('L213-121', 'LEGIARTI000054526107'), exemptionOf(r.exoneree, 'article L. 213-121 du CIBS'))
        }
      }
      const c = Ex261.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const training = op.kind === 'vocational_training'
      const r = Ex261.exonerationsDuQuatre({
        dateAppreciationIn: asOf,
        formationProfessionnelleContinueIn: training,
        personneMoraleDeDroitPublicIn: training && (op.publicBody ?? false),
        titulaireDeLAttestationIn: training && (op.certifiedPrivateBody ?? false),
        serviceUniverselPostalIn: !training,
        prestataireDuServiceUniverselIn: !training && op.byUniversalProvider,
      })
      return done(c.tag, [art('CGI, art. 261', VAT_261_IDS[c.tag])], training ? exemptionOf(r.formationExoneree, 'article 261, 4, 4° a du CGI') : exemptionOf(r.servicePostalExonere, 'article 261, 4, 11° du CGI'))
    }
    case 'bare_rental': {
      const t = ExL23128.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (t.tag !== 'AucunTexte') {
        const r = ExL23128.exoneration({ dateAppreciationIn: asOf, terrainNonAmenageIn: op.land ?? false, activiteEtroitementAssocieeIn: op.closelyAssociatedActivity ?? false, usageAgricoleIn: op.agricultural ?? false })
        const o = OptL23127.option({ dateAppreciationIn: asOf, exonereeParLeParagrapheIn: r.exoneree })
        const possible = r.optionPossible && o.optionPossible
        return done(t.tag, [...cibs('L231-28', 'LEGIARTI000054524894'), ...(possible ? cibs('L231-27', 'LEGIARTI000054524896') : [])], exemptionOf(r.exoneree, 'article L. 231-28 du CIBS', possible, 'article L. 231-27 du CIBS'))
      }
      const c = Ex261D.texteApplicable({ dateAppreciationIn: asOf }).texte
      if (c.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
      const shared = op.lessorContinuesBusinessOrSharesProfits ?? false
      const r = Ex261D.locationNue({ dateAppreciationIn: asOf, stationnementIn: op.parking ?? false, poursuiteDExploitationIn: shared, bailleurParticipeAuxResultatsIn: shared })
      // CGI art. 260, 2°: the option of the lessor of bare premises (« locaux nus »), not of land.
      const o = Opt260.locationDeLocauxNus({
        dateAppreciationIn: asOf,
        preneurAssujettiIn: op.tenantLiable ?? true,
        bailConcluDepuis1991In: op.leaseFrom1991 ?? true,
        bailMentionneLOptionIn: op.leaseMentionsOption ?? false,
        habitationOuUsageAgricoleIn: (op.housing ?? false) || (op.agricultural ?? false),
      })
      const possible = r.exoneree && !(op.land ?? false) && o.optionPossible
      return done(c.tag, [art('CGI, art. 261 D', c.tag === 'Cgi261d2023_12_31' ? 'LEGIARTI000048827285' : c.tag === 'Cgi261d2017_05_05' ? 'LEGIARTI000034596921' : 'LEGIARTI000021957393'), ...(possible ? [art('CGI, art. 260', 'LEGIARTI000025576729')] : [])], exemptionOf(r.exoneree, 'article 261 D, 2° du CGI', possible, 'article 260, 2° du CGI'))
    }
  }
}

const VAT_261_IDS: Record<Exclude<Ex261.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi261_2013_07_24: 'LEGIARTI000027748201',
  Cgi261_2015_01_01: 'LEGIARTI000030021707',
  Cgi261_2015_06_06: 'LEGIARTI000030701250',
  Cgi261_2016_06_13: 'LEGIARTI000032701514',
  Cgi261_2017_01_29: 'LEGIARTI000033971428',
  Cgi261_2017_05_05: 'LEGIARTI000034596929',
  Cgi261_2018_01_01: 'LEGIARTI000036426360',
  Cgi261_2018_04_15: 'LEGIARTI000036802210',
  Cgi261_2018_06_23: 'LEGIARTI000037100354',
  Cgi261_2018_12_31: 'LEGIARTI000037988914',
  Cgi261_2019_06_08: 'LEGIARTI000038686963',
  Cgi261_2020_01_01: 'LEGIARTI000041467500',
  Cgi261_2020_12_31: 'LEGIARTI000042909959',
  Cgi261_2021_06_12: 'LEGIARTI000043662408',
  Cgi261_2022_05_07: 'LEGIARTI000045765308',
  Cgi261_2023_01_01: 'LEGIARTI000046869059',
  Cgi261_2023_06_03: 'LEGIARTI000047622773',
  Cgi261_2023_12_20: 'LEGIARTI000048590042',
  Cgi261_2024_06_02: 'LEGIARTI000049641494',
  Cgi261_2025_02_16: 'LEGIARTI000051203168',
  Cgi261_2025_06_19: 'LEGIARTI000051764761',
  Cgi261_2026_07_01: 'LEGIARTI000054374042',
}

// Where French VAT applies (CGI art. 294, 1 until 2026; CIBS art. L211-7 with L112-4 and L112-4-2 from 2027)

/** Where the operation takes place. The postal code mapping is the caller's (971 Guadeloupe, 972 Martinique, 973 Guyane, 974 La Réunion, 975 Saint-Pierre-et-Miquelon, 976 Mayotte, 977 Saint-Barthélemy, 978 Saint-Martin, 980 Monaco, 986-988 other overseas collectivities, 20 Corsica). */
export type VatPlace =
  | 'metropole' | 'corsica' | 'monaco' | 'guadeloupe' | 'martinique' | 'reunion' | 'guyane' | 'mayotte'
  | 'saint_barthelemy' | 'saint_martin' | 'saint_pierre_et_miquelon' | 'other_overseas_collectivity'

const PLACE_CTOR = {
  metropole: 'Metropole', corsica: 'Corse', monaco: 'Monaco', guadeloupe: 'Guadeloupe', martinique: 'Martinique', reunion: 'LaReunion', guyane: 'Guyane', mayotte: 'Mayotte',
  saint_barthelemy: 'SaintBarthelemy', saint_martin: 'SaintMartin', saint_pierre_et_miquelon: 'SaintPierreEtMiquelon', other_overseas_collectivity: 'AutreCollectiviteDOutreMer',
} as const

export interface VatTerritoryOfPlace {
  /** French VAT applies where the operation takes place. */
  vatApplies: boolean
  /** From 2027, the taxation territory (CIBS L211-7): 'metropolitan' (Corsica and Monaco included), 'guadeloupe_martinique', 'reunion'; null before 2027 or outside. */
  taxationTerritory: 'metropolitan' | 'guadeloupe_martinique' | 'reunion' | null
}

/**
 * Whether French VAT applies where an operation takes place. Until 2026 CGI
 * art. 294, 1 (not in Guyane nor Mayotte; Saint-Barthélemy, Saint-Martin,
 * Saint-Pierre-et-Miquelon and the other overseas collectivities are outside
 * French VAT, Monaco inside: readings written in the module); from 2027 CIBS
 * art. L211-7 (three taxation territories of L112-4, 1°, 2° and 4°; Monaco
 * by L112-4-2).
 */
export function vatTerritory(input: { asOf: string; place: VatPlace }): Dated<VatTerritoryOfPlace> {
  const asOf = day(input.asOf)
  const ctor = PLACE_CTOR[input.place]
  const cibs = TerrL2117.territoireDeTaxation({ dateAppreciationIn: asOf, collectiviteIn: TerrL2117.Collectivite[ctor](null) })
  if (cibs.applicable) {
    const t = cibs.territoire.tag
    return {
      applicable: true, asOf: input.asOf, version: 'Cibsl2117_2027_01_01',
      sources: [art('CIBS, art. L211-7', 'LEGIARTI000054526924'), art('CIBS, art. L112-4-2', 'LEGIARTI000054562052')],
      vatApplies: cibs.taxeApplicable,
      taxationTerritory: t === 'TerritoireMetropolitain' ? 'metropolitan' : t === 'GuadeloupeEtMartinique' ? 'guadeloupe_martinique' : t === 'TerritoireDeLaReunion' ? 'reunion' : null,
    }
  }
  const cgi = Terr294.applicabilite({ dateAppreciationIn: asOf, collectiviteIn: Terr294.Collectivite[ctor](null) })
  if (!cgi.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Cgi294_2014_01_01', sources: [art('CGI, art. 294', 'LEGIARTI000027978194')], vatApplies: cgi.taxeApplicable, taxationTerritory: null }
}

// Rate of catering: sales to consume on the premises, prepared food to take away (CGI art. 279, m and n; CIBS L213-262 from 2027)

const CGI_279_IDS: Record<Exclude<Rate279.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi279_2014_01_01: 'LEGIARTI000028416998',
  Cgi279_2014_12_30: 'LEGIARTI000030061519',
  Cgi279_2017_12_30: 'LEGIARTI000036365705',
  Cgi279_2018_01_01: 'LEGIARTI000036444245',
  Cgi279_2018_03_01: 'LEGIARTI000036426346',
  Cgi279_2019_12_30: 'LEGIARTI000041496726',
  Cgi279_2021_01_01: 'LEGIARTI000041467650',
  Cgi279_2023_07_12: 'LEGIARTI000047810848',
  Cgi279_2023_12_31: 'LEGIARTI000048827223',
  Cgi279_2026_02_21: 'LEGIARTI000053574745',
  Cgi279_2026_03_01: 'LEGIARTI000053562872',
}

/**
 * The VAT rate of a catering sale in mainland France: a sale to consume on
 * the premises (CGI art. 279, m; from 2027 the service de restauration,
 * CIBS L213-262, 1°) or prepared food sold to take away or delivered for
 * immediate consumption (279, n; L213-262, 2°): the intermediate rate
 * (10 %), or the normal rate for alcoholic drinks (279, m and n; L213-262,
 * last paragraph, and the line of the table of L213-259). Whether the sale
 * is of that kind and the drink alcoholic is the caller's input; the rates
 * of Corsica and the overseas départements are not given here. Not
 * applicable before 2014-01-01.
 */
export function cateringVatRate(input: { asOf: string; sale: 'on_premises' | 'take_away'; alcoholicDrink: boolean }): Dated<{ normalRate: boolean; rateBp: number }> {
  const asOf = day(input.asOf)
  const cibs = Catering2027.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const O = Catering2027.Operation
    const r = Catering2027.tauxDeRestauration({ dateAppreciationIn: asOf, operationIn: (input.sale === 'on_premises' ? O.ServiceDeRestauration : O.ProduitAlimentairePrepare)(null), boissonAlcooliqueIn: input.alcoholicDrink })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L213-262', 'LEGIARTI000054525669'), art('CIBS, art. L213-259', 'LEGIARTI000054525676'), art('CIBS, art. L213-151', 'LEGIARTI000054526012')], normalRate: r.tauxNormal, rateBp: bp(r.taux) }
  }
  const t = Rate279.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const V = Rate279.VenteDeRestauration
  const r = Rate279.tauxDesVentesDeRestauration({ dateAppreciationIn: asOf, venteIn: (input.sale === 'on_premises' ? V.AConsommerSurPlace : V.AEmporterOuALivrer)(null), boissonAlcooliqueIn: input.alcoholicDrink })
  const sources = [art(`CGI, art. 279, ${input.sale === 'on_premises' ? 'm' : 'n'}`, CGI_279_IDS[t.tag])]
  if (r.tauxNormal) sources.push(art('CGI, art. 278', 'LEGIARTI000026950057'))
  return { applicable: true, asOf: input.asOf, version: t.tag, sources, normalRate: r.tauxNormal, rateBp: bp(r.taux) }
}
