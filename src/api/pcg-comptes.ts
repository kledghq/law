/**
 * Plan comptable général (règlement ANC n° 2014-03): the list of accounts
 * (art. 1121-1) and its subdivisions (art. 1131-1), and the posting schemes
 * the functioning of the accounts fixes (book IV, title XII): VAT accounts
 * (art. 1214-44), suppliers and customers (art. 1214-40, 1214-41), disposal
 * of fixed assets (art. 1214-46, 1221-65, 1222-75), depreciation allowances
 * and reversals (art. 1212-28, 1221-68, 1222-78), bank accounts (art.
 * 1215-51), allocation of the result (art. 1211-10, 1211-11, 1211-12,
 * 1214-45), conversion differences (art. 420-8), taxes (art. 1214-44),
 * provisions and impairments (art. 1211-15, 1212-29, 1213-39, 1214-49,
 * 1215-59) and current accounts of partners and group (art. 1214-45).
 *
 * The PCG is read in the ANC consolidation of 1 January 2026, the only
 * version this package holds. `pcgAccount` takes the first day of the
 * fiscal year: the list holds from fiscal years opened on 1 January 2025
 * (règlement ANC n° 2022-06, art. 27). The posting schemes take no date,
 * like the other PCG functions. Accounts are strings of digits, each with
 * its label from the list.
 */

import { day, money, cents, type Dated, type LawSource } from './common.js'
import { PCG_ACCOUNT_LIST, PCG_CLASSES } from './pcg-plan-de-comptes.js'
import * as Pcg11211 from '../generated/Pcg_1121_1.js'
import * as Pcg11311 from '../generated/Pcg_1131_1.js'
import * as Pcg121110 from '../generated/Pcg_1211_10.js'
import * as Pcg121112 from '../generated/Pcg_1211_12.js'
import * as Pcg121115 from '../generated/Pcg_1211_15.js'
import * as Pcg121229 from '../generated/Pcg_1212_29.js'
import * as Pcg121339 from '../generated/Pcg_1213_39.js'
import * as Pcg121449 from '../generated/Pcg_1214_49.js'
import * as Pcg121559 from '../generated/Pcg_1215_59.js'
import * as Pcg121228 from '../generated/Pcg_1212_28.js'
import * as Pcg121440 from '../generated/Pcg_1214_40.js'
import * as Pcg121441 from '../generated/Pcg_1214_41.js'
import * as Pcg121444 from '../generated/Pcg_1214_44.js'
import * as Pcg121445 from '../generated/Pcg_1214_45.js'
import * as Pcg121446 from '../generated/Pcg_1214_46.js'
import * as Pcg121551 from '../generated/Pcg_1215_51.js'
import * as Pcg122165 from '../generated/Pcg_1221_65.js'
import * as Pcg122168 from '../generated/Pcg_1221_68.js'
import * as Pcg122275 from '../generated/Pcg_1222_75.js'
import * as Pcg122278 from '../generated/Pcg_1222_78.js'
import * as Pcg4208 from '../generated/Pcg_420_8.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'

/** An article of the PCG (règlement ANC n° 2014-03), consolidation of 1 January 2026. */
const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })

const LIST = pcg('1121-1', 133)

// The list of accounts (PCG art. 1121-1, 1131-1)

const LABELS: ReadonlyMap<string, string> = new Map(PCG_ACCOUNT_LIST)

/** An account of the list, with its label. */
export interface AccountRef {
  number: string
  label: string
}

/** An account of the list; throws when the number is not in it (a rule naming an account outside the list is a bug). */
function ref(n: bigint | number | string): AccountRef {
  const number = String(n)
  const label = LABELS.get(number)
  if (label === undefined) throw new Error(`account ${number} is not in the list of PCG art. 1121-1`)
  return { number, label }
}

const optionalRef = (o: { tag: 'Present'; value: bigint } | { tag: 'Absent'; value?: unknown }): AccountRef | null => (o.tag === 'Present' ? ref(o.value) : null)

export interface PcgAccount {
  number: string
  /** The number is an account of the list of art. 1121-1. */
  inList: boolean
  /** Its label in the list; null when it is not in the list. */
  label: string | null
  /** First digit, when it is a class of the list (1 to 7: the list has no class 8 account). */
  accountClass: number | null
  classLabel: string | null
  /**
   * The account of the list this number subdivides: the longest of its
   * first digits that is in the list (art. 1131-1, "commence toujours par
   * le numéro du compte [...] dont il constitue une subdivision"); null for a
   * two-digit account or a number no account of the list starts.
   */
  parent: AccountRef | null
  /** Not in the list, but a subdivision of an account of the list, which the entity may open (art. 1131-1). */
  subdivisionAllowed: boolean
}

/**
 * An account number under the list of accounts of the PCG (art. 1121-1) and
 * its subdivisions (art. 1131-1). `asOf` is the first day of the fiscal
 * year: before 1 January 2025 no list held here applies. The labels are
 * those of the consolidation of 1 January 2026; for fiscal years opened in
 * 2025, accounts 1045 and 16 read as before règlement ANC n° 2024-07
 * ("Bons de souscription d'actions", "Emprunts et dettes assimilées"). The
 * text does not tell the optional accounts (in italics in the PDF) from the
 * minimal plan. A number that is not all digits, or starts with 0, is
 * never in the list; its leading digits still give its parent.
 */
export function pcgAccount(number: string, asOf: string): Dated<PcgAccount> {
  const date = day(asOf)
  const digits = /^\d*/.exec(number)?.[0] ?? ''
  const numeric = /^[1-9]\d*$/.test(number)
  const longest = numeric ? digits.length - 1 : digits.length
  const starts: bigint[] = []
  for (let k = longest; k >= 2; k--) if (digits[0] !== '0') starts.push(BigInt(digits.slice(0, k)))
  const r = Pcg11311.compteDivisionnaire({ dateAppreciationIn: date, numeroIn: numeric ? BigInt(number) : -1n, debutsDuNumeroIn: starts })
  if (!r.applicable) return { applicable: false, asOf }
  const first = Number(number[0])
  const classLabel = PCG_CLASSES.get(first) ?? null
  return {
    applicable: true,
    asOf,
    version: 'Consolidation2026',
    sources: [LIST, pcg('1131-1', 149)],
    number,
    inList: r.dansLaListe,
    label: r.dansLaListe ? (LABELS.get(number) ?? null) : null,
    accountClass: classLabel === null ? null : first,
    classLabel,
    parent: optionalRef(r.compteSubdivise),
    subdivisionAllowed: r.subdivisionAdmise,
  }
}

/** The numbers of the list of art. 1121-1 that apply on the first day of a fiscal year, in the order of the text; empty before 2025. */
export function pcgAccountNumbers(asOf: string): string[] {
  return Pcg11211.planDeComptes({ dateAppreciationIn: day(asOf) }).comptes.map(String)
}

// VAT accounts (PCG art. 1214-44)

export type VatAccountKind =
  /** TVA collectée: 4457, subdivision 44571 of the list. */
  | 'collected'
  /** Taxes assimilées à la TVA collectées: 4457, subdivision 44578 of the list. */
  | 'collectedOtherTaxes'
  /** TVA sur immobilisations: 4456, subdivision 44562. */
  | 'deductibleFixedAssets'
  /** TVA sur autres biens et services: 4456, subdivision 44566. */
  | 'deductibleGoodsAndServices'
  /** Taxes assimilées à la TVA déductibles: 4456, subdivision 44568. */
  | 'deductibleOtherTaxes'
  /** TVA due intracommunautaire: 4452. */
  | 'intraCommunityDue'
  /** Self-assessed VAT to pay (autoliquidation): a sub-account of 4457 to open. */
  | 'reverseChargePayable'
  /** Self-assessed VAT to recover: a sub-account of 4456 to open. */
  | 'reverseChargeDeductible'
  /** VAT to pay for the month or quarter: 4455, subdivision 44551 of the list. */
  | 'toPay'
  /** Crédit de TVA à reporter: 44567 (list only). */
  | 'creditCarriedForward'
  /**
   * VAT to regularise or pending, VAT on receipts or payments included: 4458
   * (list only, no subdivision of the list for it: the entity opens one,
   * art. 1131-1).
   */
  | 'pending'
  /** Acomptes - régime simplifié d'imposition: 44581 (list only). */
  | 'simplifiedRegimeInstalments'
  /** Remboursement de taxes sur le chiffre d'affaires demandé: 44583 (list only). */
  | 'refundRequested'

const VAT_KINDS: Record<VatAccountKind, Pcg121444.Taxe> = {
  collected: Pcg121444.Taxe.Collectee(null),
  collectedOtherTaxes: Pcg121444.Taxe.AssimileeCollectee(null),
  deductibleFixedAssets: Pcg121444.Taxe.DeductibleSurImmobilisations(null),
  deductibleGoodsAndServices: Pcg121444.Taxe.DeductibleSurAutresBiensEtServices(null),
  deductibleOtherTaxes: Pcg121444.Taxe.AssimileeDeductible(null),
  intraCommunityDue: Pcg121444.Taxe.DueIntracommunautaire(null),
  reverseChargePayable: Pcg121444.Taxe.AutoliquideeAPayer(null),
  reverseChargeDeductible: Pcg121444.Taxe.AutoliquideeARecuperer(null),
  toPay: Pcg121444.Taxe.ADecaisser(null),
  creditCarriedForward: Pcg121444.Taxe.CreditAReporter(null),
  pending: Pcg121444.Taxe.ARegulariserOuEnAttente(null),
  simplifiedRegimeInstalments: Pcg121444.Taxe.AcomptesRegimeSimplifie(null),
  refundRequested: Pcg121444.Taxe.RemboursementDemande(null),
}

const SIDES: Record<Pcg121444.Sens['tag'], 'debit' | 'credit' | null> = { Debit: 'debit', Credit: 'credit', NonPrecise: null }

export interface VatAccounts {
  /** The account the article (or, for the kinds it does not name, the list) gives. */
  account: AccountRef
  /** Debit or credit when the article says it. */
  side: 'debit' | 'credit' | null
  /** The subdivision named, by the article or by the list. */
  subdivision: AccountRef | null
  /** The subdivision comes from the list of accounts (art. 1121-1), not from art. 1214-44. */
  subdivisionFromList: boolean
  /** The article wants a sub-account it does not number (self-assessment). */
  subAccountToOpen: boolean
  sources: LawSource[]
}

/** The account of a VAT (or other turnover tax) movement (PCG art. 1214-44, with the list of art. 1121-1). */
export function vatAccountsFor(kind: VatAccountKind): VatAccounts {
  const r = Pcg121444.compteDeTaxe({ taxeIn: VAT_KINDS[kind] })
  return {
    account: ref(r.compte),
    side: SIDES[r.sens.tag],
    subdivision: optionalRef(r.subdivision),
    subdivisionFromList: r.subdivisionDeLaListe,
    subAccountToOpen: r.sousCompteAOuvrir,
    sources: [pcg('1214-44', 167), LIST],
  }
}

/** The VAT to pay for the month or quarter: credit of 4455, debit of 4457, credit of 4456 (PCG art. 1214-44). */
export function vatSettlementAccounts(): { debit: AccountRef; credit: AccountRef; toPay: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.liquidation({})
  return { debit: ref(r.compteDebite), credit: ref(r.compteCredite), toPay: ref(r.compteDeLaTaxeAVerser), sources: [pcg('1214-44', 167)] }
}

// Suppliers and customers (PCG art. 1214-40, 1214-41)

export type PurchaseNature = 'goodsOrServices' | 'intangibleAsset' | 'tangibleAsset'

const PURCHASE_NATURES: Record<PurchaseNature, Pcg121440.NatureDeLAchat> = {
  goodsOrServices: Pcg121440.NatureDeLAchat.BiensOuServices(null),
  intangibleAsset: Pcg121440.NatureDeLAchat.ImmobilisationIncorporelle(null),
  tangibleAsset: Pcg121440.NatureDeLAchat.ImmobilisationCorporelle(null),
}

export interface PurchaseInvoiceAccounts {
  /** Credited with the amount including tax: 401, or 404 for a fixed asset. */
  supplier: AccountRef
  /** Debited with the amount excluding recoverable taxes. */
  counterpart: 'class6' | 'fixedAssets'
  /** Debited with the recoverable taxes: 4456. */
  recoverableTaxes: AccountRef
  /** Bills of exchange payable: 403, or 405. */
  billsPayable: AccountRef
  /** Advances and deposits paid on orders: 4091. */
  advancesPaid: AccountRef
  /** Where advances on orders of fixed assets go at the end of the fiscal year: 237 or 238; null for goods and services. */
  advancesAtYearEnd: AccountRef | null
  /** Invoices not received at the closing, taxes included, reversed on opening: 408. */
  invoicesNotReceived: AccountRef
  /** Rebates obtained outside invoices: 609. */
  rebatesOutsideInvoices: AccountRef
  /** Debit balances of supplier accounts: 4097. */
  otherCredits: AccountRef
  sources: LawSource[]
}

/** Accounts of a purchase invoice (PCG art. 1214-40). */
export function purchaseInvoiceAccounts(nature: PurchaseNature): PurchaseInvoiceAccounts {
  const r = Pcg121440.factureDAchat({ natureIn: PURCHASE_NATURES[nature] })
  return {
    supplier: ref(r.compteFournisseur),
    counterpart: r.contrepartieHorsTaxes.tag === 'ComptesDeLaClasse6' ? 'class6' : 'fixedAssets',
    recoverableTaxes: ref(r.compteDesTaxesRecuperables),
    billsPayable: ref(r.compteDesEffetsAPayer),
    advancesPaid: ref(r.compteDesAvancesVersees),
    advancesAtYearEnd: optionalRef(r.compteDesAvancesEnFinDExercice),
    invoicesNotReceived: ref(r.compteDesFacturesNonParvenues),
    rebatesOutsideInvoices: ref(r.compteDesRabaisHorsFactures),
    otherCredits: ref(r.compteDesAutresAvoirs),
    sources: [pcg('1214-40', 163), LIST],
  }
}

export interface SalesInvoiceAccounts {
  /** Debited with the amount including tax: 411. */
  customer: AccountRef
  /** A subdivision of 70 is credited with the amount excluding collected taxes. */
  sales: AccountRef
  /** Credited with the collected taxes: 4457. */
  collectedTaxes: AccountRef
  billsReceivable: AccountRef
  doubtfulCustomers: AccountRef
  retentions: AccountRef
  /** Income not yet invoiced at the closing, taxes included, reversed on opening: 418. */
  notYetInvoiced: AccountRef
  /** Advances and deposits received on orders: 4191, cleared by 411 once invoiced. */
  advancesReceived: AccountRef
  rebatesOutsideInvoices: AccountRef
  sources: LawSource[]
}

/** Accounts of a sales invoice (PCG art. 1214-41). */
export function salesInvoiceAccounts(): SalesInvoiceAccounts {
  const r = Pcg121441.factureDeVente({})
  return {
    customer: ref(r.compteClient),
    sales: ref(r.compteDesVentes),
    collectedTaxes: ref(r.compteDesTaxesCollectees),
    billsReceivable: ref(r.compteDesEffetsARecevoir),
    doubtfulCustomers: ref(r.compteDesClientsDouteux),
    retentions: ref(r.compteDesRetenuesDeGarantie),
    notYetInvoiced: ref(r.compteDesProduitsNonFactures),
    advancesReceived: ref(r.compteDesAvancesRecues),
    rebatesOutsideInvoices: ref(r.compteDesRabaisHorsFactures),
    sources: [pcg('1214-41', 164)],
  }
}

// Disposal (PCG art. 1214-46, 1221-65, 1222-75)

export type DisposedAsset = 'intangibleOrTangible' | 'financial' | 'portfolioSecurities' | 'marketableSecurities'

const DISPOSED: Record<DisposedAsset, Pcg121446.ActifCede> = {
  intangibleOrTangible: Pcg121446.ActifCede.ImmobilisationIncorporelleOuCorporelle(null),
  financial: Pcg121446.ActifCede.ImmobilisationFinanciere(null),
  portfolioSecurities: Pcg121446.ActifCede.TitresDeLActiviteDePortefeuille(null),
  marketableSecurities: Pcg121446.ActifCede.ValeursMobilieresDePlacement(null),
}

export interface DisposalEntryAccounts {
  /** Debited with the price: 462, or 465 for marketable securities. */
  receivable: AccountRef
  /** Credited with the price: 757, 7671, or the net account (7672/6672, 7673/6673). */
  price: AccountRef
  /** Debited when the asset leaves: 657, 6671, or the same net account. */
  exit: AccountRef
  /** The asset account credited when the article names it (273, 50); null: the fixed asset account concerned. */
  asset: AccountRef | null
  /** Accumulated depreciation is deducted (intangible and tangible assets). */
  depreciationDeducted: boolean
  /** The gain or loss is booked net, in one account. */
  net: boolean
  sources: LawSource[]
}

/**
 * Accounts of a disposal (PCG art. 1214-46): `gain` tells, for portfolio
 * securities and marketable securities, whether the disposal makes a
 * profit (their result is booked net); it does not change the other kinds.
 */
export function disposalEntryAccounts(input: { asset: DisposedAsset; gain?: boolean }): DisposalEntryAccounts {
  const r = Pcg121446.cession({ actifIn: DISPOSED[input.asset], profitIn: input.gain ?? false })
  return {
    receivable: ref(r.compteDeCreance),
    price: ref(r.compteDuPrix),
    exit: ref(r.compteDeLaSortie),
    asset: optionalRef(r.compteDActif),
    depreciationDeducted: r.amortissementsDeduits,
    net: r.resultatNet,
    sources: [pcg('1214-46', 169), pcg('1221-65', 177), pcg('1222-75', 180)],
  }
}

/** Amount debited to 657 when an intangible or tangible asset is disposed of: gross value less depreciation (PCG art. 1221-65). */
export function disposedAssetBookValue(input: { grossCents: number; depreciationCents: number }): { account: AccountRef; bookValueCents: number; assetCreditCents: number; sources: LawSource[] } {
  const r = Pcg122165.valeurComptableCedee({ valeurBruteIn: money(input.grossCents, 'grossCents'), amortissementsIn: money(input.depreciationCents, 'depreciationCents') })
  return { account: ref(r.compte), bookValueCents: cents(r.montant), assetCreditCents: cents(r.compteDActifCrediteDe), sources: [pcg('1221-65', 177)] }
}

/**
 * Account of an irrecoverable receivable written off (PCG art. 1221-65): 654
 * only when such losses are habitual given the activity or the volume of
 * business, in 6541 for a receivable of the fiscal year, 6544 for an
 * earlier one (list of accounts); null when not habitual.
 */
export function badDebtAccount(input: { habitual: boolean; currentYear: boolean }): { account: AccountRef | null; sources: LawSource[] } {
  const r = Pcg122165.perteSurCreance({ caractereHabituelIn: input.habitual, creanceDeLExerciceIn: input.currentYear })
  return { account: optionalRef(r.subdivision), sources: [pcg('1221-65', 177), LIST] }
}

export type OtherOperatingIncome = 'disposalPrice' | 'insuranceTotalLossOrTheft' | 'insuranceOtherClaim' | 'royalties' | 'cooperativeRebates' | 'jointOperationsShare' | 'commercialExchangeGains'

const INCOMES: Record<OtherOperatingIncome, Pcg122275.Produit> = {
  disposalPrice: Pcg122275.Produit.PrixDeCessionDImmobilisation(null),
  insuranceTotalLossOrTheft: Pcg122275.Produit.IndemniteDestructionTotaleOuVol(null),
  insuranceOtherClaim: Pcg122275.Produit.IndemniteDAssuranceDeSinistre(null),
  royalties: Pcg122275.Produit.Redevances(null),
  cooperativeRebates: Pcg122275.Produit.RistournesDesCooperatives(null),
  jointOperationsShare: Pcg122275.Produit.QuotePartOperationsEnCommun(null),
  commercialExchangeGains: Pcg122275.Produit.GainsDeChangeCommerciaux(null),
}

/** Account of an income of class 75 (PCG art. 1222-75): an insurance indemnity for the total destruction or theft of a fixed asset goes to 757, like a disposal price. */
export function otherOperatingIncomeAccount(kind: OtherOperatingIncome): { account: AccountRef; counterpart: AccountRef | null; sources: LawSource[] } {
  const r = Pcg122275.produitDeGestion({ produitIn: INCOMES[kind] })
  return { account: ref(r.compte), counterpart: optionalRef(r.contrepartie), sources: [pcg('1222-75', 180)] }
}

// Depreciation allowances and reversals (PCG art. 1212-28, 1221-68, 1222-78)

export type AllowanceElement = 'depreciation' | 'impairment' | 'provision' | 'derogatoryDepreciation'
export type AllowanceLevel = 'operating' | 'financial' | 'exceptional'

const ELEMENTS: Record<AllowanceElement, Pcg122168.Element> = {
  depreciation: Pcg122168.Element.Amortissement(null),
  impairment: Pcg122168.Element.Depreciation(null),
  provision: Pcg122168.Element.Provision(null),
  derogatoryDepreciation: Pcg122168.Element.AmortissementDerogatoire(null),
}
const LEVELS: Record<AllowanceLevel, Pcg121228.Rubrique> = {
  operating: Pcg121228.Rubrique.Exploitation(null),
  financial: Pcg121228.Rubrique.Financiere(null),
  exceptional: Pcg121228.Rubrique.Exceptionnelle(null),
}

export interface AllowanceAccounts {
  /** Debited with the allowance: 681, 686, 687, or 6872 for derogatory depreciation. */
  debit: AccountRef
  /** The subdivision of the list for it (6811, 6871, 68725), when there is one. */
  debitSubdivision: AccountRef | null
  /** Credited: 28 for depreciation, 145 for derogatory depreciation; null when it depends on the item (29, 39, 49, 59, 15). */
  credit: AccountRef | null
  sources: LawSource[]
}

/** Accounts of an allowance of the fiscal year (PCG art. 1221-68, with art. 1212-28 for the depreciation accounts). */
export function depreciationAllowanceAccounts(input: { element: AllowanceElement; level: AllowanceLevel }): AllowanceAccounts {
  const r = Pcg122168.dotation({ elementIn: ELEMENTS[input.element], rubriqueIn: LEVELS[input.level] })
  return { debit: ref(r.compteDebite), debitSubdivision: optionalRef(r.subdivisionDebitee), credit: optionalRef(r.compteCredite), sources: [pcg('1221-68', 178), pcg('1212-28', 161), LIST] }
}

export interface ReversalAccounts {
  /** Credited with the reversal: 781, 786, 787, or 7872 for derogatory depreciation reintegrated. */
  credit: AccountRef
  creditSubdivision: AccountRef | null
  /** Debited: 28, 145; null when it depends on the item. */
  debit: AccountRef | null
  sources: LawSource[]
}

/** Accounts of a reversal (PCG art. 1222-78). */
export function reversalAccounts(input: { element: AllowanceElement; level: AllowanceLevel }): ReversalAccounts {
  const r = Pcg122278.reprise({ elementIn: ELEMENTS[input.element], rubriqueIn: LEVELS[input.level] })
  return { credit: ref(r.compteCredite), creditSubdivision: optionalRef(r.subdivisionCreditee), debit: optionalRef(r.compteDebite), sources: [pcg('1222-78', 181), LIST] }
}

// Banks (PCG art. 1215-51)

/**
 * Balances of the subdivisions of 512, one per bank account (debit
 * positive), totalled without offsetting debit and credit balances (PCG art.
 * 1215-51).
 */
export function bankBalances(balancesCents: number[]): { account: AccountRef; debitBalancesCents: number; creditBalancesCents: number; sources: LawSource[] } {
  const r = Pcg121551.soldesBancaires({ soldesIn: balancesCents.map((c, i) => money(c, `balancesCents[${i}]`)) })
  return { account: ref(r.compte), debitBalancesCents: cents(r.soldesDebiteurs), creditBalancesCents: cents(r.soldesCrediteurs), sources: [pcg('1215-51', 173)] }
}

// Allocation of the result (PCG art. 1211-10, 1211-11, 1211-12, 1214-45)

export type ReserveKind = 'legal' | 'unavailable' | 'statutory' | 'regulated' | 'other'

const RESERVES: Record<ReserveKind, Pcg121110.NatureDeReserve> = {
  legal: Pcg121110.NatureDeReserve.ReserveLegale(null),
  unavailable: Pcg121110.NatureDeReserve.ReservesIndisponibles(null),
  statutory: Pcg121110.NatureDeReserve.ReservesStatutairesOuContractuelles(null),
  regulated: Pcg121110.NatureDeReserve.ReservesReglementees(null),
  other: Pcg121110.NatureDeReserve.AutresReserves(null),
}

export interface ResultAllocationInput {
  form: 'company' | 'soleProprietorship'
  profit: boolean
  /** The entity uses 120 and 129 rather than 12; default true. */
  uses120And129?: boolean
  /** Accounts 110 and 119 are open; default true. */
  retainedEarningsSplit?: boolean
}

export interface ResultAllocationAccounts {
  /** The result being allocated: 12, 120 or 129. */
  result: AccountRef
  /** What is neither distributed nor put in reserve: 110, 119 or 11 for a company, 101 for a sole proprietor. */
  unallocated: AccountRef
  /** Each reserve: 106 in the subdivision of the list (1061, 1062, 1063, 1064, 1068). */
  reserves: Record<ReserveKind, AccountRef>
  /** Dividends whose distribution is decided: 457, by the debit of 12, 11 or 106. */
  dividendsPayable: AccountRef
  /** Dividends taken on the retained earnings or on reserves: the account debited. */
  dividendsFromRetainedEarnings: AccountRef
  dividendsFromReserves: AccountRef
  /** Interim dividends (1209), cleared after the allocation decision. */
  interimDividends: AccountRef
  /** Optional account at the opening of the next fiscal year: 88 (not in the list of art. 1121-1, which has no class 8). */
  resultPendingAllocation: string
  sources: LawSource[]
}

/** Accounts of the allocation of the result (PCG art. 1211-10, 1211-11, 1211-12, 1214-45). */
export function resultAllocationAccounts(input: ResultAllocationInput): ResultAllocationAccounts {
  const r = Pcg121112.soldeDuResultat({
    formeIn: input.form === 'company' ? Pcg121112.FormeDeLEntite.Societe(null) : Pcg121112.FormeDeLEntite.EntrepriseIndividuelle(null),
    beneficeIn: input.profit,
    comptes120Et129In: input.uses120And129 ?? true,
    comptes110Et119In: input.retainedEarningsSplit ?? true,
  })
  const reserves = Object.fromEntries(
    (Object.keys(RESERVES) as ReserveKind[]).map((k) => [k, ref(Pcg121110.reserve({ reserveIn: RESERVES[k] }).subdivision)]),
  ) as Record<ReserveKind, AccountRef>
  const dividends = (o: Pcg121445.Origine) => Pcg121445.dividendesAPayer({ origineIn: o, distributionInterditeIn: false })
  const fromResult = dividends(Pcg121445.Origine.ResultatDeLExercice(null))
  return {
    result: ref(r.compteDuResultat),
    unallocated: ref(r.compteDuSoldeNonAffecte),
    reserves,
    dividendsPayable: ref(fromResult.compteCredite),
    dividendsFromRetainedEarnings: ref(dividends(Pcg121445.Origine.ReportANouveau(null)).compteDebite),
    dividendsFromReserves: ref(dividends(Pcg121445.Origine.Reserves(null)).compteDebite),
    interimDividends: ref(r.compteDesAcomptesSurDividendes),
    resultPendingAllocation: String(r.compteDuResultatEnInstance),
    sources: [pcg('1211-12', 154), pcg('1211-11', 154), pcg('1211-10', 153), pcg('1214-45', 168), LIST],
  }
}

/** Whether dividends may be booked to 457 from this origin: reserves whose distribution is forbidden may not (PCG art. 1214-45). */
export function dividendsPayableAccounts(input: { from: 'result' | 'retainedEarnings' | 'reserves'; distributionForbidden?: boolean }): { allowed: boolean; credit: AccountRef; debit: AccountRef; sources: LawSource[] } {
  const origin = input.from === 'result' ? Pcg121445.Origine.ResultatDeLExercice(null) : input.from === 'retainedEarnings' ? Pcg121445.Origine.ReportANouveau(null) : Pcg121445.Origine.Reserves(null)
  const r = Pcg121445.dividendesAPayer({ origineIn: origin, distributionInterditeIn: input.distributionForbidden ?? false })
  return { allowed: r.admis, credit: ref(r.compteCredite), debit: ref(r.compteDebite), sources: [pcg('1214-45', 168)] }
}

// Conversion differences (PCG art. 420-8)

/** Account of a conversion difference at the closing (PCG art. 420-8, accounts of the list): none for cash, which goes to the result (art. 420-7). */
export function conversionDifferenceAccount(input: { item: 'receivable' | 'debt' | 'cash'; increase: boolean }): { conversionDifference: boolean; account: AccountRef | null; subdivision: AccountRef | null; sources: LawSource[] } {
  const item = input.item === 'receivable' ? Pcg4208.ElementEnDevises.Creance(null) : input.item === 'debt' ? Pcg4208.ElementEnDevises.Dette(null) : Pcg4208.ElementEnDevises.Liquidites(null)
  const r = Pcg4208.ecartDeConversion({ elementIn: item, augmentationIn: input.increase })
  return { conversionDifference: r.ecartDeConversion, account: optionalRef(r.compte), subdivision: optionalRef(r.subdivision), sources: [pcg('420-8', 39), LIST] }
}

/**
 * Whether an account is one of the subdivisions of 512 the entity opens for
 * each bank account it holds (PCG art. 1215-51); 517 or 5121 under 51 is not
 * 512 but 5120 is.
 */
export function isBankAccount(account: string): { bankAccount: boolean; sources: LawSource[] } {
  if (!/^\d+$/.test(account)) throw new RangeError(`account must be digits, got ${account}`)
  const prefixes = Array.from({ length: account.length - 1 }, (_, i) => BigInt(account.slice(0, account.length - 1 - i)))
  const r = Pcg121551.compteBancaire({ debutsDuNumeroIn: prefixes })
  return { bankAccount: r.subdivisionDe512, sources: [pcg('1215-51', 173)] }
}

/**
 * The part of the balance of account 12 that is not the result of the
 * fiscal year (products minus charges): an earlier result the allocation
 * decision has not yet cleared (PCG art. 1211-12). Balances credit-positive.
 */
export function resultPendingAllocation(input: { account12BalanceCents: number; productsCents: number; chargesCents: number }): { resultOfYearCents: number; earlierResultCents: number; sources: LawSource[] } {
  const r = Pcg121112.resultatEnInstance({
    soldeDuCompte12In: money(input.account12BalanceCents, 'account12BalanceCents'),
    totalDesProduitsIn: money(input.productsCents, 'productsCents'),
    totalDesChargesIn: money(input.chargesCents, 'chargesCents'),
  })
  return { resultOfYearCents: cents(r.resultatDeLExercice), earlierResultCents: cents(r.resultatAnterieurEnInstance), sources: [pcg('1211-12', 154)] }
}

/** Funds put or left at the entity's disposal by its partners (455) and by the companies of its group (451), credited (PCG art. 1214-45). */
export function currentAccountAccounts(): { partners: AccountRef; group: AccountRef; sources: LawSource[] } {
  const r = Pcg121445.comptesCourants({})
  return { partners: ref(r.compteDesAssocies), group: ref(r.compteDuGroupe), sources: [pcg('1214-45', 168), LIST] }
}

// Taxes (PCG art. 1214-44)

/** Impôt sur les bénéfices: charge 695 by the credit of 444, paid through a cash account; the carry-back claim is credited to 699 (PCG art. 1214-44). */
export function corporateTaxAccounts(): { state: AccountRef; charge: AccountRef; paidThroughCash: boolean; carryBack: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.impotSurLesBenefices({})
  return {
    state: ref(r.compteDeLEtat),
    charge: ref(r.compteDeCharge),
    paidThroughCash: r.reglementParUnCompteDeTresorerie,
    carryBack: ref(r.compteDuReportEnArriere),
    sources: [pcg('1214-44', 167), LIST],
  }
}

export type OtherTax = 'payrollTax' | 'cet' | 'propertyTax' | 'otherLocalTax' | 'companyVehicleTax' | 'registrationDuties'

const OTHER_TAXES: Record<OtherTax, Pcg121444.AutreImpot> = {
  payrollTax: Pcg121444.AutreImpot.TaxeSurLesSalaires(null),
  cet: Pcg121444.AutreImpot.ContributionEconomiqueTerritoriale(null),
  propertyTax: Pcg121444.AutreImpot.TaxesFoncieres(null),
  otherLocalTax: Pcg121444.AutreImpot.AutresImpotsLocaux(null),
  companyVehicleTax: Pcg121444.AutreImpot.TaxeSurLesVehiculesDesSocietes(null),
  registrationDuties: Pcg121444.AutreImpot.DroitsDEnregistrementEtDeTimbre(null),
}

/**
 * Another tax: credited to 447 « Autres impôts, taxes et versements
 * assimilés » (PCG art. 1214-44) by the debit of its charge account of the
 * list (6311 taxe sur les salaires, 63511 CET, 63512, 63513, 63514, 6354).
 */
export function otherTaxAccounts(tax: OtherTax): { credit: AccountRef; charge: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.autresImpots({ impotIn: OTHER_TAXES[tax] })
  return { credit: ref(r.compteCredite), charge: ref(r.compteDeCharge), sources: [pcg('1214-44', 167), LIST] }
}

// Provisions and impairments (PCG art. 1211-15, 1212-29, 1213-39, 1214-49, 1215-59)

/** What the provision or impairment covers: a risk or charge (15), or the impairment of fixed assets (29), stocks (39), third-party accounts (49) or marketable securities (59). */
export type ProvisionItem = 'riskOrCharge' | 'fixedAssets' | 'stocks' | 'thirdParties' | 'securities'

export interface ProvisionAccounts {
  /** The account of the provision or impairment: 15, 29, 39, 49 or 590. */
  account: AccountRef
  /** The heading of the list it belongs to (59 for 590), when other than the account. */
  heading: AccountRef | null
  /** Debited with the allowance. */
  allowance: AccountRef
  /** Credited with the reversal. */
  reversal: AccountRef
  sources: LawSource[]
}

const RUBRIQUES_15: Record<AllowanceLevel, Pcg121115.Rubrique> = {
  operating: Pcg121115.Rubrique.Exploitation(null),
  financial: Pcg121115.Rubrique.Financiere(null),
  exceptional: Pcg121115.Rubrique.Exceptionnelle(null),
}
const RUBRIQUES_29: Record<AllowanceLevel, Pcg121229.Rubrique> = {
  operating: Pcg121229.Rubrique.Exploitation(null),
  financial: Pcg121229.Rubrique.Financiere(null),
  exceptional: Pcg121229.Rubrique.Exceptionnelle(null),
}

/**
 * Accounts of a provision (15) or an impairment (29, 39, 49, 59): the
 * account, the allowance and the reversal accounts the article of its class
 * names. `level` is read for 15 and 29 (681, 686 or 687; 781, 786, 787 or
 * 78) and for 49 (exceptional: 6876 and 7876, else 6817 and 7817); 39 is
 * always 68 and 78, 59 always 6866 and 7866.
 */
export function provisionAccounts(input: { item: ProvisionItem; level?: AllowanceLevel }): ProvisionAccounts {
  const level = input.level ?? 'operating'
  switch (input.item) {
    case 'riskOrCharge': {
      const r = Pcg121115.compteDeProvision({ rubriqueIn: RUBRIQUES_15[level] })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1211-15', 155), LIST] }
    }
    case 'fixedAssets': {
      const r = Pcg121229.compteDeDepreciation({ rubriqueIn: RUBRIQUES_29[level] })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1212-29', 161), LIST] }
    }
    case 'stocks': {
      const r = Pcg121339.compteDeDepreciation({})
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1213-39', 163), LIST] }
    }
    case 'thirdParties': {
      const r = Pcg121449.compteDeDepreciation({ exceptionnelleIn: level === 'exceptional' })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1214-49', 172), LIST] }
    }
    case 'securities': {
      const r = Pcg121559.compteDeDepreciation({})
      return { account: ref(r.compte), heading: ref(r.compteDeLaRubrique), allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1215-59', 174), LIST] }
    }
  }
}
