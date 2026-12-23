/**
 * VAT on investment goods from 2027-01-01: the residual tax of a change of
 * use or a reallocation (CIBS art. L223-27 to L223-42), on top of the
 * yearly deduction of art. L223-24 to L223-26 (investmentGoodYearlyDeduction
 * in regularisations.ts).
 *
 * - residualTaxOnExit: a reallocation (sale, loss of the investment-good
 *   status, transfer between sectors, deemed supply, broken link with the
 *   taxed operations): the residual tax, what the seller deducts of it, the
 *   share passed to a buyer, the new deduction period;
 * - changeOfUseResidualTax: a change of use (art. L223-32 to L223-34): the
 *   residual tax deductible with the new use, at the day of the change;
 * - changeOfUseYearDeduction: the VAT deductible for one of the years left
 *   after a change of use, once the share of that year is known.
 *
 * The reading of what was deducted before (`previousDeductiblePercent`):
 * the regularisation is the amount found less the amounts found before for
 * the same years (art. L226-5); those amounts are computed here with the
 * rule of art. L223-25 at the share given.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import * as Yearly from '../../generated/Cibs_l223_25.js'
import * as Residual from '../../generated/Cibs_l223_29.js'
import * as Use from '../../generated/Cibs_l223_32.js'
import * as Deemed from '../../generated/Cibs_l223_33.js'
import * as Change from '../../generated/Cibs_l223_34.js'
import * as Reallocation from '../../generated/Cibs_l223_35.js'
import * as EarlyEnd from '../../generated/Cibs_l223_37.js'
import * as LostStatus from '../../generated/Cibs_l223_38.js'
import * as NewPeriod from '../../generated/Cibs_l223_39.js'
import * as Buyer from '../../generated/Cibs_l223_40.js'
import * as Deductible from '../../generated/Cibs_l223_41.js'
import * as NotDeductible from '../../generated/Cibs_l223_42.js'

const ID = {
  L223_24: 'LEGIARTI000054525111',
  L223_25: 'LEGIARTI000054525109',
  L223_26: 'LEGIARTI000054525107',
  L223_27: 'LEGIARTI000054525101',
  L223_28: 'LEGIARTI000054525099',
  L223_29: 'LEGIARTI000054525097',
  L223_30: 'LEGIARTI000054525095',
  L223_31: 'LEGIARTI000054525093',
  L223_32: 'LEGIARTI000054525089',
  L223_33: 'LEGIARTI000054525087',
  L223_34: 'LEGIARTI000054525085',
  L223_35: 'LEGIARTI000054525081',
  L223_36: 'LEGIARTI000054525079',
  L223_37: 'LEGIARTI000054525077',
  L223_38: 'LEGIARTI000054525075',
  L223_39: 'LEGIARTI000054525073',
  L223_40: 'LEGIARTI000054525071',
  L223_41: 'LEGIARTI000054525069',
  L223_42: 'LEGIARTI000054525067',
  L226_5: 'LEGIARTI000054525019',
} as const

const cibs = (n: keyof typeof ID): LawSource => art(`CIBS, art. ${n.replace('_', '-')}`, ID[n])

const share = (x: number, name: string): R.Decimal => {
  if (!Number.isInteger(x) || x < 0 || x > 100) throw new RangeError(`${name} must be a whole percent between 0 and 100, got ${x}`)
  return new R.Decimal(BigInt(x), 100n)
}
const percentOut = (d: R.Decimal): number => Number((d.num * 100n) / d.den)
const year = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a calendar year, got ${n}`)
  return BigInt(n)
}

/** The good whose VAT is followed: the VAT it bears, building or not, and the first calendar year of its deduction period. */
export interface InvestmentGood {
  /** VAT borne on the good. */
  vatCents: number
  /** A building: 5 % a year over 20 years (CIBS art. L231-31) instead of 20 % over 5. */
  immovable: boolean
  /** First calendar year of the deduction period: the year the good starts being used (art. L223-24), or that of a new period (art. L223-39). */
  firstYear: number
}

// Reallocations (art. L223-35 to L223-42)

/** The reallocation of CIBS art. L223-35. */
export type InvestmentGoodExit =
  /** 4°: a sale, or another supply for consideration that transfers the right to dispose of the good as owner. */
  | {
      kind: 'sale'
      /** The sale opens a right to deduct (subject to VAT, or exempt with a right to deduct: art. L223-41). */
      rightToDeduct: boolean
      /** The buyer is a taxable person for whom the good is an investment good (art. L223-39, 2°, b). */
      buyerHoldsAsInvestmentGood?: boolean
      /** Year the buyer starts using the good: the first year of the buyer's own period (art. L223-40). */
      buyerFirstUseYear?: number
      /** The good loses its investment-good status before the buyer uses it (art. L223-40, third paragraph). */
      buyerLosesStatusBeforeUse?: boolean
    }
  /** 1°: the good no longer qualifies as an investment good. */
  | { kind: 'no_longer_investment_good' }
  /** 2°: transfer between autonomous sectors (art. L223-36). */
  | { kind: 'sector_transfer'; newUseStart?: string }
  /** 3°: a deemed supply ("opération assimilée") that charges VAT on the good. */
  | { kind: 'deemed_supply'; newUseStart?: string }
  /** 5°: the direct and immediate link with the taxed operations of the economic activity is broken (scrapped, withdrawn from the activity). */
  | { kind: 'link_broken' }

/**
 * What becomes of the residual tax: fully deductible now (art. L223-41),
 * not deductible (art. L223-42), deductible within a new deduction period
 * (art. L223-39, 1°), passed to the buyer (art. L223-39, 2° and L223-40),
 * deductible under the rules of goods other than investment goods (art.
 * L223-38).
 */
export type ResidualTaxTreatment = 'fully_deductible' | 'not_deductible' | 'new_period' | 'transferred_to_buyer' | 'as_other_goods'

export interface ResidualTaxOnExitInput extends InvestmentGood {
  /** Day of the reallocation. */
  asOf: string
  exit: InvestmentGoodExit
  /** Share of deductible VAT at which the years left were deducted before, whole percent: gives the regularisation. */
  previousDeductiblePercent?: number
}

export interface ResidualTaxOnExit {
  /** The reallocation falls in the deduction period, before its last calendar year (art. L223-27); otherwise there is no residual tax. */
  inScope: boolean
  /** The deduction period ends at the end of the year of the reallocation (art. L223-37). */
  periodLastYear: number
  /** First calendar year after the reallocation (art. L223-28); 0 out of scope. */
  yearOfTakingIntoAccount: number
  /** Years of the period from the year of taking into account. */
  remainingYears: number
  /** Amount allocated to each year: 20 % of the VAT, 5 % for a building (art. L223-25). */
  allocatedCents: number
  /** Residual tax: the amounts allocated to the remaining years (art. L223-29). */
  residualCents: number
  treatment: ResidualTaxTreatment
  /** Residual tax the seller deducts now: all of it when fully deductible, 0 when not deductible or passed to the buyer; null when deducted over a new period or under the rules of other goods. */
  deductibleCents: number | null
  /** First year of the new deduction period (art. L223-39); null without one. */
  newPeriodFirstYear: number | null
  /** Residual tax deemed borne by the buyer (art. L223-40); 0 when nothing passes. */
  transferredCents: number
  /** The buyer's own deduction period, from `buyerFirstUseYear` (art. L223-40 and L223-24); null without a transfer, without that year, or when the good loses its status before the buyer uses it. */
  buyerPeriod: { firstYear: number; lastYear: number } | null
  /** What was deducted on the remaining years at `previousDeductiblePercent`; null without it. */
  previousDeductibleCents: number | null
  /** `deductibleCents` less `previousDeductibleCents`: positive for more VAT to deduct, negative for VAT to pay back; null when either is null. */
  regularisationCents: number | null
}

const reallocationEvent = (exit: InvestmentGoodExit): Reallocation.Evenement => {
  switch (exit.kind) {
    case 'sale':
      return Reallocation.Evenement.TransmissionOnereuse(null)
    case 'no_longer_investment_good':
      return Reallocation.Evenement.PerteQualification(null)
    case 'sector_transfer':
      return Reallocation.Evenement.TransfertEntreSecteurs(null)
    case 'deemed_supply':
      return Reallocation.Evenement.OperationAssimilee(null)
    case 'link_broken':
      return Reallocation.Evenement.RuptureDuLien(null)
  }
}

/** The residual tax a reallocation of an investment good leaves, from 2027: the amounts allocated to the calendar years after it, and whether the seller deducts it, loses it, deducts it over a new period, or passes it to the buyer (CIBS art. L223-27 to L223-29, L223-35, L223-37 to L223-42). */
export function residualTaxOnExit(input: ResidualTaxOnExitInput): Dated<ResidualTaxOnExit> {
  const asOf = day(input.asOf)
  const { texte } = Residual.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const exit = input.exit
  const sale = exit.kind === 'sale' ? exit : null
  const event = reallocationEvent(exit)
  const rightToDeduct = sale?.rightToDeduct ?? false
  const buyerHolds = sale?.buyerHoldsAsInvestmentGood ?? false
  const newUseStart = exit.kind === 'sector_transfer' || exit.kind === 'deemed_supply' ? (exit.newUseStart ? day(exit.newUseStart) : asOf) : asOf

  const r = Residual.taxeResiduelle({ dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents'), immeubleIn: input.immovable, anneeDebutIn: year(input.firstYear, 'firstYear') })
  const end = EarlyEnd.finAnticipee({ dateAppreciationIn: asOf })
  const full = Deductible.reaffectationOuvrantDroit({ dateAppreciationIn: asOf, evenementIn: event, operationOuvrantDroitADeductionIn: rightToDeduct, taxeResiduelleIn: r.taxeResiduelle })
  const period = NewPeriod.nouvellePeriode({ dateAppreciationIn: asOf, evenementIn: event, operationOuvrantDroitADeductionIn: rightToDeduct, destinataireBienDInvestissementIn: buyerHolds, debutNouvelleUtilisationIn: newUseStart })
  const lost = LostStatus.perteQualification({ dateAppreciationIn: asOf, evenementIn: event })
  const none = NotDeductible.taxeResiduelleNonDeductible({ dateAppreciationIn: asOf, evenementIn: event, operationOuvrantDroitADeductionIn: rightToDeduct, destinataireBienDInvestissementIn: buyerHolds })

  const treatment: ResidualTaxTreatment = full.integralementDeductible
    ? 'fully_deductible'
    : period.transfertAuDestinataire
      ? 'transferred_to_buyer'
      : period.nouvellePeriode
        ? 'new_period'
        : lost.deductibleCommeAutresBiens
          ? 'as_other_goods'
          : 'not_deductible'
  if (treatment === 'not_deductible' && !none.nonDeductible) throw new Error('CIBS art. L223-42: the reallocation falls under no article')
  const deductibleCents = treatment === 'fully_deductible' ? cents(full.taxeDeductible) : treatment === 'not_deductible' || treatment === 'transferred_to_buyer' ? 0 : null

  let transferredCents = 0
  let buyerPeriod: ResidualTaxOnExit['buyerPeriod'] = null
  if (treatment === 'transferred_to_buyer') {
    const b = Buyer.taxeResiduelleDuDestinataire({
      dateAppreciationIn: asOf,
      conditionsRempliesIn: true,
      taxeResiduelleIn: r.taxeResiduelle,
      immeubleIn: input.immovable,
      anneeDebutUtilisationIn: year(sale?.buyerFirstUseYear ?? 0, 'buyerFirstUseYear'),
      perteQualificationAvantUtilisationIn: sale?.buyerLosesStatusBeforeUse ?? false,
    })
    transferredCents = cents(b.taxeSupporteeParLeDestinataire)
    if (sale?.buyerFirstUseYear !== undefined && b.premiereAnnee > 0n) buyerPeriod = { firstYear: Number(b.premiereAnnee), lastYear: Number(b.derniereAnnee) }
  }

  const years = Number(r.anneesRestantes)
  let previousDeductibleCents: number | null = null
  if (input.previousDeductiblePercent !== undefined) {
    const y = Yearly.taxeDeductibleAnnee({ dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents'), immeubleIn: input.immovable, proportionDeductibleIn: share(input.previousDeductiblePercent, 'previousDeductiblePercent') })
    previousDeductibleCents = cents(y.taxeDeductible) * years
  }

  const treatmentSources: Record<ResidualTaxTreatment, LawSource[]> = {
    fully_deductible: [cibs('L223_41')],
    not_deductible: [cibs('L223_42')],
    new_period: [cibs('L223_39')],
    transferred_to_buyer: [cibs('L223_39'), cibs('L223_40'), ...(buyerPeriod ? [cibs('L223_24')] : [])],
    as_other_goods: [cibs('L223_38')],
  }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [
      cibs('L223_27'),
      cibs('L223_28'),
      cibs('L223_29'),
      cibs('L223_25'),
      cibs('L223_35'),
      ...(exit.kind === 'sector_transfer' ? [cibs('L223_36')] : []),
      cibs('L223_37'),
      ...treatmentSources[treatment],
      ...(previousDeductibleCents !== null && deductibleCents !== null ? [art('CIBS, art. L226-5', ID.L226_5)] : []),
    ],
    inScope: r.dansLeChamp,
    periodLastYear: Number(end.derniereAnnee),
    yearOfTakingIntoAccount: Number(r.anneeDePriseEnCompte),
    remainingYears: years,
    allocatedCents: cents(r.montantImpute),
    residualCents: cents(r.taxeResiduelle),
    treatment,
    deductibleCents,
    newPeriodFirstYear: period.nouvellePeriode ? Number(period.anneeDebut) : null,
    transferredCents,
    buyerPeriod,
    previousDeductibleCents,
    regularisationCents: deductibleCents !== null && previousDeductibleCents !== null ? deductibleCents - previousDeductibleCents : null,
  }
}

// Changes of use (art. L223-32 to L223-34)

/** The change of use of CIBS art. L223-32 and L223-33. */
export type ChangeOfUseEvent =
  /** 1°: the good starts being used for operations that open a right to deduct. */
  | 'start_deductible_use'
  /** 2°: it stops being so used (a broken link with the economic activity is a reallocation instead: residualTaxOnExit). */
  | 'end_deductible_use'
  /** Art. L223-33, first paragraph: the deductible VAT changes with the rules excluding the right to deduct. */
  | 'exclusion_rules_change'
  /** Art. L223-33, second paragraph: a special scheme starts or ends, in the cases of art. L233-23, L234-22 and L255-27. */
  | 'special_scheme_start_or_end'

export interface ChangeOfUseInput extends InvestmentGood {
  /** Day of the change of use. */
  asOf: string
  event: ChangeOfUseEvent
  /** Share of deductible VAT of the new use, whole percent. */
  newDeductiblePercent: number
  /** Share at which the years left were deducted before, whole percent: gives the regularisation. */
  previousDeductiblePercent?: number
}

export interface ChangeOfUseResidualTax {
  /** The change falls in the deduction period, before its last calendar year (art. L223-27); otherwise nothing is regularised. */
  inScope: boolean
  /** First calendar year after the change (art. L223-28); 0 out of scope. */
  yearOfTakingIntoAccount: number
  remainingYears: number
  /** 20 % of the VAT, 5 % for a building (art. L223-25). */
  allocatedCents: number
  /** Residual tax (art. L223-29). */
  residualCents: number
  /** VAT deductible for each remaining year with the new use. */
  deductiblePerYearCents: number
  /** Residual tax deductible with the new use (art. L223-34). */
  deductibleCents: number
  /** The same at `previousDeductiblePercent`; null without it. */
  previousDeductibleCents: number | null
  /** `deductibleCents` less `previousDeductibleCents`: positive for more VAT to deduct, negative for VAT to pay back; null without it. */
  regularisationCents: number | null
}

/** The residual tax of an investment good after a change of use, from 2027, and the part of it deductible with the new use: each remaining year's 20 % (5 % for a building) times the new share (CIBS art. L223-27 to L223-29, L223-32 to L223-34). */
export function changeOfUseResidualTax(input: ChangeOfUseInput): Dated<ChangeOfUseResidualTax> {
  const asOf = day(input.asOf)
  const { texte } = Change.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const deemed = input.event === 'exclusion_rules_change' || input.event === 'special_scheme_start_or_end'
  const assimilated = Deemed.evenementAssimile({ dateAppreciationIn: asOf, evolutionDesExclusionsIn: input.event === 'exclusion_rules_change', debutOuFinDeRegimeParticulierIn: input.event === 'special_scheme_start_or_end' })
  const use = Use.modificationUtilisation({
    dateAppreciationIn: asOf,
    evenementIn: input.event === 'start_deductible_use' ? Use.Evenement.DebutUtilisationOuvrantDroit(null) : input.event === 'end_deductible_use' ? Use.Evenement.FinUtilisationOuvrantDroit(null) : assimilated.assimile ? Use.Evenement.EvenementAssimile(null) : Use.Evenement.AutreEvenement(null),
    ruptureDuLienIn: false,
  })
  if (!use.modification) throw new Error(`CIBS art. L223-32: ${input.event} is not a change of use`)
  const base = { dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents'), immeubleIn: input.immovable, anneeDebutIn: year(input.firstYear, 'firstYear') }
  const r = Change.taxeResiduelleDeductible({ ...base, proportionNouvelleIn: share(input.newDeductiblePercent, 'newDeductiblePercent') })
  const before = input.previousDeductiblePercent === undefined ? null : Change.taxeResiduelleDeductible({ ...base, proportionNouvelleIn: share(input.previousDeductiblePercent, 'previousDeductiblePercent') })
  const deductibleCents = cents(r.taxeResiduelleDeductible)
  const previousDeductibleCents = before ? cents(before.taxeResiduelleDeductible) : null
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [
      cibs('L223_27'),
      cibs('L223_28'),
      cibs('L223_29'),
      cibs('L223_25'),
      cibs('L223_32'),
      ...(deemed ? [cibs('L223_33')] : []),
      cibs('L223_34'),
      ...(previousDeductibleCents !== null ? [art('CIBS, art. L226-5', ID.L226_5)] : []),
    ],
    inScope: r.dansLeChamp,
    yearOfTakingIntoAccount: Number(r.anneeDePriseEnCompte),
    remainingYears: Number(r.anneesRestantes),
    allocatedCents: cents(r.montantImpute),
    residualCents: cents(r.taxeResiduelle),
    deductiblePerYearCents: cents(r.taxeDeductibleParAnnee),
    deductibleCents,
    previousDeductibleCents,
    regularisationCents: previousDeductibleCents === null ? null : deductibleCents - previousDeductibleCents,
  }
}

export interface ChangeOfUseYearInput extends InvestmentGood {
  /** Day of the change of use. */
  asOf: string
  /** A remaining year of the period. */
  year: number
  /** Share of deductible VAT of the year of taking into account, whole percent. */
  takingIntoAccountYearPercent: number
  /** Share of deductible VAT of `year`, whole percent. */
  deductiblePercent: number
}

export interface ChangeOfUseYear {
  /** `year` is the year of taking into account or a later year of the period. */
  remainingYear: boolean
  /** The share of the year of taking into account is kept: the gap does not exceed 10 points (art. L223-26); never for that year itself (art. L223-31). */
  deemedIdentical: boolean
  appliedPercent: number
  /** VAT deductible for the year; 0 outside the remaining years. */
  deductibleCents: number
}

/** VAT deductible on an investment good for a year after a change of use, from 2027: 20 % of the VAT (5 % for a building) times the share of the year, the share of the year of taking into account being kept when the gap is 10 points or less (CIBS art. L223-34, L223-25, L223-26, L223-31). */
export function changeOfUseYearDeduction(input: ChangeOfUseYearInput): Dated<ChangeOfUseYear> {
  const asOf = day(input.asOf)
  const { texte } = Change.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Change.taxeDeductibleAnneeRestante({
    dateAppreciationIn: asOf,
    taxeIn: money(input.vatCents, 'vatCents'),
    immeubleIn: input.immovable,
    anneeDebutIn: year(input.firstYear, 'firstYear'),
    anneeIn: year(input.year, 'year'),
    proportionAnneeDePriseEnCompteIn: share(input.takingIntoAccountYearPercent, 'takingIntoAccountYearPercent'),
    proportionAnneeIn: share(input.deductiblePercent, 'deductiblePercent'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [cibs('L223_34'), cibs('L223_25'), cibs('L223_26'), cibs('L223_31')],
    remainingYear: r.anneeRestante,
    deemedIdentical: r.reputeeIdentique,
    appliedPercent: percentOut(r.proportionRetenue),
    deductibleCents: cents(r.taxeDeductible),
  }
}
