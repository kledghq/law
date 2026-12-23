/**
 * Plan comptable général (règlement ANC n° 2014-03): entry value and
 * acquisition cost of an asset (art. 213-1, 213-8), net book value, current
 * value, impairment and its reversal (art. 214-6, 214-15, 214-17, 214-19),
 * major maintenance components (art. 214-10), prospective revision of a
 * depreciation plan (art. 214-14), transfer of an investment grant to the
 * result (art. 312-1), recognition of a liability (art. 322-1, 322-2),
 * foreign currency at the closing (art. 420-5, 420-7), simplified
 * presentation of the annual accounts (art. 811-5), totals of the balance
 * sheet (art. 821-1), maturities of receivables and debts (art. 832-9,
 * 832-15), related-party transactions of sociétés anonymes (art. 834-2),
 * closing of the periods (art. 1031-4), the meaning of an account number
 * (art. 1111-1, 1131-2 to 1131-4), entry value of contributed and exchanged
 * assets (art. 213-2, 213-3), useful life and start of depreciation (art.
 * 214-1, 214-12), the provision for exchange losses after hedging and the
 * overall currency position (art. 420-6), the income statement (art. 821-2)
 * and changes of method, of estimate and corrections of errors (art. 122-1
 * to 122-6), and the assets of low value a company may expense (art. 212-6,
 * with the tolerance of BOI-BIC-CHG-20-30-10). The list of accounts and the posting schemes are in
 * pcg-comptes.ts.
 *
 * The PCG is read in the ANC consolidation of 1 January 2026, the only
 * version this package holds: these functions take no date and return their
 * result with its `sources`. That consolidation carries règlement ANC n°
 * 2022-06 (fiscal years opened from 1 January 2025): the chart of accounts
 * and the article numbers of book IV (1011-1 and after) are those in force
 * since then.
 */

import * as R from '@kledg/catala-runtime'
import { cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Pcg2131 from '../../generated/Pcg_213_1.js'
import * as Pcg2138 from '../../generated/Pcg_213_8.js'
import * as Pcg2132 from '../../generated/Pcg_213_2.js'
import * as Pcg2133 from '../../generated/Pcg_213_3.js'
import * as Pcg2141 from '../../generated/Pcg_214_1.js'
import * as Pcg21412 from '../../generated/Pcg_214_12.js'
import * as Pcg4206 from '../../generated/Pcg_420_6.js'
import * as Pcg8212 from '../../generated/Pcg_821_2.js'
import * as Pcg1221 from '../../generated/Pcg_122_1.js'
import * as Pcg1222 from '../../generated/Pcg_122_2.js'
import * as Pcg1223 from '../../generated/Pcg_122_3.js'
import * as Pcg1225 from '../../generated/Pcg_122_5.js'
import * as Pcg1226 from '../../generated/Pcg_122_6.js'
import * as Pcg2146 from '../../generated/Pcg_214_6.js'
import * as Pcg21410 from '../../generated/Pcg_214_10.js'
import * as Pcg21414 from '../../generated/Pcg_214_14.js'
import * as Pcg21415 from '../../generated/Pcg_214_15.js'
import * as Pcg21417 from '../../generated/Pcg_214_17.js'
import * as Pcg21419 from '../../generated/Pcg_214_19.js'
import * as Pcg3121 from '../../generated/Pcg_312_1.js'
import * as Pcg3221 from '../../generated/Pcg_322_1.js'
import * as Pcg3222 from '../../generated/Pcg_322_2.js'
import * as Pcg4205 from '../../generated/Pcg_420_5.js'
import * as Pcg4207 from '../../generated/Pcg_420_7.js'
import * as Pcg8115 from '../../generated/Pcg_811_5.js'
import * as Pcg8211 from '../../generated/Pcg_821_1.js'
import * as Pcg8329 from '../../generated/Pcg_832_9.js'
import * as Pcg83215 from '../../generated/Pcg_832_15.js'
import * as Pcg8342 from '../../generated/Pcg_834_2.js'
import * as Pcg10314 from '../../generated/Pcg_1031_4.js'
import * as Pcg11111 from '../../generated/Pcg_1111_1.js'
import * as Pcg11312 from '../../generated/Pcg_1131_2.js'
import * as Pcg11313 from '../../generated/Pcg_1131_3.js'
import * as Pcg11314 from '../../generated/Pcg_1131_4.js'
import * as Pcg2126 from '../../generated/Pcg_212_6.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'

/** An article of the PCG (règlement ANC n° 2014-03), consolidation of 1 January 2026. */
const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })

/** A whole number, zero allowed. */
function integer(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n)) throw new RangeError(`${name} must be a whole number, got ${n}`)
  return BigInt(n)
}

/**
 * An exact decimal written with a dot ("1234.56", "0.925"): an amount in a
 * foreign currency or an exchange rate. A string, so that no binary
 * rounding enters the conversion.
 */
function decimal(text: string, name: string): R.Decimal {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text)
  if (!m) throw new RangeError(`${name} must be a non-negative decimal written with a dot, got ${text}`)
  const fraction = m[2] ?? ''
  return new R.Decimal(BigInt(m[1] + fraction), 10n ** BigInt(fraction.length))
}

// Entry value and acquisition cost (PCG art. 213-1, 213-8)

export type AssetEntryMode = 'purchase' | 'production' | 'gift' | 'exchange'
export type EntryValueBasis = 'acquisitionCost' | 'productionCost' | 'marketValue'

const ENTRY_MODES: Record<AssetEntryMode, Pcg2131.ModeEntree> = {
  purchase: Pcg2131.ModeEntree.AcquisTitreOnereux(null),
  production: Pcg2131.ModeEntree.ProduitParLEntite(null),
  gift: Pcg2131.ModeEntree.AcquisTitreGratuit(null),
  exchange: Pcg2131.ModeEntree.AcquisParVoieDEchange(null),
}
const ENTRY_BASES: Record<Pcg2131.Base['tag'], EntryValueBasis> = { CoutAcquisition: 'acquisitionCost', CoutProduction: 'productionCost', ValeurVenale: 'marketValue' }

export interface EntryValuation {
  /** False for tangible assets constantly renewed (PCG art. 212-7): art. 213-1 does not apply. */
  applicable: boolean
  basis: EntryValueBasis
  sources: LawSource[]
}

/** How a tangible or intangible fixed asset or a stock is valued when it enters the books (PCG art. 213-1). */
export function entryValuation(input: { mode: AssetEntryMode; constantlyRenewed?: boolean }): EntryValuation {
  const r = Pcg2131.valeurEntree({ modeIn: ENTRY_MODES[input.mode], constammentRenouveleeIn: input.constantlyRenewed ?? false })
  return { applicable: r.applicable, basis: ENTRY_BASES[r.base.tag], sources: [pcg('213-1', 16)] }
}

export interface AcquisitionCostInput {
  /** Purchase price excluding recoverable taxes (deductible VAT is not part of the cost). */
  purchasePriceCents: number
  /** Customs duties and taxes that cannot be recovered. */
  nonRecoverableTaxesCents?: number
  /** Remises, rabais commerciaux and escomptes de règlement. */
  discountsCents?: number
  /** Costs directly attributable to bringing the asset to its place and working condition. */
  directlyAttributableCents?: number
  /** External training costs needed to put the asset into service, and whether the company attaches them to the cost. */
  trainingCents?: number
  trainingCapitalised?: boolean
  /** Droits de mutation, honoraires, commissions and frais d'actes, and whether the company attaches them to the cost (reference method). */
  acquisitionFeesCents?: number
  acquisitionFeesCapitalised?: boolean
  /** Initial estimate of dismantling, removal and site restoration costs. */
  dismantlingCents?: number
  /** Borrowing costs attached under PCG art. 213-9. */
  borrowingCostsCents?: number
}

export interface AcquisitionCost {
  costCents: number
  /** Training costs and acquisition fees the options leave in expenses. */
  expensedCents: number
  sources: LawSource[]
}

/** Acquisition cost of a tangible fixed asset (PCG art. 213-8). */
export function acquisitionCost(input: AcquisitionCostInput): AcquisitionCost {
  const amount = (v: number | undefined, name: string) => money(v ?? 0, name)
  const r = Pcg2138.coutAcquisition({
    prixAchatIn: money(input.purchasePriceCents, 'purchasePriceCents'),
    droitsEtTaxesNonRecuperablesIn: amount(input.nonRecoverableTaxesCents, 'nonRecoverableTaxesCents'),
    remisesRabaisEscomptesIn: amount(input.discountsCents, 'discountsCents'),
    coutsDirectementAttribuablesIn: amount(input.directlyAttributableCents, 'directlyAttributableCents'),
    fraisDeFormationIn: amount(input.trainingCents, 'trainingCents'),
    formationRattacheeIn: input.trainingCapitalised ?? false,
    fraisDAcquisitionIn: amount(input.acquisitionFeesCents, 'acquisitionFeesCents'),
    fraisDAcquisitionRattachesIn: input.acquisitionFeesCapitalised ?? true,
    coutsDeDemantelementIn: amount(input.dismantlingCents, 'dismantlingCents'),
    coutsDEmpruntRattachesIn: amount(input.borrowingCostsCents, 'borrowingCostsCents'),
  })
  return { costCents: cents(r.cout), expensedCents: cents(r.charges), sources: [pcg('213-8', 17)] }
}

// Net book value, current value, impairment (PCG art. 214-6, 214-15, 214-17, 214-19)

/** Net book value: gross value less accumulated depreciation and impairments (PCG art. 214-6, al. 2). */
export function netBookValue(input: { grossCents: number; depreciationCents: number; impairmentCents?: number }): { netBookValueCents: number; sources: LawSource[] } {
  const r = Pcg2146.valeurNetteComptable({
    valeurBruteIn: money(input.grossCents, 'grossCents'),
    amortissementsCumulesIn: money(input.depreciationCents, 'depreciationCents'),
    depreciationsIn: money(input.impairmentCents ?? 0, 'impairmentCents'),
  })
  return { netBookValueCents: cents(r.valeurNette), sources: [pcg('214-6', 23)] }
}

/** Current value: the higher of the market value (net of exit costs) and the value in use (PCG art. 214-6, al. 3). */
export function currentValue(input: { marketValueCents: number; valueInUseCents: number }): { currentValueCents: number; sources: LawSource[] } {
  const r = Pcg2146.valeurActuelle({ valeurVenaleIn: money(input.marketValueCents, 'marketValueCents'), valeurDUsageIn: money(input.valueInUseCents, 'valueInUseCents') })
  return { currentValueCents: cents(r.valeurActuelle), sources: [pcg('214-6', 23)] }
}

export interface ImpairmentTestInput {
  /** An indication that the asset may have lost value exists at the closing (PCG art. 214-16). */
  indicationOfLoss: boolean
  /** Goodwill (fonds commercial) whose useful life is not limited: tested every fiscal year. */
  goodwillWithUnlimitedLife?: boolean
  /** The current value of the asset alone can be determined; default true. */
  currentValueOfAssetDeterminable?: boolean
}

export interface ImpairmentTest {
  required: boolean
  /** What is tested: the asset, or the group of assets it belongs to. */
  level: 'asset' | 'assetGroup'
  sources: LawSource[]
}

/** Whether an impairment test is due at the closing, and on what (PCG art. 214-15). */
export function impairmentTest(input: ImpairmentTestInput): ImpairmentTest {
  const r = Pcg21415.obligationDeTest({
    indiceDePerteDeValeurIn: input.indicationOfLoss,
    fondsCommercialDureeNonLimiteeIn: input.goodwillWithUnlimitedLife ?? false,
    valeurActuelleIsoleeDeterminableIn: input.currentValueOfAssetDeterminable ?? true,
  })
  return { required: r.testRequis, level: r.niveau.tag === 'Actif' ? 'asset' : 'assetGroup', sources: [pcg('214-15', 25)] }
}

export interface AssetImpairment {
  /** Total impairment the asset needs at the closing; 0 when the current value is not below the net book value. */
  impairmentCents: number
  netBookValueCents: number
  /** Depreciable asset written down: its depreciable base changes for the future (PCG art. 214-14). */
  depreciableBaseRevised: boolean
  sources: LawSource[]
}

/** Impairment of a fixed asset: its net book value brought down to its current value (PCG art. 214-17). */
export function assetImpairment(input: { netBookValueBeforeImpairmentCents: number; currentValueCents: number; depreciable: boolean }): AssetImpairment {
  const r = Pcg21417.depreciation({
    valeurNetteAvantDepreciationIn: money(input.netBookValueBeforeImpairmentCents, 'netBookValueBeforeImpairmentCents'),
    valeurActuelleIn: money(input.currentValueCents, 'currentValueCents'),
    amortissableIn: input.depreciable,
  })
  return { impairmentCents: cents(r.depreciation), netBookValueCents: cents(r.valeurNette), depreciableBaseRevised: r.baseAmortissableModifiee, sources: [pcg('214-17', 25)] }
}

export interface ImpairmentMovement {
  /** Dotation: more impairment is needed than booked. */
  chargeCents: number
  /** Reprise: less is needed; always 0 for goodwill. */
  reversalCents: number
  /** A reversal was due but goodwill impairments are never reversed. */
  reversalRefused: boolean
  sources: LawSource[]
}

/** Movement bringing a booked impairment to the amount required at the closing; goodwill impairments are never reversed (PCG art. 214-19). */
export function impairmentMovement(input: { bookedCents: number; requiredCents: number; goodwill: boolean }): ImpairmentMovement {
  const r = Pcg21419.mouvementDeDepreciation({
    depreciationComptabiliseeIn: money(input.bookedCents, 'bookedCents'),
    depreciationNecessaireIn: money(input.requiredCents, 'requiredCents'),
    fondsCommercialIn: input.goodwill,
  })
  return { chargeCents: cents(r.dotation), reversalCents: cents(r.reprise), reversalRefused: r.repriseRefusee, sources: [pcg('214-19', 26)] }
}

// Components and revision of the depreciation plan (PCG art. 214-10, 214-14)

export interface MajorMaintenanceInput {
  /** Multi-year programme of major maintenance or overhauls under laws, regulations or the company's constant practice. */
  multiYearProgramme: boolean
  /** A provision for major maintenance has been booked for it. */
  provisionBooked: boolean
  /** The expenses meet the recognition conditions of PCG art. 212-1 and 212-2; default true. */
  recognitionConditionsMet?: boolean
}

/** Whether major maintenance expenses are a separate component of the asset from the start, which rules out a provision (PCG art. 214-10). */
export function majorMaintenanceComponent(input: MajorMaintenanceInput): { separateComponent: boolean; provisionExcluded: boolean; sources: LawSource[] } {
  const r = Pcg21410.composantGrosEntretien({
    programmePluriannuelIn: input.multiYearProgramme,
    provisionConstateeIn: input.provisionBooked,
    conditionsDeComptabilisationIn: input.recognitionConditionsMet ?? true,
  })
  return { separateComponent: r.composantDistinct, provisionExcluded: r.provisionExclue, sources: [pcg('214-10', 24)] }
}

export interface PlanRevisionInput {
  /** Significant change in the planned use of the asset (useful life, rhythm). */
  significantChangeOfUse: boolean
  /** An impairment was booked or reversed in the fiscal year. */
  impairmentBookedOrReversed: boolean
  grossCents: number
  /** Residual value retained under PCG art. 214-4; default 0. */
  residualCents?: number
  depreciationCents: number
  impairmentCents?: number
}

export interface PlanRevision {
  revised: boolean
  /** What is left to depreciate over the remaining useful life; never negative. Past depreciation is not restated. */
  remainingDepreciableCents: number
  sources: LawSource[]
}

/** Prospective revision of a depreciation plan and the base left to depreciate (PCG art. 214-14). */
export function depreciationPlanRevision(input: PlanRevisionInput): PlanRevision {
  const r = Pcg21414.revisionPlan({
    modificationSignificativeIn: input.significantChangeOfUse,
    depreciationDoteeOuRepriseIn: input.impairmentBookedOrReversed,
    valeurBruteIn: money(input.grossCents, 'grossCents'),
    valeurResiduelleIn: money(input.residualCents ?? 0, 'residualCents'),
    amortissementsCumulesIn: money(input.depreciationCents, 'depreciationCents'),
    depreciationsIn: money(input.impairmentCents ?? 0, 'impairmentCents'),
  })
  return { revised: r.planRevise, remainingDepreciableCents: cents(r.baseRestantAAmortir), sources: [pcg('214-14', 25)] }
}

// Investment grants (PCG art. 312-1)

export type GrantTransferMethod = 'assetDepreciation' | 'inalienability' | 'tenths'

const GRANT_METHODS: Record<Pcg3121.Modalite['tag'], GrantTransferMethod> = { RythmeDeLAmortissement: 'assetDepreciation', DureeDInalienabilite: 'inalienability', ParDixiemes: 'tenths' }

export type GrantTransferInput =
  | {
      amountCents: number
      /** The grant finances a depreciable asset: it follows its depreciation. */
      asset: { depreciableBaseCents: number; depreciationCents: number }
    }
  | {
      amountCents: number
      asset: null
      /** Years the non-depreciable asset is inalienable under the contract; null without such a clause (tenths). */
      inalienabilityYears: number | null
      /** Fiscal years since the grant, the year of the grant and the year closed both counted. */
      yearsElapsed: number
    }

export interface GrantTransfer {
  method: GrantTransferMethod
  /** Part of the grant that must be in the result at the closing (cumulative); the share of a year is the difference between two closings. */
  cumulativeCents: number
  sources: LawSource[]
}

/**
 * Transfer to the result of an investment grant booked in equity (PCG art.
 * 312-1, 1 and 2). The derogations of its last paragraph (particular
 * circumstances) are a judgment of the company and are not computed.
 */
export function investmentGrantTransfer(input: GrantTransferInput): GrantTransfer {
  const r = Pcg3121.repriseDeSubvention(
    input.asset !== null
      ? {
          montantIn: money(input.amountCents, 'amountCents'),
          immobilisationAmortissableIn: true,
          baseAmortissableIn: money(input.asset.depreciableBaseCents, 'asset.depreciableBaseCents'),
          amortissementsCumulesIn: money(input.asset.depreciationCents, 'asset.depreciationCents'),
          dureeDInalienabiliteIn: R.absent,
          exercicesEcoulesIn: 0n,
        }
      : {
          montantIn: money(input.amountCents, 'amountCents'),
          immobilisationAmortissableIn: false,
          baseAmortissableIn: 0n,
          amortissementsCumulesIn: 0n,
          dureeDInalienabiliteIn: input.inalienabilityYears === null ? R.absent : R.present(count(input.inalienabilityYears, 'inalienabilityYears')),
          exercicesEcoulesIn: integer(input.yearsElapsed, 'yearsElapsed'),
        },
  )
  return { method: GRANT_METHODS[r.modalite.tag], cumulativeCents: cents(r.repriseCumulee), sources: [pcg('312-1', 32)] }
}

// Liabilities and provisions (PCG art. 322-1, 322-2)

export interface LiabilityInput {
  obligationToThirdParty: boolean
  /** An outflow of resources is probable or certain. */
  outflowProbableOrCertain: boolean
  /** A consideration at least equivalent is expected from the third party. */
  equivalentConsiderationExpected: boolean
  /** Exceptional case: the amount cannot be measured reliably enough (PCG art. 322-4). */
  amountNotMeasurable?: boolean
  /** Pensions and similar commitments the company does not provide for (PCG art. 322-13, 324-1). */
  pensionNotProvided?: boolean
}

/** Whether a liability is recognised (PCG art. 322-1). Each condition is the company's assessment. */
export function liabilityRecognition(input: LiabilityInput): { recognised: boolean; sources: LawSource[] } {
  const r = Pcg3221.comptabilisationDuPassif({
    obligationEnversUnTiersIn: input.obligationToThirdParty,
    sortieDeRessourcesProbableOuCertaineIn: input.outflowProbableOrCertain,
    contrepartieEquivalenteAttendueIn: input.equivalentConsiderationExpected,
    montantNonEvaluableIn: input.amountNotMeasurable ?? false,
    retraiteNonProvisionneeIn: input.pensionNotProvided ?? false,
  })
  return { recognised: r.passifComptabilise, sources: [pcg('322-1', 35)] }
}

export interface ClosingLiabilityInput {
  closingDate: string
  /** Day the obligation arose. */
  obligationDate: string
  /** Assessed on the day the accounts are drawn up. */
  outflowProbableOrCertain: boolean
  equivalentConsiderationExpected: boolean
}

/** Whether a liability is recognised at the closing: the obligation must exist on that day (PCG art. 322-2). */
export function closingLiability(input: ClosingLiabilityInput): { obligationExistsAtClosing: boolean; recognised: boolean; sources: LawSource[] } {
  const r = Pcg3222.passifDeCloture({
    dateDeClotureIn: day(input.closingDate),
    naissanceDeLObligationIn: day(input.obligationDate),
    sortieDeRessourcesProbableOuCertaineIn: input.outflowProbableOrCertain,
    contrepartieEquivalenteAttendueIn: input.equivalentConsiderationExpected,
  })
  return { obligationExistsAtClosing: r.obligationExistanteALaCloture, recognised: r.passifComptabilise, sources: [pcg('322-2', 35)] }
}

// Foreign currency at the closing (PCG art. 420-5, 420-7)

export interface ForeignCurrencyClosingInput {
  kind: 'receivable' | 'debt'
  /** Amount in the foreign currency, an exact decimal written with a dot ("1000.50"). */
  foreignAmount: string
  /** Last exchange rate: national currency for one unit of the foreign currency ("0.925"). */
  closingRate: string
  /** Amount booked so far in national currency. */
  bookedCents: number
}

export interface ForeignCurrencyClosing {
  convertedCents: number
  difference: 'unrealisedLoss' | 'unrealisedGain' | 'none'
  /** Conversion difference on the asset side (unrealised loss, account 476). */
  assetDifferenceCents: number
  /** Conversion difference on the liability side (unrealised gain, account 477). */
  liabilityDifferenceCents: number
  /** Provision for risks the unrealised loss requires, before the adjustments of PCG art. 420-6 (hedging, overall position). */
  provisionCents: number
  sources: LawSource[]
}

const DIFFERENCES: Record<Pcg4205.Sens['tag'], ForeignCurrencyClosing['difference']> = { PerteLatente: 'unrealisedLoss', GainLatent: 'unrealisedGain', AucunEcart: 'none' }

/** A receivable or a debt in a foreign currency converted at the closing rate, and its conversion difference (PCG art. 420-5). */
export function foreignCurrencyClosing(input: ForeignCurrencyClosingInput): ForeignCurrencyClosing {
  const r = Pcg4205.conversionDeCloture({
    natureIn: input.kind === 'receivable' ? Pcg4205.Nature.Creance(null) : Pcg4205.Nature.Dette(null),
    montantEnMonnaieEtrangereIn: decimal(input.foreignAmount, 'foreignAmount'),
    coursDeClotureIn: decimal(input.closingRate, 'closingRate'),
    montantComptabiliseIn: money(input.bookedCents, 'bookedCents'),
  })
  return {
    convertedCents: cents(r.montantConverti),
    difference: DIFFERENCES[r.sens.tag],
    assetDifferenceCents: cents(r.ecartActif),
    liabilityDifferenceCents: cents(r.ecartPassif),
    provisionCents: cents(r.provisionPourRisques),
    sources: [pcg('420-5', 39)],
  }
}

export interface ForeignCashClosingInput {
  /** Cash in the foreign currency, an exact decimal written with a dot. */
  foreignAmount: string
  /** Last spot rate: national currency for one unit of the foreign currency. */
  spotRate: string
  bookedCents: number
  /** Hedging operation: the difference does not go to the result under this article. */
  hedged?: boolean
}

export interface ForeignCashClosing {
  convertedCents: number
  exchangeGainCents: number
  exchangeLossCents: number
  /** The difference goes to the result of the fiscal year. */
  inResult: boolean
  sources: LawSource[]
}

/** Cash in a foreign currency converted at the last spot rate; the difference goes to the result (PCG art. 420-7). */
export function foreignCashClosing(input: ForeignCashClosingInput): ForeignCashClosing {
  const r = Pcg4207.liquiditesEnDevises({
    montantEnDevisesIn: decimal(input.foreignAmount, 'foreignAmount'),
    coursAuComptantIn: decimal(input.spotRate, 'spotRate'),
    montantComptabiliseIn: money(input.bookedCents, 'bookedCents'),
    couvertureIn: input.hedged ?? false,
  })
  return { convertedCents: cents(r.montantConverti), exchangeGainCents: cents(r.gainDeChange), exchangeLossCents: cents(r.perteDeChange), inResult: r.enResultat, sources: [pcg('420-7', 39)] }
}

// Presentation of the annual accounts (PCG art. 811-5, 821-1)

export interface AccountsPresentation {
  /** Balance sheet and income statement of the système abrégé (PCG art. 822-1, 822-2). */
  abridgedSystemAllowed: boolean
  /** Simplified income statement of PCG art. 822-2, for a medium company. */
  simplifiedIncomeStatementAllowed: boolean
  /** The système de base, or more detailed documents, are always allowed. */
  baseSystemAllowed: boolean
  sources: LawSource[]
}

/**
 * Which models of balance sheet and income statement a company may use, by
 * its size category under Code de commerce art. L123-16 (companySize gives
 * it): micro and small companies may use the abridged system, medium ones a
 * simplified income statement (PCG art. 811-5).
 */
export function accountsPresentation(input: { category: 'micro' | 'small' | 'medium' | 'large' }): AccountsPresentation {
  const r = Pcg8115.presentationDesComptes({ petiteEntrepriseIn: input.category === 'micro' || input.category === 'small', moyenneEntrepriseIn: input.category === 'medium' })
  return {
    abridgedSystemAllowed: r.systemeAbregeAdmis,
    simplifiedIncomeStatementAllowed: r.compteDeResultatSimplifieAdmis,
    baseSystemAllowed: r.systemeDeBaseAdmis,
    sources: [pcg('811-5', 92)],
  }
}

export interface BalanceSheetHeadings {
  /** Assets, net amounts: (I) to (VII) of the model. */
  uncalledCapitalCents: number
  formationCostsCents: number
  fixedAssetsCents: number
  currentAssetsCents: number
  loanIssueCostsCents: number
  loanRedemptionPremiumsCents: number
  conversionDifferencesAssetCents: number
  /** Liabilities: (I) to (V) of the model. */
  equityCents: number
  otherEquityCents: number
  provisionsCents: number
  debtsCents: number
  conversionDifferencesLiabilityCents: number
}

/** Totals of the balance sheet of the système de base and whether it balances (PCG art. 821-1). */
export function balanceSheetTotals(input: BalanceSheetHeadings): { totalAssetsCents: number; totalLiabilitiesCents: number; balanced: boolean; sources: LawSource[] } {
  const r = Pcg8211.totauxDuBilan({
    capitalSouscritNonAppeleIn: money(input.uncalledCapitalCents, 'uncalledCapitalCents'),
    fraisDEtablissementIn: money(input.formationCostsCents, 'formationCostsCents'),
    actifImmobiliseIn: money(input.fixedAssetsCents, 'fixedAssetsCents'),
    actifCirculantIn: money(input.currentAssetsCents, 'currentAssetsCents'),
    fraisDEmissionDesEmpruntsIn: money(input.loanIssueCostsCents, 'loanIssueCostsCents'),
    primesDeRemboursementDesEmpruntsIn: money(input.loanRedemptionPremiumsCents, 'loanRedemptionPremiumsCents'),
    differencesDeConversionActifIn: money(input.conversionDifferencesAssetCents, 'conversionDifferencesAssetCents'),
    capitauxPropresIn: money(input.equityCents, 'equityCents'),
    autresFondsPropresIn: money(input.otherEquityCents, 'otherEquityCents'),
    provisionsIn: money(input.provisionsCents, 'provisionsCents'),
    dettesIn: money(input.debtsCents, 'debtsCents'),
    differencesDeConversionPassifIn: money(input.conversionDifferencesLiabilityCents, 'conversionDifferencesLiabilityCents'),
  })
  return { totalAssetsCents: cents(r.totalGeneralDeLActif), totalLiabilitiesCents: cents(r.totalGeneralDuPassif), balanced: r.bilanEquilibre, sources: [pcg('821-1', 96)] }
}

// Annex: maturities and related parties (PCG art. 832-9, 832-15, 834-2)

export interface MaturityInput {
  closingDate: string
  dueDate: string
  grossCents: number
}

/**
 * A receivable by the time left from the closing to its due date: one year
 * at most (the anniversary of the closing included; 28 February for a
 * closing on 29 February), or more than one year (PCG art. 832-9).
 */
export function receivableMaturity(input: MaturityInput): { withinOneYearCents: number; overOneYearCents: number; sources: LawSource[] } {
  const r = Pcg8329.echeanceDeCreance({ dateDeClotureIn: day(input.closingDate), dateDEcheanceIn: day(input.dueDate), montantBrutIn: money(input.grossCents, 'grossCents') })
  return { withinOneYearCents: cents(r.aUnAnAuPlus), overOneYearCents: cents(r.aPlusDUnAn), sources: [pcg('832-9', 112)] }
}

/** A debt by the time left from the closing to its due date: one year at most, more than one and five years at most, more than five years (PCG art. 832-15). */
export function debtMaturity(input: MaturityInput): { withinOneYearCents: number; oneToFiveYearsCents: number; overFiveYearsCents: number; sources: LawSource[] } {
  const r = Pcg83215.echeanceDeDette({ dateDeClotureIn: day(input.closingDate), dateDEcheanceIn: day(input.dueDate), montantBrutIn: money(input.grossCents, 'grossCents') })
  return {
    withinOneYearCents: cents(r.aUnAnAuPlus),
    oneToFiveYearsCents: cents(r.aPlusDUnAnEtCinqAnsAuPlus),
    overFiveYearsCents: cents(r.aPlusDeCinqAns),
    sources: [pcg('832-15', 114)],
  }
}

export interface RelatedPartyInput {
  /** The company is a société anonyme. */
  societeAnonyme: boolean
  /** Small company under Code de commerce art. L123-16 (micro included). */
  smallCompany: boolean
  /** Régime réel simplifié d'imposition (Code de commerce art. L123-25). */
  simplifiedRegime: boolean
  transactionSignificant: boolean
  normalMarketConditions: boolean
}

/**
 * Whether PCG art. 834-2 applies to the company (a société anonyme that is
 * a small company or under the régime réel simplifié) and whether a
 * transaction with a main shareholder or a member of the management bodies
 * goes into its list: significant and not at normal market conditions.
 */
export function relatedPartyTransactions(input: RelatedPartyInput): { applicable: boolean; toDisclose: boolean; sources: LawSource[] } {
  const r = Pcg8342.transactionsPartiesLiees({
    societeAnonymeIn: input.societeAnonyme,
    petiteEntrepriseIn: input.smallCompany,
    regimeSimplifieIn: input.simplifiedRegime,
    transactionSignificativeIn: input.transactionSignificant,
    conditionsNormalesDeMarcheIn: input.normalMarketConditions,
  })
  return { applicable: r.applicable, toDisclose: r.transactionAMentionner, sources: [pcg('834-2', 118)] }
}

// Closing of the periods (PCG art. 1031-4)

/** Last day to close a period: before the following period expires, so its last day at the latest (PCG art. 1031-4, al. 1). */
export function periodClosingDeadline(input: { nextPeriodEnd: string; closedOn: string }): { lastDay: string; inTime: boolean; sources: LawSource[] } {
  const r = Pcg10314.delaiDeCloture({ finDeLaPeriodeSuivanteIn: day(input.nextPeriodEnd), dateDeClotureEffectiveIn: day(input.closedOn) })
  return { lastDay: iso(r.dernierJourPourCloturer), inTime: r.dansLeDelai, sources: [pcg('1031-4', 129)] }
}

/**
 * Day an operation is recorded in a computerised accounting: its own day,
 * or the first day of the period not yet closed when it falls in a closed
 * period, with its day of occurrence stated (PCG art. 1031-4, al. 3).
 */
export function entryRecordingDate(input: { operationDate: string; firstOpenDay: string }): { recordedOn: string; occurrenceDateRequired: boolean; sources: LawSource[] } {
  const r = Pcg10314.dateDEnregistrement({ dateDeLOperationIn: day(input.operationDate), premierJourNonClotureIn: day(input.firstOpenDay) })
  return { recordedOn: iso(r.dateDEnregistrement), occurrenceDateRequired: r.mentionDeLaDateDeSurvenance, sources: [pcg('1031-4', 129)] }
}

// Account numbers (PCG art. 1111-1, 1131-2 to 1131-4)

export type AccountClassKind = 'balanceSheet' | 'incomeStatement' | 'special'

export type AccountEnding =
  /** Two digits, ending 1 to 8: a grouping account of the cadre comptable (art. 1131-3, I). */
  | 'grouping'
  /** Account 28: works the opposite way to the accounts of its class (art. 1131-3, I). */
  | 'depreciation'
  /** Two digits ending 9, classes 2 to 5: impairments of the class (art. 1131-4, I). */
  | 'impairment'
  /** Three digits and more, ending 0 with accounts of the same level ending 1 to 8 (art. 1131-2). */
  | 'groupingZero'
  /** Three digits and more, ending 0 with no analysis below the upper account (art. 1131-2). */
  | 'globalZero'
  /** Three digits and more, ending 1 to 8: detail of the upper account (art. 1131-3, II). */
  | 'detail'
  /** Class 4, three digits and more, ending 8: charges à payer and produits à recevoir (art. 1131-3, II). */
  | 'accruals'
  /** Three digits and more, ending 9: operations opposite to those of the upper account (art. 1131-4, II). */
  | 'contra'
  /** No rule of these articles gives the ending a meaning (a two-digit account ending 0 or 9 outside classes 2 to 5, a letter). */
  | 'none'

export interface AccountNumber {
  /** First digit; null when the number does not start with a digit. */
  accountClass: number | null
  /** The class is one of the eight classes of the cadre comptable (1 to 8). */
  inFramework: boolean
  /** Balance sheet accounts (classes 1 to 5), income statement accounts (6 and 7), special accounts (8); null outside the framework. */
  kind: AccountClassKind | null
  ending: AccountEnding
  sources: LawSource[]
}

const CLASS_KINDS: Record<Pcg11111.Comptes['tag'], AccountClassKind> = { Bilan: 'balanceSheet', Gestion: 'incomeStatement', Speciaux: 'special' }

/**
 * What the number of an account says under the PCG: its class and the kind
 * of accounts of that class (art. 1111-1: eight classes, a number starting
 * with 0 or 9 is outside the framework), and the meaning of its last digit
 * (art. 1131-2 to 1131-4). `siblingsExist`: accounts of the same level
 * ending 1 to 8 exist in the company's chart, which tells a grouping zero
 * from a global one (default false). A number of one digit is a class, not
 * an account; an ending that is not a digit (alphanumeric numbers of an
 * imported chart) has no meaning under these articles.
 */
export function accountNumber(code: string, options: { siblingsExist?: boolean } = {}): AccountNumber {
  if (code.length === 0) throw new RangeError('code must not be empty')
  const sources = [pcg('1111-1', 131), pcg('1131-2', 149), pcg('1131-3', 149), pcg('1131-4', 150)]
  const digit = (c: string | undefined): number | null => (c !== undefined && c >= '0' && c <= '9' ? Number(c) : null)
  const accountClass = digit(code[0])
  if (accountClass === null) return { accountClass: null, inFramework: false, kind: null, ending: 'none', sources }
  const c = Pcg11111.classeDeCompte({ classeIn: BigInt(accountClass) })
  const kind = c.comptes.tag === 'Present' ? CLASS_KINDS[c.comptes.value.tag] : null
  const last = digit(code[code.length - 1])
  const second = digit(code[1])
  if (!c.dansLeCadreComptable || code.length < 2 || last === null) return { accountClass, inFramework: c.dansLeCadreComptable, kind, ending: 'none', sources }
  const length = BigInt(code.length)
  const zero = Pcg11312.zeroTerminal({ nombreDeChiffresIn: length, terminaisonIn: BigInt(last), comptesDeMemeNiveauIn: options.siblingsExist ?? false }).signification.tag
  const oneToEight = Pcg11313.terminaisonUnAHuit({
    classeIn: BigInt(accountClass),
    deuxiemeChiffreIn: BigInt(second ?? 0),
    nombreDeChiffresIn: length,
    terminaisonIn: BigInt(last),
  }).signification.tag
  const nine = Pcg11314.terminaisonNeuf({ classeIn: BigInt(accountClass), nombreDeChiffresIn: length, terminaisonIn: BigInt(last) }).signification.tag
  let ending: AccountEnding = 'none'
  if (zero === 'Regroupement') ending = 'groupingZero'
  else if (zero === 'Global') ending = 'globalZero'
  else if (oneToEight === 'Regroupement') ending = 'grouping'
  else if (oneToEight === 'SensContraire') ending = 'depreciation'
  else if (oneToEight === 'Detail') ending = 'detail'
  else if (oneToEight === 'ChargesAPayerEtProduitsARecevoir') ending = 'accruals'
  else if (nine === 'Depreciations') ending = 'impairment'
  else if (nine === 'SensContraire') ending = 'contra'
  return { accountClass, inFramework: true, kind, ending, sources }
}

// Entry value by mode of acquisition (PCG art. 213-1, 213-2, 213-3)

export type AcquisitionMode = 'purchase' | 'production' | 'gift' | 'exchange' | 'contribution'

export interface ExchangeFacts {
  /** The exchange changes the future cash flows, or its analysis explicitly confirms its commercial substance. */
  commercialSubstance: boolean
  /** The market value of the asset received or given can be measured reliably. */
  marketValueReliable: boolean
  /** Market value of the asset received. */
  marketValueCents: number
  /** Carrying amount of the asset given. */
  carryingAmountGivenCents: number
}

export interface AssetEntryValueInput {
  mode: AcquisitionMode
  /** Contribution in kind: isolated tangible or intangible assets of the contribution treaty, valued as an exchange (art. 213-2). */
  isolatedAssets?: boolean
  /** Needed for an exchange, and for isolated assets contributed: the cost is then computed. */
  exchange?: ExchangeFacts
  constantlyRenewed?: boolean
}

export interface AssetEntryValue {
  applicable: boolean
  basis: EntryValueBasis | 'contributionTreatyValues' | 'carryingAmountOfAssetGiven'
  /** The cost when the article gives it from the inputs (an exchange); null otherwise. */
  costCents: number | null
  sources: LawSource[]
}

/**
 * Entry value of a tangible or intangible fixed asset or a stock by the way
 * it entered: bought (acquisition cost), produced (production cost), free
 * (market value) under art. 213-1; contributed in kind: the values of the
 * contribution treaty, or for isolated assets the rule of an exchange (art.
 * 213-2); exchanged: market value of the asset received, or the carrying
 * amount of the asset given when the exchange has no commercial substance
 * or the market value cannot be measured reliably (art. 213-3).
 */
export function assetEntryValue(input: AssetEntryValueInput): AssetEntryValue {
  const exchanged = () => {
    const e = input.exchange
    if (e === undefined) throw new RangeError('exchange facts are needed for an exchange')
    const r = Pcg2133.actifEchange({
      substanceCommercialeIn: e.commercialSubstance,
      valeurVenaleFiableIn: e.marketValueReliable,
      valeurVenaleIn: money(e.marketValueCents, 'exchange.marketValueCents'),
      valeurComptableDeLActifCedeIn: money(e.carryingAmountGivenCents, 'exchange.carryingAmountGivenCents'),
    })
    const basis: AssetEntryValue['basis'] = r.base.tag === 'ValeurVenale' ? 'marketValue' : 'carryingAmountOfAssetGiven'
    return { basis, costCents: cents(r.cout) }
  }
  if (input.mode === 'contribution') {
    const r = Pcg2132.apportEnNature({ actifsIsolesIn: input.isolatedAssets ?? false })
    if (r.evaluation.tag === 'ValeursDuTraiteDApport') return { applicable: true, basis: 'contributionTreatyValues', costCents: null, sources: [pcg('213-2', 16)] }
    return { applicable: true, ...exchanged(), sources: [pcg('213-2', 16), pcg('213-3', 16)] }
  }
  const base = entryValuation({ mode: input.mode, constantlyRenewed: input.constantlyRenewed })
  if (input.mode === 'exchange' && base.applicable) return { applicable: true, ...exchanged(), sources: [pcg('213-1', 16), pcg('213-3', 16)] }
  return { applicable: base.applicable, basis: base.basis, costCents: null, sources: base.sources }
}

// Useful life and start of depreciation (PCG art. 214-1, 214-12)

/**
 * Whether a fixed asset is depreciated and over what life (PCG art. 214-1):
 * `criteriaMonths` holds the life, in months, each relevant criterion
 * (physical, technical, legal, economic) limits it to; empty when none
 * limits it. The shortest is retained.
 */
export function usefulLife(input: { criteriaMonths: number[] }): { depreciated: boolean; months: number | null; sources: LawSource[] } {
  const r = Pcg2141.dureeDUtilisation({ dureesSelonLesCriteresIn: input.criteriaMonths.map((m, i) => count(m, `criteriaMonths[${i}]`)) })
  return { depreciated: r.amorti, months: r.dureeRetenue.tag === 'Present' ? Number(r.dureeRetenue.value) : null, sources: [pcg('214-1', 22)] }
}

/** First day of depreciation: the start of the consumption of the benefits, generally the day the asset is put into service (PCG art. 214-12). */
export function depreciationStart(input: { inServiceDate: string; consumptionStartDate?: string | null }): { startDate: string; sources: LawSource[] } {
  const r = Pcg21412.debutDeLAmortissement({
    miseEnServiceIn: day(input.inServiceDate),
    debutDeConsommationIn: input.consumptionStartDate ? R.present(day(input.consumptionStartDate)) : R.absent,
  })
  return { startDate: iso(r.debut), sources: [pcg('214-12', 24)] }
}

export interface DepreciationForYearInput {
  startDate: string
  fiscalYearStart: string
  fiscalYearEnd: string
  /** Allowance of a full year (depreciable amount over the useful life). */
  annualCents: number
}

/**
 * Straight-line allowance of a fiscal year from the start of depreciation
 * (PCG art. 214-12): the annual allowance prorated by the days of the
 * fiscal year from that start, over the 365 or 366 days of the year ending
 * on the closing day. The day count is a reading: the PCG fixes no
 * convention (the tax practice counts 30-day months over 360 days).
 */
export function depreciationForYear(input: DepreciationForYearInput): { days: number; yearDays: number; allowanceCents: number; sources: LawSource[] } {
  const r = Pcg21412.dotationDeLExercice({
    debutDeLAmortissementIn: day(input.startDate),
    ouvertureDeLExerciceIn: day(input.fiscalYearStart),
    clotureDeLExerciceIn: day(input.fiscalYearEnd),
    annuiteIn: money(input.annualCents, 'annualCents'),
  })
  return { days: Number(r.joursDAmortissement), yearDays: Number(r.joursDeLAnnee), allowanceCents: cents(r.dotation), sources: [pcg('214-12', 24)] }
}

// Provision for exchange losses (PCG art. 420-6)

export interface ForeignCurrencyItem {
  /** ISO code of the currency: items are netted currency by currency. */
  currency: string
  unrealisedLossCents: number
  unrealisedGainCents: number
  /** Part of the risk covered by a currency hedge (art. 628-6). */
  hedgedCents?: number
  /** The operation is a hedging instrument (art. 628-7): no provision. */
  hedgingInstrument?: boolean
  /** The item can take part in an overall currency position (close terms, realisable, due in the same fiscal year). */
  inOverallPosition?: boolean
}

/**
 * Provision for unrealised exchange losses after the adjustments of PCG art.
 * 420-6: only the uncovered risk (1°), nothing for a hedging instrument
 * (2°) and, when the entity uses an overall currency position (3°, an
 * option), the excess of losses over gains of the items in it, currency by
 * currency; hedges and hedged items stay out of the position.
 */
export function exchangeLossProvision(input: { items: ForeignCurrencyItem[]; overallPosition: boolean }): { provisionCents: number; sources: LawSource[] } {
  const byCurrency = new Map<string, Pcg4206.Element[]>()
  input.items.forEach((it, i) => {
    const list = byCurrency.get(it.currency) ?? []
    list.push({
      perteLatente: money(it.unrealisedLossCents, `items[${i}].unrealisedLossCents`),
      gainLatent: money(it.unrealisedGainCents, `items[${i}].unrealisedGainCents`),
      risqueCouvert: money(it.hedgedCents ?? 0, `items[${i}].hedgedCents`),
      instrumentDeCouverture: it.hedgingInstrument ?? false,
      dansLaPosition: it.inOverallPosition ?? false,
    })
    byCurrency.set(it.currency, list)
  })
  const r = Pcg4206.provisionPourPerteDeChange({
    devisesIn: [...byCurrency.values()].map((elements) => ({ elements })),
    positionGlobaleRetenueIn: input.overallPosition,
  })
  return { provisionCents: cents(r.provision), sources: [pcg('420-6', 39)] }
}

// Income statement (PCG art. 821-2)

export interface IncomeStatementLines {
  operatingIncome: {
    salesOfGoods: number
    productionSold: number
    productionStored: number
    productionCapitalised: number
    subsidies: number
    reversals: number
    disposalProceeds: number
    otherIncome: number
  }
  operatingCharges: {
    purchasesOfGoods: number
    changeInGoodsStock: number
    purchasesOfMaterials: number
    changeInMaterialsStock: number
    otherPurchasesAndExternalCharges: number
    taxes: number
    wages: number
    socialCharges: number
    depreciation: number
    fixedAssetImpairment: number
    currentAssetImpairment: number
    provisions: number
    disposedAssetsBookValue: number
    otherCharges: number
  }
  /** III and IV: share of the result of joint operations. */
  jointOperationsProfitCents: number
  jointOperationsLossCents: number
  financialIncome: {
    participations: number
    otherSecuritiesAndReceivables: number
    otherInterest: number
    reversals: number
    exchangeGains: number
    disposalProceeds: number
    netGainsOnMarketableSecurities: number
  }
  financialCharges: {
    allowances: number
    interest: number
    exchangeLosses: number
    disposedAssetsBookValue: number
    netLossesOnMarketableSecurities: number
  }
  exceptionalIncomeCents: number
  exceptionalChargesCents: number
  employeeProfitSharingCents: number
  incomeTaxCents: number
}

export interface IncomeStatementTotals {
  netTurnoverCents: number
  operatingIncomeCents: number
  operatingChargesCents: number
  operatingResultCents: number
  financialIncomeCents: number
  financialChargesCents: number
  financialResultCents: number
  currentResultBeforeTaxCents: number
  exceptionalResultCents: number
  totalIncomeCents: number
  totalChargesCents: number
  profitOrLossCents: number
  sources: LawSource[]
}

/** Totals and results of the income statement of the système de base, list form (PCG art. 821-2); every line in cents, signed. */
export function incomeStatementTotals(input: IncomeStatementLines): IncomeStatementTotals {
  const m = (v: number, name: string) => money(v, name)
  const oi = input.operatingIncome
  const oc = input.operatingCharges
  const fi = input.financialIncome
  const fc = input.financialCharges
  const r = Pcg8212.compteDeResultat({
    produitsDExploitationIn: {
      ventesDeMarchandises: m(oi.salesOfGoods, 'salesOfGoods'),
      productionVendue: m(oi.productionSold, 'productionSold'),
      productionStockee: m(oi.productionStored, 'productionStored'),
      productionImmobilisee: m(oi.productionCapitalised, 'productionCapitalised'),
      subventions: m(oi.subsidies, 'subsidies'),
      reprises: m(oi.reversals, 'reversals'),
      produitsDesCessions: m(oi.disposalProceeds, 'disposalProceeds'),
      autresProduits: m(oi.otherIncome, 'otherIncome'),
    },
    chargesDExploitationIn: {
      achatsDeMarchandises: m(oc.purchasesOfGoods, 'purchasesOfGoods'),
      variationDeStocksDeMarchandises: m(oc.changeInGoodsStock, 'changeInGoodsStock'),
      achatsDeMatieres: m(oc.purchasesOfMaterials, 'purchasesOfMaterials'),
      variationDeStocksDeMatieres: m(oc.changeInMaterialsStock, 'changeInMaterialsStock'),
      autresAchatsEtChargesExternes: m(oc.otherPurchasesAndExternalCharges, 'otherPurchasesAndExternalCharges'),
      impotsEtTaxes: m(oc.taxes, 'taxes'),
      salaires: m(oc.wages, 'wages'),
      cotisationsSociales: m(oc.socialCharges, 'socialCharges'),
      dotationsAuxAmortissements: m(oc.depreciation, 'depreciation'),
      dotationsAuxDepreciationsDesImmobilisations: m(oc.fixedAssetImpairment, 'fixedAssetImpairment'),
      dotationsAuxDepreciationsDeLActifCirculant: m(oc.currentAssetImpairment, 'currentAssetImpairment'),
      dotationsAuxProvisions: m(oc.provisions, 'provisions'),
      valeursComptablesDesCessions: m(oc.disposedAssetsBookValue, 'disposedAssetsBookValue'),
      autresCharges: m(oc.otherCharges, 'otherCharges'),
    },
    beneficeAttribueOuPerteTransfereeIn: m(input.jointOperationsProfitCents, 'jointOperationsProfitCents'),
    perteSupporteeOuBeneficeTransfereIn: m(input.jointOperationsLossCents, 'jointOperationsLossCents'),
    produitsFinanciersIn: {
      deParticipation: m(fi.participations, 'participations'),
      autresValeursMobilieresEtCreances: m(fi.otherSecuritiesAndReceivables, 'otherSecuritiesAndReceivables'),
      autresInterets: m(fi.otherInterest, 'otherInterest'),
      reprises: m(fi.reversals, 'financialIncome.reversals'),
      differencesPositivesDeChange: m(fi.exchangeGains, 'exchangeGains'),
      produitsDesCessions: m(fi.disposalProceeds, 'financialIncome.disposalProceeds'),
      produitsNetsSurCessionsDeVmp: m(fi.netGainsOnMarketableSecurities, 'netGainsOnMarketableSecurities'),
    },
    chargesFinancieresIn: {
      dotations: m(fc.allowances, 'allowances'),
      interets: m(fc.interest, 'interest'),
      differencesNegativesDeChange: m(fc.exchangeLosses, 'exchangeLosses'),
      valeursComptablesDesCessions: m(fc.disposedAssetsBookValue, 'financialCharges.disposedAssetsBookValue'),
      chargesNettesSurCessionsDeVmp: m(fc.netLossesOnMarketableSecurities, 'netLossesOnMarketableSecurities'),
    },
    produitsExceptionnelsIn: m(input.exceptionalIncomeCents, 'exceptionalIncomeCents'),
    chargesExceptionnellesIn: m(input.exceptionalChargesCents, 'exceptionalChargesCents'),
    participationDesSalariesIn: m(input.employeeProfitSharingCents, 'employeeProfitSharingCents'),
    impotsSurLesBeneficesIn: m(input.incomeTaxCents, 'incomeTaxCents'),
  })
  return {
    netTurnoverCents: cents(r.montantNetDuChiffreDAffaires),
    operatingIncomeCents: cents(r.totalProduitsDExploitation),
    operatingChargesCents: cents(r.totalChargesDExploitation),
    operatingResultCents: cents(r.resultatDExploitation),
    financialIncomeCents: cents(r.totalProduitsFinanciers),
    financialChargesCents: cents(r.totalChargesFinancieres),
    financialResultCents: cents(r.resultatFinancier),
    currentResultBeforeTaxCents: cents(r.resultatCourantAvantImpots),
    exceptionalResultCents: cents(r.resultatExceptionnel),
    totalIncomeCents: cents(r.totalDesProduits),
    totalChargesCents: cents(r.totalDesCharges),
    profitOrLossCents: cents(r.beneficeOuPerte),
    sources: [pcg('821-2', 99)],
  }
}

// Changes of method, of estimate, corrections of errors (PCG art. 122-1 to 122-6)

export interface MethodChangeEffect {
  /** The effect at the opening can be computed objectively (else the change is prospective). */
  openingEffectComputable: boolean
  /** Tax rules make the entity book the impact in the result of the fiscal year. */
  taxRulesRequireResult?: boolean
  /** Effect at the opening before tax, and the tax on it. */
  effectBeforeTaxCents?: number
  taxCents?: number
}

export type AccountingChange =
  | ({ kind: 'regulation' } & MethodChangeEffect)
  | ({
      kind: 'entityMethod'
      /** Several methods consistent with the principles exist (an option of the PCG, or implicit methods). */
      choiceBetweenMethods: boolean
      /** The new method gives better financial information. */
      betterInformation: boolean
      /** It goes back on a method the entity held as giving better information, same context and operation. */
      revertsBetterMethod?: boolean
      /** Operations that differ in substance from earlier ones, or were not significant until then. */
      newOrPreviouslyImmaterial?: boolean
    } & MethodChangeEffect)
  | {
      kind: 'estimate'
      /** The earlier estimates rested on data manifestly wrong given the information available then. */
      earlierDataManifestlyWrong?: boolean
      significant?: boolean
      correctsEquityEntry?: boolean
    }
  | {
      kind: 'error'
      /** The correction is of an entry booked directly in equity. */
      correctsEquityEntry: boolean
      significant: boolean
    }

export interface AccountingChangeTreatment {
  qualification: 'methodChange' | 'methodChangeRefused' | 'estimateChange' | 'errorCorrection'
  /** A method change must be justified (entity's initiative) or not (new regulation). */
  justificationRequired: boolean
  /** Retrospective (as if always applied) or prospective (current and future years only). */
  application: 'retrospective' | 'prospective' | null
  /** Where the effect goes. */
  booking: 'openingRetainedEarnings' | 'resultOutsideCurrentResult' | 'currentAndFutureYears' | 'resultOfTheYear' | 'equity' | null
  /** An error correction that is significant: on a separate line of the income statement outside the current result, or of the retained earnings. */
  presentation: 'separateLineOutsideCurrentResult' | 'separateLineOfRetainedEarnings' | 'ordinary'
  /** Impact after tax of a retrospective method change (art. 122-3); null otherwise. */
  impactAfterTaxCents: number | null
  sources: LawSource[]
}

/**
 * How a change of accounting method, of estimate, or a correction of an
 * error is treated (PCG art. 122-1, 122-2, 122-3, 122-5, 122-6). A change
 * the entity cannot clearly qualify as a method or an estimate is an
 * estimate (art. 122-5): pass `kind: 'estimate'`. Each condition is the
 * entity's judgment.
 */
export function accountingChangeTreatment(change: AccountingChange): AccountingChangeTreatment {
  const error = (equity: boolean, significant: boolean, sources: LawSource[]): AccountingChangeTreatment => {
    const r = Pcg1226.correctionDErreur({ ecritureImputeeSurLesCapitauxPropresIn: equity, significativeIn: significant })
    return {
      qualification: 'errorCorrection',
      justificationRequired: false,
      application: null,
      booking: r.comptabilisation.tag === 'CapitauxPropres' ? 'equity' : 'resultOfTheYear',
      presentation: r.presentation.tag === 'LigneSepareeHorsResultatCourant' ? 'separateLineOutsideCurrentResult' : r.presentation.tag === 'LigneSepareeDuReportANouveau' ? 'separateLineOfRetainedEarnings' : 'ordinary',
      impactAfterTaxCents: null,
      sources: [...sources, pcg('122-6', 12)],
    }
  }
  const estimate = (sources: LawSource[]): AccountingChangeTreatment => ({
    qualification: 'estimateChange',
    justificationRequired: false,
    application: 'prospective',
    booking: 'currentAndFutureYears',
    presentation: 'ordinary',
    impactAfterTaxCents: null,
    sources: [...sources, pcg('122-5', 12)],
  })
  if (change.kind === 'error') return error(change.correctsEquityEntry, change.significant, [])
  if (change.kind === 'estimate') {
    const r = Pcg1225.changementDEstimation({ donneesAnterieuresManifestementErroneesIn: change.earlierDataManifestlyWrong ?? false })
    if (r.qualification.tag === 'CorrectionDErreur') return error(change.correctsEquityEntry ?? false, change.significant ?? false, [pcg('122-5', 12)])
    return estimate([])
  }
  const origin = Pcg1221.origineDuChangement({ origineIn: change.kind === 'regulation' ? Pcg1221.Origine.ChangementDeReglementation(null) : Pcg1221.Origine.InitiativeDeLEntite(null) })
  const sources = [pcg('122-1', 11)]
  if (change.kind === 'entityMethod') {
    const q = Pcg1222.changementALInitiative({
      choixEntreMethodesConformesIn: change.choiceBetweenMethods,
      meilleureInformationFinanciereIn: change.betterInformation,
      remetEnCauseUneMeilleureMethodeIn: change.revertsBetterMethod ?? false,
      operationsNouvellesOuNonSignificativesIn: change.newOrPreviouslyImmaterial ?? false,
    }).qualification
    sources.push(pcg('122-2', 11))
    if (q.tag === 'ChangementDEstimation') return estimate(sources)
    if (q.tag === 'ChangementDeMethodeRefuse') {
      return { qualification: 'methodChangeRefused', justificationRequired: true, application: null, booking: null, presentation: 'ordinary', impactAfterTaxCents: null, sources }
    }
  }
  const t = Pcg1223.traitementDuChangementDeMethode({
    effetALOuvertureCalculableIn: change.openingEffectComputable,
    reglesFiscalesImposentLeResultatIn: change.taxRulesRequireResult ?? false,
    effetAvantImpotIn: money(change.effectBeforeTaxCents ?? 0, 'effectBeforeTaxCents'),
    impotIn: money(change.taxCents ?? 0, 'taxCents'),
  })
  const retrospective = t.application.tag === 'Retrospective'
  return {
    qualification: 'methodChange',
    justificationRequired: origin.aJustifier,
    application: retrospective ? 'retrospective' : 'prospective',
    booking: t.imputation.tag === 'ReportANouveau' ? 'openingRetainedEarnings' : t.imputation.tag === 'ResultatHorsResultatCourant' ? 'resultOutsideCurrentResult' : 'currentAndFutureYears',
    presentation: 'ordinary',
    impactAfterTaxCents: retrospective ? cents(t.impactApresImpot) : null,
    sources: [...sources, pcg('122-3', 11)],
  }
}

// Assets of low value: PCG art. 212-6 and the tolerance of BOI-BIC-CHG-20-30-10

const LOW_VALUE_DOCTRINE: LawSource = {
  label: 'BOI-BIC-CHG-20-30-10, § 1, 20, 30 et 40 (doctrine)',
  url: 'https://bofip.impots.gouv.fr/bofip/2109-PGP.html/identifiant=BOI-BIC-CHG-20-30-10-20170301',
}

/** I, B: small tools and equipment (accounts 2154, 2155; not transport); II: office equipment and furniture; III: software. */
export type LowValueAssetKind = 'tools' | 'office' | 'software'

export interface LowValueAssetInput {
  /** Day the doctrine is read (the acquisition). */
  asOf: string
  kind: LowValueAssetKind
  /** Unit value excluding tax; for an asset made of elements, the price of all of them (§ 20 and 30). */
  unitValueExclTaxCents: number
  /** Using the asset is the very object of the business (§ 1); default false. */
  coreActivity?: boolean
  /** Office furniture: the purchase is the initial equipment or a complete renewal, not a current renewal (§ 30); default false. */
  initialOrCompleteRenewal?: boolean
  /** Value excluding tax of that initial equipment or complete renewal; default 0. */
  wholeExclTaxCents?: number
}

/**
 * An asset of low value the company may expense at once (BOI-BIC-CHG-20-30-10,
 * the tax doctrine resting on PCG art. 212-6): a unit value of 500 € excluding
 * tax at most, for small tools and equipment, office equipment and furniture
 * (current renewal, or an initial equipment of 500 € at most) and software,
 * unless using the asset is the very object of the business. Doctrine:
 * binds the administration, not the judge. No rule before 1 March 2017 (the
 * publication held).
 */
export function lowValueAsset(input: LowValueAssetInput): Dated<{ thresholdExclTaxCents: number; expensed: boolean }> {
  const N = Pcg2126.NatureDuBien
  const nature = { tools: N.MaterielEtOutillage, office: N.MaterielEtMobilierDeBureau, software: N.Logiciel }[input.kind]
  if (!nature) throw new RangeError(`kind must be tools, office or software, got ${input.kind}`)
  const r = Pcg2126.bienDeFaibleValeur({
    dateAppreciationIn: day(input.asOf),
    natureIn: nature(null),
    valeurUnitaireHorsTaxesIn: money(input.unitValueExclTaxCents, 'unitValueExclTaxCents'),
    objetMemeDeLActiviteIn: input.coreActivity ?? false,
    equipementInitialOuRenouvellementCompletIn: input.initialOrCompleteRenewal ?? false,
    valeurDeLEnsembleHorsTaxesIn: money(input.wholeExclTaxCents ?? 0, 'wholeExclTaxCents'),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'BOI-BIC-CHG-20-30-10-20170301',
    sources: [pcg('212-6', 15), LOW_VALUE_DOCTRINE],
    thresholdExclTaxCents: cents(r.plafond),
    expensed: r.enCharges,
  }
}
