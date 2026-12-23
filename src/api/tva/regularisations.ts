/**
 * VAT: adjustments of deducted VAT on fixed assets, the press rate, and the
 * figures of exemptions.
 *
 * - regularisationPeriod, annualVatRegularisation, globalVatRegularisation,
 *   vatRepaymentDeadline: CGI ann. II art. 207 (fifths and twentieths, global
 *   regularisation on a sale or a change of use);
 * - vatRegularisationNonFixedAssets: goods other than fixed assets and
 *   services that disappear, serve an untaxed operation, come to serve a
 *   taxed one or remain on cessation (CGI ann. II art. 207, IV, 2 and VI;
 *   CIBS art. L221-17, L224-8 and L211-45 from 2027);
 * - investmentGoodYearlyDeduction: the regime of the CIBS from 2027-01-01
 *   (art. L223-24 to L223-26 and L231-31); the residual tax of a change of
 *   use or a reallocation is in biens-investissement.ts;
 * - fixedAssetBookValue, sectorMemberSales: CGI ann. II art. 209;
 * - lowValueGift: CGI ann. IV art. 28-00 A (65, 69 then 73 euros);
 * - pressVatRate: CGI art. 298 septies, CIBS art. L213-212 from 2027;
 * - nonprofitFranchise, nonprofitFranchiseEnd, nonprofitMemberSales,
 *   paidDirectorsAllowed: CGI art. 261, 7, 1°;
 * - furnishedRentalVat: CGI art. 261 D, 4°; accommodationService: CIBS art.
 *   L231-22 and L231-23 from 2027.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Reg from '../../generated/Cgian2_207.js'
import * as Sectors from '../../generated/Cgian2_209.js'
import * as Gift from '../../generated/Cgian4_28_00_a.js'
import * as PressCgi from '../../generated/Cgi_298_septies.js'
import * as PressCibs from '../../generated/Cibs_l213_212.js'
import * as Exempt from '../../generated/Cgi_261.js'
import * as Rental from '../../generated/Cgi_261_d.js'
import * as Period from '../../generated/Cibs_l223_24.js'
import * as Yearly from '../../generated/Cibs_l223_25.js'
import * as Tolerance from '../../generated/Cibs_l223_26.js'
import * as Building from '../../generated/Cibs_l231_31.js'
import * as Lodging from '../../generated/Cibs_l231_22.js'
import * as Tourist from '../../generated/Cibs_l231_23.js'
import * as Vanish from '../../generated/Cibs_l221_17.js'
import * as Adjust from '../../generated/Cibs_l224_8.js'
import * as FinalUse from '../../generated/Cibs_l211_45.js'
import { ca12RegularisationLine, ca3RegularisationLine, type VatRegularisation } from '../formulaires/tva-is.js'

type Tag<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

const percentIn = (x: number, name: string): R.Decimal => {
  if (!Number.isInteger(x) || x < 0 || x > 100) throw new RangeError(`${name} must be a whole percent between 0 and 100, got ${x}`)
  return new R.Decimal(BigInt(x), 100n)
}
const percentOut = (d: R.Decimal): number => Number((d.num * 100n) / d.den)
const basisPoints = (d: R.Decimal): number => Number((d.num * 10_000n) / d.den)
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// Regularisations of deducted VAT on fixed assets (CGI ann. II art. 207)

/** A fixed asset: a movable good (five years), a building (twenty years), or a building under a crédit-bail with the years left until the end of the lease, rounded up. */
export type RegularisedAsset = 'movable' | 'immovable' | { leaseYears: number }

/** Coefficients of a good, in whole percents (each already rounded up, CGI ann. II art. 206, V, 2). */
export interface Coefficients {
  liabilityPercent: number
  taxationPercent: number
  admissionPercent: number
}

const REGULARISATION_IDS: Record<Tag<Reg.Texte>, string> = {
  Cgian2207_2010_09_13: 'LEGIARTI000022816560',
  Cgian2207_2015_08_06: 'LEGIARTI000030974903',
  Cgian2207_2016_01_01: 'LEGIARTI000031699880',
  Cgian2207_2023_01_01: 'LEGIARTI000046086720',
}

const nature = (asset: RegularisedAsset): Reg.NatureBien =>
  asset === 'movable' ? Reg.NatureBien.BienMeuble(null) : asset === 'immovable' ? Reg.NatureBien.Immeuble(null) : Reg.NatureBien.ImmeubleCreditBail(whole(asset.leaseYears, 'leaseYears'))

function regularisationText(asOf: string, part: string): { version: Tag<Reg.Texte>; sources: LawSource[] } | null {
  const { texte } = Reg.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [art(`CGI, ann. II, art. 207, ${part}`, REGULARISATION_IDS[texte.tag])] }
}

/** Years of the regularisation period of a fixed asset: 5, 20 for a building, the lease years (20 at most) under a crédit-bail (CGI ann. II art. 207, II, 1 and 3). */
export function regularisationPeriod(input: { asOf: string; asset: RegularisedAsset }): Dated<{ years: number }> {
  const text = regularisationText(input.asOf, 'II, 1 et 3')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Reg.periodeRegularisation({ dateAppreciationIn: day(input.asOf), natureIn: nature(input.asset) })
  return { applicable: true, asOf: input.asOf, ...text, years: Number(r.duree) }
}

export interface AnnualRegularisationInput {
  /** Last day of the year regularised. */
  asOf: string
  asset: RegularisedAsset
  /** VAT borne on the asset. */
  initialVatCents: number
  /** Coefficients of the year. */
  year: Coefficients
  /** Reference coefficients (those of the initial deduction, unless changed by art. 207, V, 2). */
  reference: Coefficients
  /** Member of an assujetti unique with the option of art. 206, V, 1, 2° (deadline of 24 May, from 2023). */
  singleTaxablePersonOption?: boolean
}

export interface AnnualRegularisation {
  /** False when the gap is a tenth or less, or the reference liability coefficient is nil. */
  due: boolean
  /** Positive: more VAT to deduct; negative: VAT to pay back. */
  regularisationCents: number
  yearDeductionPercent: number
  referenceDeductionPercent: number
  /** Last day to make it. */
  deadline: string
}

/** Yearly regularisation of the VAT deducted on a fixed asset: a fifth (a twentieth for a building) of the VAT times the gap between the deduction coefficient of the year and the reference one, when the gap of liability x taxation exceeds a tenth (CGI ann. II art. 207, II). */
export function annualVatRegularisation(input: AnnualRegularisationInput): Dated<AnnualRegularisation> {
  const text = regularisationText(input.asOf, 'II')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Reg.regularisationAnnuelle({
    dateAppreciationIn: day(input.asOf),
    natureIn: nature(input.asset),
    taxeInitialeIn: money(input.initialVatCents, 'initialVatCents'),
    assujettissementAnneeIn: percentIn(input.year.liabilityPercent, 'year.liabilityPercent'),
    taxationAnneeIn: percentIn(input.year.taxationPercent, 'year.taxationPercent'),
    admissionAnneeIn: percentIn(input.year.admissionPercent, 'year.admissionPercent'),
    assujettissementReferenceIn: percentIn(input.reference.liabilityPercent, 'reference.liabilityPercent'),
    taxationReferenceIn: percentIn(input.reference.taxationPercent, 'reference.taxationPercent'),
    admissionReferenceIn: percentIn(input.reference.admissionPercent, 'reference.admissionPercent'),
    membreAssujettiUniqueAvecOptionIn: input.singleTaxablePersonOption ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    ...text,
    due: r.regularisationDue,
    regularisationCents: cents(r.regularisation),
    yearDeductionPercent: percentOut(r.coefficientAnnee),
    referenceDeductionPercent: percentOut(r.coefficientReference),
    deadline: iso(r.dateLimite),
  }
}

/** The event of CGI ann. II art. 207, III, 1 that triggers a global regularisation. */
export type RegularisationEvent =
  /** 1°: sale or contribution not subject to VAT on the whole price, or transfer between sectors. */
  | { kind: 'sale_without_vat' }
  /** 2°: sale or contribution subject to VAT on the whole price. */
  | { kind: 'sale_with_vat' }
  /** 3°: the rules change the admission coefficient. */
  | { kind: 'admission_change'; newPercent: number }
  /** 4°: the asset starts or stops being used for operations with a right to deduct. */
  | { kind: 'taxation_change'; newPercent: number }
  /** 5°: the asset stops being used for taxable operations. */
  | { kind: 'no_longer_taxable' }

export interface GlobalRegularisationInput {
  /** Day of the event. */
  asOf: string
  asset: RegularisedAsset
  initialVatCents: number
  /** First year of the regularisation period (acquisition, completion or first use). */
  firstYear: number
  event: RegularisationEvent
  reference: Coefficients
  /** Art. 207, III, 4: transfer under CGI art. 257 bis, or asset stolen or destroyed with proof. */
  exempted?: boolean
}

export interface GlobalRegularisation {
  /** Years after the year of the event until the end of the period. */
  remainingYears: number
  /** Positive: more VAT to deduct; negative: VAT to pay back. */
  regularisationCents: number
  /** VAT the seller may state on the attestation given to the buyer (III, 3); 0 outside a sale without VAT. */
  certificateVatCents: number
}

/** Global regularisation of the VAT deducted on a fixed asset on a sale, a transfer or a change of use: the sum of the yearly regularisations of the years left (CGI ann. II art. 207, III). */
export function globalVatRegularisation(input: GlobalRegularisationInput): Dated<GlobalRegularisation> {
  const text = regularisationText(input.asOf, 'III')
  if (!text) return { applicable: false, asOf: input.asOf }
  const e = input.event
  const event =
    e.kind === 'sale_without_vat'
      ? Reg.Evenement.CessionNonSoumise(null)
      : e.kind === 'sale_with_vat'
        ? Reg.Evenement.CessionSoumise(null)
        : e.kind === 'admission_change'
          ? Reg.Evenement.ModificationAdmission(percentIn(e.newPercent, 'event.newPercent'))
          : e.kind === 'taxation_change'
            ? Reg.Evenement.ModificationTaxation(percentIn(e.newPercent, 'event.newPercent'))
            : Reg.Evenement.CessationOperationsImposables(null)
  const r = Reg.regularisationGlobale({
    dateAppreciationIn: day(input.asOf),
    natureIn: nature(input.asset),
    taxeInitialeIn: money(input.initialVatCents, 'initialVatCents'),
    anneeDebutIn: whole(input.firstYear, 'firstYear'),
    evenementIn: event,
    assujettissementReferenceIn: percentIn(input.reference.liabilityPercent, 'reference.liabilityPercent'),
    taxationReferenceIn: percentIn(input.reference.taxationPercent, 'reference.taxationPercent'),
    admissionReferenceIn: percentIn(input.reference.admissionPercent, 'reference.admissionPercent'),
    dispenseIn: input.exempted ?? false,
  })
  return { applicable: true, asOf: input.asOf, ...text, remainingYears: Number(r.anneesRestantes), regularisationCents: cents(r.regularisation), certificateVatCents: cents(r.taxeAttestation) }
}

/** Last day to pay back deducted VAT after goods disappeared or were used for an operation not taxed: the 24th of the month after the event (CGI ann. II art. 207, VI). */
export function vatRepaymentDeadline(input: { asOf: string }): Dated<{ deadline: string }> {
  const text = regularisationText(input.asOf, 'VI')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Reg.dateLimiteReversement({ dateAppreciationIn: day(input.asOf) })
  return { applicable: true, asOf: input.asOf, ...text, deadline: iso(r.dateLimite) }
}

// Goods other than fixed assets, and services (CGI ann. II art. 207, IV, 2 and VI; CIBS from 2027)

/**
 * What happens to goods other than fixed assets (stock, overheads) or to
 * services whose VAT was deducted:
 * - `disappearance`: the goods disappeared (207, VI, 1°; CIBS L221-17);
 * - `untaxedUse`: they serve an operation not effectively taxed or without a
 *   right to deduct (207, VI, 2°; CIBS L224-8, 2°, b);
 * - `taxableUse`: goods in stock, not deducted, come to serve operations with
 *   a right to deduct (207, IV, 2; CIBS L224-8, 1° and 2°, a);
 * - `cessation`: goods held when the economic activities stop (CIBS
 *   L211-45, 2°, from 2027).
 */
export type NonFixedAssetEvent = 'disappearance' | 'untaxedUse' | 'taxableUse' | 'cessation'

/** Why goods disappeared; `breakage` is a destruction. */
export type DisappearanceCause = 'destruction' | 'breakage' | 'theft' | 'loss' | 'unknown'

export interface NonFixedAssetRegularisationInput {
  /** Day of the event. */
  asOf: string
  kind: NonFixedAssetEvent
  /** VAT already deducted on the goods or services (all kinds but `taxableUse`, where it is the VAT borne and not deducted). */
  deductedVatCents: number
  /** `disappearance`: its cause. Default 'unknown'. */
  cause?: DisappearanceCause
  /** The destruction or theft is proven (207, VI: « il est justifié »; L221-17: « il est établi »). Default false. */
  proven?: boolean
  /** Until 2026: the goods were used or sold before their destruction (no dispensation then). Default false. */
  usedOrSoldBefore?: boolean
  /** From 2027: the destruction or loss is not foreign to the economic activities (L221-17). Default true. */
  lossInTheBusiness?: boolean
  /**
   * `taxableUse`: the deduction coefficient resulting from the change, whole
   * percent (default 100); `untaxedUse` from 2027: the share still
   * deductible after the change (default 0).
   */
  deductiblePercent?: number
}

export interface NonFixedAssetRegularisation {
  /** 'cgi' until 2026 (ann. II art. 207), 'cibs' from 2027. */
  regime: 'cgi' | 'cibs'
  /** Something to declare: a repayment or a deduction. */
  due: boolean
  /** A proven destruction or theft sets the repayment aside. */
  exempt: boolean
  /** VAT to pay back, zero or more. */
  repaymentCents: number
  /** VAT to deduct (207, IV, 2; L224-8), zero or more. */
  additionalDeductionCents: number
  /** `cessation` from 2027: a final consumption, a deemed supply taxed as such (L211-42, 2°); its tax is not computed here. */
  deemedSupply: boolean
  /** Until 2026, a repayment: the day before the 25th of the next month (207, VI), as vatRepaymentDeadline. */
  deadline: string | null
  /** From 2027: the day the complement or the reduction becomes chargeable (L224-8), the day of the event. */
  chargeableOn: string | null
  /** How the returns sort it (ca3RegularisationLine, ca12RegularisationLine). */
  regularisation: VatRegularisation | null
  /** CA3 line (15 or 21) and CA12 line (18 or 25), on the latest millésime held up to the year of the event; null when nothing is due. */
  ca3Line: string | null
  ca12Line: string | null
}

const VANISH_ID = 'LEGIARTI000054525250'
const ADJUST_ID = 'LEGIARTI000054525045'
const FINAL_USE_ID = 'LEGIARTI000054526824'

function returnLines(asOf: string, regularisation: VatRegularisation | null): { ca3Line: string | null; ca12Line: string | null } {
  if (!regularisation) return { ca3Line: null, ca12Line: null }
  const millesime = Math.min(2026, Math.max(2025, Number(asOf.slice(0, 4))))
  const ca3 = ca3RegularisationLine({ millesime, regularisation })
  const ca12 = ca12RegularisationLine({ millesime, regularisation })
  return { ca3Line: ca3.available ? ca3.line : null, ca12Line: ca12.available ? ca12.line : null }
}

/**
 * The VAT to pay back, or to deduct, on goods other than fixed assets and on
 * services. Until 2026 (CGI ann. II art. 207): the whole VAT deducted is paid
 * back when the goods disappear or serve an operation not effectively taxed,
 * unless they were destroyed before any use or sale, or stolen, with proof
 * (VI), before the 25th of the next month; goods in stock that come to serve
 * taxed operations give a deduction at the coefficient of the change (IV,
 * 2). From 2027 (CIBS): a disappearance breaks the direct link unless a
 * destruction or a loss tied to the business, or a theft, is established
 * (L221-17), and the reduction is the whole VAT deducted; a change of use
 * makes the complement or the reduction chargeable (L224-8); goods held on
 * cessation are a final consumption (L211-45, 2°), a deemed supply. Before
 * 2027 the CGI writes no rule for goods left on cessation: `cessation` is
 * not applicable then (a removal for private ends or an untaxed use is
 * `untaxedUse`).
 */
export function vatRegularisationNonFixedAssets(input: NonFixedAssetRegularisationInput): Dated<NonFixedAssetRegularisation> {
  const asOf = day(input.asOf)
  const vat = money(input.deductedVatCents, 'deductedVatCents')
  const cause = input.cause ?? 'unknown'
  if (input.asOf >= '2027-01-01') {
    const empty = { regime: 'cibs' as const, exempt: false, repaymentCents: 0, additionalDeductionCents: 0, deemedSupply: false, deadline: null }
    if (input.kind === 'cessation') {
      const r = FinalUse.consommationFinale({ dateAppreciationIn: asOf, evenementIn: FinalUse.Evenement.CessationDesActivites(null), ouvertDroitADeductionIn: true })
      if (!r.applicable) return { applicable: false, asOf: input.asOf }
      const { texte } = FinalUse.texteApplicable({ dateAppreciationIn: asOf })
      return {
        applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L211-45, 2°', FINAL_USE_ID)],
        ...empty, due: false, deemedSupply: r.consommationFinale, chargeableOn: null, regularisation: null, ca3Line: null, ca12Line: null,
      }
    }
    const sources: LawSource[] = [art('CIBS, art. L224-8', ADJUST_ID)]
    let event: Adjust.Evenement
    let exempt = false
    if (input.kind === 'disappearance') {
      const causes: Record<DisappearanceCause, Vanish.CauseDeLaDisparition> = {
        destruction: Vanish.CauseDeLaDisparition.Destruction(null),
        breakage: Vanish.CauseDeLaDisparition.Destruction(null),
        theft: Vanish.CauseDeLaDisparition.Vol(null),
        loss: Vanish.CauseDeLaDisparition.Perte(null),
        unknown: Vanish.CauseDeLaDisparition.AutreCause(null),
      }
      const v = Vanish.disparition({ dateAppreciationIn: asOf, causeIn: causes[cause], causeEtablieIn: input.proven ?? false, lieeAuxActivitesEconomiquesIn: input.lossInTheBusiness ?? true })
      sources.unshift(art('CIBS, art. L221-17', VANISH_ID))
      exempt = !v.lienRompu
      event = v.lienRompu ? Adjust.Evenement.RuptureDuLien(null) : Adjust.Evenement.AutreEvenement(null)
    } else {
      event = input.kind === 'untaxedUse' ? Adjust.Evenement.UtilisationNOuvrantPasDroit(null) : Adjust.Evenement.UtilisationOuvrantDroit(null)
    }
    const share = percentIn(input.deductiblePercent ?? (input.kind === 'taxableUse' ? 100 : 0), 'deductiblePercent')
    const r = Adjust.complementOuMinoration({
      dateAppreciationIn: asOf,
      evenementIn: event,
      taxeIn: vat,
      taxeDeduiteIn: input.kind === 'taxableUse' ? money(0, 'deductedVatCents') : vat,
      partDeductibleIn: share,
    })
    if (!r.applicable) return { applicable: false, asOf: input.asOf }
    const { texte } = Adjust.texteApplicable({ dateAppreciationIn: asOf })
    const amount = cents(r.montant)
    const regularisation: VatRegularisation | null = amount < 0 ? 'deductedVatToRepay' : amount > 0 ? 'additionalDeduction' : null
    return {
      applicable: true, asOf: input.asOf, version: texte.tag, sources,
      ...empty, exempt, due: amount !== 0,
      repaymentCents: amount < 0 ? -amount : 0,
      additionalDeductionCents: amount > 0 ? amount : 0,
      chargeableOn: r.exigible ? input.asOf : null,
      regularisation,
      ...returnLines(input.asOf, regularisation),
    }
  }
  if (input.kind === 'cessation') return { applicable: false, asOf: input.asOf }
  const text = regularisationText(input.asOf, input.kind === 'taxableUse' ? 'IV, 2' : 'VI')
  if (!text) return { applicable: false, asOf: input.asOf }
  const causes: Record<DisappearanceCause, Reg.CauseDeLaDisparition> = {
    destruction: Reg.CauseDeLaDisparition.Destruction(null),
    breakage: Reg.CauseDeLaDisparition.Destruction(null),
    theft: Reg.CauseDeLaDisparition.Vol(null),
    loss: Reg.CauseDeLaDisparition.AutreCause(null),
    unknown: Reg.CauseDeLaDisparition.AutreCause(null),
  }
  const event =
    input.kind === 'disappearance'
      ? Reg.EvenementAutresBiens.Disparition(null)
      : input.kind === 'untaxedUse'
        ? Reg.EvenementAutresBiens.OperationNonSoumise(null)
        : Reg.EvenementAutresBiens.UtilisationOuvrantDroit(percentIn(input.deductiblePercent ?? 100, 'deductiblePercent'))
  const r = Reg.regularisationAutresBiens({
    dateAppreciationIn: asOf,
    evenementIn: event,
    taxeIn: vat,
    causeIn: input.kind === 'disappearance' ? causes[cause] : Reg.CauseDeLaDisparition.AutreCause(null),
    justifieeIn: input.proven ?? false,
    utiliseOuCedeAvantIn: input.usedOrSoldBefore ?? false,
  })
  const repaymentCents = cents(r.reversement)
  const additionalDeductionCents = cents(r.deduction)
  const regularisation: VatRegularisation | null = repaymentCents > 0 ? 'deductedVatToRepay' : additionalDeductionCents > 0 ? 'additionalDeduction' : null
  return {
    applicable: true,
    asOf: input.asOf,
    ...text,
    regime: 'cgi',
    due: regularisation !== null,
    exempt: r.dispense,
    repaymentCents,
    additionalDeductionCents,
    deemedSupply: false,
    deadline: r.dateLimite.tag === 'Present' ? iso(r.dateLimite.value) : null,
    chargeableOn: null,
    regularisation,
    ...returnLines(input.asOf, regularisation),
  }
}

// Investment goods from 2027 (CIBS art. L223-24 to L223-26, L231-31)

export interface InvestmentGoodYearInput {
  /** A day of the year computed. */
  asOf: string
  /** VAT borne on the good. */
  vatCents: number
  immovable: boolean
  /** Calendar year the good starts being used. */
  firstYear: number
  /** Share of deductible VAT of the year, whole percent. */
  deductiblePercent: number
  /** Share of deductible VAT of the first year of the period; omit for the first year itself. */
  firstYearDeductiblePercent?: number
  /** The year takes a change of use or a reallocation into account (CIBS art. L223-31): the 10 % rule does not apply. */
  changeTakenIntoAccount?: boolean
}

export interface InvestmentGoodYear {
  /** The year of `asOf` is within the deduction period (5 calendar years, 20 for a building). */
  inPeriod: boolean
  lastYear: number
  /** 20 % of the VAT, 5 % for a building. */
  allocatedCents: number
  /** The share of the first year is kept: the gap does not exceed 10 points. */
  deemedIdentical: boolean
  appliedPercent: number
  /** VAT deductible for the year; 0 outside the period. */
  deductibleCents: number
}

/** VAT deductible on an investment good for one year of its deduction period, from 2027: 20 % of the VAT (5 % for a building) times the deductible share of the year, the share of the first year being kept when the gap is 10 points or less (CIBS art. L223-24, L223-25, L223-26, L231-31). */
export function investmentGoodYearlyDeduction(input: InvestmentGoodYearInput): Dated<InvestmentGoodYear> {
  const asOf = day(input.asOf)
  const { texte } = Yearly.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const period = Period.periodeDeduction({ dateAppreciationIn: asOf, anneeDebutIn: whole(input.firstYear, 'firstYear'), immeubleIn: input.immovable, anneeIn: BigInt(asOf.year) })
  const first = input.firstYearDeductiblePercent
  const kept = Tolerance.proportionRetenue({
    dateAppreciationIn: asOf,
    proportionPremiereAnneeIn: percentIn(first ?? input.deductiblePercent, 'firstYearDeductiblePercent'),
    proportionAnneeIn: percentIn(input.deductiblePercent, 'deductiblePercent'),
    anneeDePriseEnCompteIn: input.changeTakenIntoAccount ?? false,
  })
  const r = Yearly.taxeDeductibleAnnee({ dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents'), immeubleIn: input.immovable, proportionDeductibleIn: kept.proportionRetenue })
  const sources = [
    art('CIBS, art. L223-24', 'LEGIARTI000054525111'),
    art('CIBS, art. L223-25', 'LEGIARTI000054525109'),
    art('CIBS, art. L223-26', 'LEGIARTI000054525107'),
    ...(input.immovable && Building.texteApplicable({ dateAppreciationIn: asOf }).texte.tag !== 'AucunTexte' ? [art('CIBS, art. L231-31', 'LEGIARTI000054524886')] : []),
  ]
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    inPeriod: period.dansLaPeriode,
    lastYear: Number(period.derniereAnnee),
    allocatedCents: cents(r.montantImpute),
    deemedIdentical: first !== undefined && kept.reputeeIdentique,
    appliedPercent: percentOut(kept.proportionRetenue),
    deductibleCents: period.dansLaPeriode ? cents(r.taxeDeductible) : 0,
  }
}

// Distinct sectors and the book value of fixed assets (CGI ann. II art. 209)

const SECTOR_IDS: Record<Tag<Sectors.Texte>, string> = {
  Cgian2209_2011_06_12: 'LEGIARTI000024182263',
  Cgian2209_2015_08_06: 'LEGIARTI000030974888',
  Cgian2209_2023_01_01: 'LEGIARTI000046086713',
}

/** Value at which a fixed asset with a right to deduct is recorded: its price including VAT less the deduction it gives right to, corrected by the regularisations of art. 207 (positive for more deduction, negative for VAT paid back) (CGI ann. II art. 209, II). */
export function fixedAssetBookValue(input: { asOf: string; priceInclVatCents: number; deductionCents: number; regularisationsCents?: number }): Dated<{ valueCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Sectors.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Sectors.inscriptionImmobilisation({
    dateAppreciationIn: asOf,
    prixTaxeCompriseIn: money(input.priceInclVatCents, 'priceInclVatCents'),
    deductionIn: money(input.deductionCents, 'deductionCents'),
    regularisationsIn: money(input.regularisationsCents ?? 0, 'regularisationsCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. II, art. 209, II', SECTOR_IDS[texte.tag])], valueCents: cents(r.valeurInscription) }
}

export interface MemberSales {
  /** 10 % of the total receipts. */
  limitCents: number
  withinLimitCents: number
  aboveLimitCents: number
}

/** Sales of a non-profit body to its members: the part above 10 % of its total receipts belongs to the sector of CGI ann. II art. 209, I, 4°, a. */
export function sectorMemberSales(input: { asOf: string; memberSalesCents: number; totalReceiptsCents: number }): Dated<MemberSales> {
  const asOf = day(input.asOf)
  const { texte } = Sectors.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Sectors.ventesAuxMembres({ dateAppreciationIn: asOf, ventesAuxMembresIn: money(input.memberSalesCents, 'memberSalesCents'), recettesTotalesIn: money(input.totalReceiptsCents, 'totalReceiptsCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, ann. II, art. 209, I, 4°, a', SECTOR_IDS[texte.tag])],
    limitCents: cents(r.limite),
    withinLimitCents: cents(r.ventesDansLaLimite),
    aboveLimitCents: cents(r.ventesAuDela),
  }
}

// Gifts of very low value (CGI ann. IV art. 28-00 A)

const GIFT_IDS: Record<Tag<Gift.Texte>, string> = {
  Cgian42800a2011_06_12: 'LEGIARTI000024181490',
  Cgian42800a2016_06_13: 'LEGIARTI000032694393',
  Cgian42800a2021_06_12: 'LEGIARTI000043644622',
}

/** Gift of very low value, whose VAT stays deductible: unit value including VAT, per object and per year for one beneficiary, up to 65 euros (2011), 69 (2016), 73 (2021) (CGI ann. IV art. 28-00 A). */
export function lowValueGift(input: { asOf: string; valueInclVatCents: number }): Dated<{ ceilingCents: number; lowValue: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Gift.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Gift.cadeauTresFaibleValeur({ dateAppreciationIn: asOf, valeurToutesTaxesComprisesIn: money(input.valueInclVatCents, 'valueInclVatCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. IV, art. 28-00 A', GIFT_IDS[texte.tag])], ceilingCents: cents(r.plafond), lowValue: r.tresFaibleValeur }
}

// Press (CGI art. 298 septies; CIBS art. L213-212 from 2027)

export type PressMedium = 'printed' | 'digitised' | 'online_service'
/** `overseas`: Guadeloupe, Martinique and La Réunion. */
export type PressTerritory = 'mainland' | 'overseas'
/** Lines of the table of CIBS art. L213-212 other than publications; they have no rule in CGI art. 298 septies. */
export type PressOperation = 'publication' | 'exchange_between_publishers' | 'press_agency' | 'typesetting_printing' | 'distribution_by_agent'

export interface PressVatInput {
  asOf: string
  /** Default: 'publication'. */
  operation?: PressOperation
  /** Default: 'printed'. Only read until 2026: from 2027 the three are publications of CIBS art. L213-213. */
  medium?: PressMedium
  territory: PressTerritory
  /** The conditions of the text are met (CGI ann. III art. 72 and 73, recognised online service; from 2027 the article of the line). */
  conditionsMet: boolean
}

const PRESS_IDS: Record<Tag<PressCgi.Texte>, string> = {
  Cgi298septies2010_01_01: 'LEGIARTI000021645256',
  Cgi298septies2014_02_01: 'LEGIARTI000028663966',
  Cgi298septies2018_03_01: 'LEGIARTI000036426342',
  Cgi298septies2020_12_31: 'LEGIARTI000042910152',
  Cgi298septies2022_01_01: 'LEGIARTI000044983740',
}

/** VAT rate of the press in basis points: 2,1 % (210), 1,05 % (105) in Guadeloupe, Martinique and La Réunion; `eligible: false` and a nil rate when the text does not cover the case. */
export function pressVatRate(input: PressVatInput): Dated<{ eligible: boolean; rateBasisPoints: number }> {
  const asOf = day(input.asOf)
  const operation = input.operation ?? 'publication'
  const cibs = PressCibs.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const O = PressCibs.Operation
    const op = { publication: O.PublicationDePresse, exchange_between_publishers: O.EchangeEntreEditeurs, press_agency: O.FournitureAgenceDePresse, typesetting_printing: O.CompositionImpression, distribution_by_agent: O.DistributionAgentDeLaVente }[operation]
    const r = PressCibs.tauxPresse({
      dateAppreciationIn: asOf,
      operationIn: op(null),
      territoireIn: input.territory === 'mainland' ? PressCibs.Territoire.Metropole(null) : PressCibs.Territoire.GuadeloupeMartiniqueReunion(null),
      conditionsRempliesIn: input.conditionsMet,
    })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L213-212', 'LEGIARTI000054525829')], eligible: r.eligible, rateBasisPoints: basisPoints(r.taux) }
  }
  const { texte } = PressCgi.texteApplicable({ dateAppreciationIn: asOf })
  // CGI art. 298 septies names publications only.
  if (texte.tag === 'AucunTexte' || operation !== 'publication') return { applicable: false, asOf: input.asOf }
  const S = PressCgi.Support
  const medium = { printed: S.PublicationImprimee, digitised: S.VersionNumerisee, online_service: S.ServiceDePresseEnLigne }[input.medium ?? 'printed']
  const r = PressCgi.tauxPresse({
    dateAppreciationIn: asOf,
    supportIn: medium(null),
    territoireIn: input.territory === 'mainland' ? PressCgi.Territoire.FranceMetropolitaine(null) : PressCgi.Territoire.GuadeloupeMartiniqueReunion(null),
    conditionsRempliesIn: input.conditionsMet,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 298 septies', PRESS_IDS[texte.tag])], eligible: r.eligible, rateBasisPoints: basisPoints(r.taux) }
}

// Non-profit bodies (CGI art. 261, 7, 1°)

const EXEMPT_IDS: Record<Tag<Exempt.Texte>, string> = {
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

function exemptText(asOf: string, part: string): { version: Tag<Exempt.Texte>; sources: LawSource[] } | null {
  const { texte } = Exempt.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [art(`CGI, art. 261, 7, 1°, ${part}`, EXEMPT_IDS[texte.tag])] }
}

/** Franchise of the accessory commercial operations of a non-profit body: exempt when the receipts of the previous calendar year did not exceed the limit, indexed each year (60 000 euros in 2013, 81 051 from 2026-07-01) (CGI art. 261, 7, 1°, b). */
export function nonprofitFranchise(input: { asOf: string; previousYearReceiptsCents: number }): Dated<{ limitCents: number; exempt: boolean }> {
  const text = exemptText(input.asOf, 'b')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Exempt.franchiseActivitesLucratives({ dateAppreciationIn: day(input.asOf), recettesAnneePrecedenteIn: money(input.previousYearReceiptsCents, 'previousYearReceiptsCents') })
  return { applicable: true, asOf: input.asOf, ...text, limitCents: cents(r.limite), exempt: r.exonere }
}

/** First day without the franchise when the limit is exceeded during the year on `asOf`: the first day of the following month (CGI art. 261, 7, 1°, b). */
export function nonprofitFranchiseEnd(input: { asOf: string }): Dated<{ firstTaxedDay: string }> {
  const text = exemptText(input.asOf, 'b')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Exempt.finFranchiseEnCoursDAnnee({ dateAppreciationIn: day(input.asOf) })
  return { applicable: true, asOf: input.asOf, ...text, firstTaxedDay: iso(r.premierJourSansExoneration) }
}

/** Sales of a non-profit body to its members: exempt within 10 % of its total receipts (CGI art. 261, 7, 1°, a). */
export function nonprofitMemberSales(input: { asOf: string; memberSalesCents: number; totalReceiptsCents: number }): Dated<MemberSales> {
  const text = exemptText(input.asOf, 'a')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Exempt.ventesAuxMembres({ dateAppreciationIn: day(input.asOf), ventesAuxMembresIn: money(input.memberSalesCents, 'memberSalesCents'), recettesTotalesIn: money(input.totalReceiptsCents, 'totalReceiptsCents') })
  return { applicable: true, asOf: input.asOf, ...text, limitCents: cents(r.limite), withinLimitCents: cents(r.ventesExonerees), aboveLimitCents: cents(r.ventesAuDela) }
}

/** Directors an association or a foundation may pay and keep a disinterested management: 1, 2 or 3 above 200 000, 500 000 and 1 000 000 euros of average yearly resources over the three closed years before (CGI art. 261, 7, 1°, d). */
export function paidDirectorsAllowed(input: { asOf: string; averageResourcesCents: number }): Dated<{ directors: number }> {
  const text = exemptText(input.asOf, 'd')
  if (!text) return { applicable: false, asOf: input.asOf }
  const r = Exempt.dirigeantsRemunerables({ dateAppreciationIn: day(input.asOf), ressourcesMoyennesIn: money(input.averageResourcesCents, 'averageResourcesCents') })
  return { applicable: true, asOf: input.asOf, ...text, directors: Number(r.nombreDirigeants) }
}

// Furnished lettings (CGI art. 261 D, 4°; CIBS art. L231-22 and L231-23 from 2027)

export interface LodgingServices {
  breakfast: boolean
  regularCleaning: boolean
  linen: boolean
  reception: boolean
}

export interface FurnishedRentalInput extends LodgingServices {
  asOf: string
  /** For consideration and habitual (the test until 2023-12-30). */
  habitual: boolean
  /** Hotel sector or a sector with a similar function (the test from 2023-12-31). */
  hotelSector: boolean
  /** Nights offered to the customer, renewals aside. */
  nightsOffered: number
}

const RENTAL_IDS: Record<Tag<Rental.Texte>, string> = {
  Cgi261d2010_03_11: 'LEGIARTI000021957393',
  Cgi261d2017_05_05: 'LEGIARTI000034596921',
  Cgi261d2023_12_31: 'LEGIARTI000048827285',
}

/** Letting of a furnished dwelling: exempt, unless it comes with at least three of the four hotel-like services (and, in the hotel sector from 2023-12-31, is offered for thirty nights at most) (CGI art. 261 D, 4°, b and b bis). */
export function furnishedRentalVat(input: FurnishedRentalInput): Dated<{ services: number; exempt: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Rental.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Rental.locationMeublee({
    dateAppreciationIn: asOf,
    petitDejeunerIn: input.breakfast,
    nettoyageRegulierIn: input.regularCleaning,
    lingeDeMaisonIn: input.linen,
    receptionIn: input.reception,
    habituelleIn: input.habitual,
    secteurHotelierIn: input.hotelSector,
    nuiteesOffertesIn: whole(input.nightsOffered, 'nightsOffered'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 261 D, 4°', RENTAL_IDS[texte.tag])], services: Number(r.nombrePrestations), exempt: r.exoneree }
}

export interface AccommodationInput extends LodgingServices {
  asOf: string
  /** The dwelling has the furniture needed to live in it. */
  furnished: boolean
  hotelSector: boolean
  /** Nights offered, renewals aside. */
  nightsOffered: number
}

/** From 2027: whether a letting is an accommodation service (furnished dwelling and at least three of the four services, CIBS art. L231-22) and one for tourist or business use (hotel sector, thirty nights at most, CIBS art. L231-23); such a service is not exempt as the letting of a dwelling (CIBS art. L231-21). */
export function accommodationService(input: AccommodationInput): Dated<{ services: number; accommodation: boolean; touristOrBusinessUse: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Lodging.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const a = Lodging.prestationHebergement({
    dateAppreciationIn: asOf,
    logementMeubleIn: input.furnished,
    petitDejeunerIn: input.breakfast,
    nettoyageRegulierIn: input.regularCleaning,
    lingeDeMaisonIn: input.linen,
    receptionIn: input.reception,
  })
  const t = Tourist.usageTouristiqueOuProfessionnel({ dateAppreciationIn: asOf, prestationHebergementIn: a.prestationHebergement, secteurHotelierIn: input.hotelSector, nuiteesProposeesIn: whole(input.nightsOffered, 'nightsOffered') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CIBS, art. L231-22', 'LEGIARTI000054524909'), art('CIBS, art. L231-23', 'LEGIARTI000054524907')],
    services: Number(a.nombreServices),
    accommodation: a.prestationHebergement,
    touristOrBusinessUse: t.usageTouristiqueOuProfessionnel,
  }
}
