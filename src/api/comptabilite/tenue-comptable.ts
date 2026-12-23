/**
 * Bookkeeping (tenue de la comptabilité): the rules of the Code de commerce
 * (art. L123-12, L123-19, L123-20, R123-173 to R123-179) and of the PCG
 * (règlement ANC n° 2014-03, art. 112-2, 1031-1, 1031-3, 1131-1, 1211-12)
 * that an accounting core follows when it records, numbers, validates,
 * closes and reopens the books.
 *
 * Most of these articles are obligations (keep a journal, record day by
 * day, take an inventory). What can be checked is checked: an entry is
 * balanced, a validated entry is final, the opening balance sheet is the
 * closing one, the dates of recording follow each other, the inventory
 * comes back within twelve months, the ledger holds what the journal holds,
 * auxiliary journals are centralised monthly. The articles of the Code de
 * commerce are dated (`asOf`, `Dated<T>`); the PCG is read in the ANC
 * consolidation of 1 January 2026 and takes no date (see pcg.ts).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as L12312 from '../../generated/Ccom_l123_12.js'
import * as L12319 from '../../generated/Ccom_l123_19.js'
import * as L12320 from '../../generated/Ccom_l123_20.js'
import * as R123173 from '../../generated/Ccom_r123_173.js'
import * as R123174 from '../../generated/Ccom_r123_174.js'
import * as R123175 from '../../generated/Ccom_r123_175.js'
import * as R123176 from '../../generated/Ccom_r123_176.js'
import * as R123177 from '../../generated/Ccom_r123_177.js'
import * as R123178 from '../../generated/Ccom_r123_178.js'
import * as R123179 from '../../generated/Ccom_r123_179.js'
import * as Pcg1122 from '../../generated/Pcg_112_2.js'
import * as Pcg10311 from '../../generated/Pcg_1031_1.js'
import * as Pcg10312 from '../../generated/Pcg_1031_2.js'
import * as Pcg10313 from '../../generated/Pcg_1031_3.js'
import * as Pcg11311 from '../../generated/Pcg_1131_1.js'
import * as Pcg121112 from '../../generated/Pcg_1211_12.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'
const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })

const SOURCES = {
  l12312: art('Code de commerce, art. L123-12', 'LEGIARTI000006219304'),
  l12319: art('Code de commerce, art. L123-19', 'LEGIARTI000030927177'),
  l12320: art('Code de commerce, art. L123-20', 'LEGIARTI000030927181'),
  l12322: art('Code de commerce, art. L123-22', 'LEGIARTI000006219327'),
  r123173: art('Code de commerce, art. R123-173', 'LEGIARTI000030927447'),
  r123174: art('Code de commerce, art. R123-174', 'LEGIARTI000006257937'),
  r123175: art('Code de commerce, art. R123-175', 'LEGIARTI000006257948'),
  r123176: art('Code de commerce, art. R123-176', 'LEGIARTI000006257957'),
  r123177: art('Code de commerce, art. R123-177', 'LEGIARTI000030927443'),
  r123178: art('Code de commerce, art. R123-178', 'LEGIARTI000006257973'),
  r123179: art('Code de commerce, art. R123-179', 'LEGIARTI000030927437'),
} as const

const noRule = (asOf: string) => ({ applicable: false as const, asOf })

/** 1-based ranks of a Catala list as 0-based indexes. */
const indexes = (ranks: readonly R.Integer[]): number[] => ranks.map((r) => Number(r) - 1)

// Double entry (PCG art. 1031-1)

export interface EntryLine {
  debitCents: number
  creditCents: number
}

export interface EntryBalance {
  totalDebitCents: number
  totalCreditCents: number
  /** "les différents comptes affectés": two lines at least. */
  atLeastTwoLines: boolean
  /** Every line is zero on both sides. */
  noAmount: boolean
  /** Two lines at least, some amount, and debits equal credits to the cent. */
  balanced: boolean
  sources: LawSource[]
}

/**
 * Whether an entry establishes the equivalence of double entry (PCG art.
 * 1031-1): debits equal credits, on two lines at least, with some amount.
 * The article says nothing of a line with both a debit and a credit, nor of
 * a negative amount: those are not checked here.
 */
export function entryIsBalanced(lines: EntryLine[]): EntryBalance {
  const r = Pcg10311.ecriture({
    lignesIn: lines.map((l, i) => ({ debit: money(l.debitCents, `lines[${i}].debitCents`), credit: money(l.creditCents, `lines[${i}].creditCents`) })),
  })
  return {
    totalDebitCents: cents(r.totalDebit),
    totalCreditCents: cents(r.totalCredit),
    atLeastTwoLines: r.auMoinsDeuxLignes,
    noAmount: r.sansMontant,
    balanced: r.equilibree,
    sources: [pcg('1031-1', 129)],
  }
}

// Final character of entries (PCG art. 1031-3)

export interface EntryFinality {
  final: boolean
  canModify: boolean
  canDelete: boolean
  sources: LawSource[]
}

/**
 * Whether an entry of the livre-journal may still change (PCG art. 1031-3):
 * in a computerised accounting, until it is validated; on paper, never.
 * A final entry is corrected by a new entry (a reversal, in practice): the
 * article only forbids changing or deleting it.
 */
export function entryCanChange(input: { validated: boolean; computerised?: boolean }): EntryFinality {
  const r = Pcg10313.caractereDefinitif({ comptabiliteInformatiseeIn: input.computerised ?? true, valideIn: input.validated })
  return { final: r.definitif, canModify: r.modificationPermise, canDelete: r.suppressionPermise, sources: [pcg('1031-3', 129)] }
}

// Chronological recording, inventory every twelve months (Code de commerce art. L123-12)

/**
 * Whether the dates of the entries, in the order they were recorded (their
 * numbers), follow each other (L123-12, al. 1: "enregistrés
 * chronologiquement"). `outOfOrder`: indexes of the entries dated before
 * the previous one.
 */
export function recordingChronology(input: { asOf: string; dates: string[] }): Dated<{ chronological: boolean; outOfOrder: number[] }> {
  const asOf = day(input.asOf)
  const { texte } = L12312.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = L12312.chronologie({ dateAppreciationIn: asOf, datesIn: input.dates.map(day) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.l12312], chronological: r.chronologique, outOfOrder: indexes(r.ruptures) }
}

/**
 * Last day of the next inventory, twelve months after the previous one
 * (L123-12, al. 2: "au moins une fois tous les douze mois"), and whether
 * `inventoryDate` falls in it. For a first fiscal year, `previousInventory`
 * is the day before its first day.
 */
export function inventoryDeadline(input: { previousInventory: string; inventoryDate: string; asOf?: string }): Dated<{ lastDay: string; inTime: boolean }> {
  const asOfText = input.asOf ?? input.inventoryDate
  const asOf = day(asOfText)
  const { texte } = L12312.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(asOfText)
  const r = L12312.inventaire({ dateAppreciationIn: asOf, inventairePrecedentIn: day(input.previousInventory), dateDInventaireIn: day(input.inventoryDate) })
  return { applicable: true, asOf: asOfText, version: texte.tag, sources: [SOURCES.l12312], lastDay: iso(r.dernierJour), inTime: r.dansLeDelai }
}

export interface FiscalYearLength {
  /** The fiscal year closes within twelve months of its start. */
  withinTwelveMonths: boolean
  /** Longer: an inventory is due before the closing, by `inventoryDueBy`. */
  interimInventoryRequired: boolean
  inventoryDueBy: string
}

/**
 * What L123-12 says of the length of a fiscal year (`start` and `end`, both
 * included): nothing caps it, but the inventory comes back "au moins une
 * fois tous les douze mois", so a fiscal year longer than twelve months
 * needs an inventory before its closing. A cap on the length (24 months in
 * the practice of the greffes) comes from no text held here.
 */
export function fiscalYearLength(input: { start: string; end: string }): Dated<FiscalYearLength> {
  const start = day(input.start)
  const end = day(input.end)
  if (R.compareDate(end, start) < 0) throw new RangeError(`end ${input.end} is before start ${input.start}`)
  const { texte } = L12312.texteApplicable({ dateAppreciationIn: start })
  if (texte.tag === 'AucunTexte') return noRule(input.start)
  const r = L12312.dureeDeLExercice({ dateAppreciationIn: start, premierJourIn: start, dernierJourIn: end })
  return {
    applicable: true,
    asOf: input.start,
    version: texte.tag,
    sources: [SOURCES.l12312],
    withinTwelveMonths: r.auPlusDouzeMois,
    interimInventoryRequired: r.inventaireIntermediaireRequis,
    inventoryDueBy: iso(r.dernierJourDInventaire),
  }
}

// Opening balance sheet (Code de commerce art. L123-19; PCG art. 112-2)

export interface OpeningMismatch {
  account: string
  closingCents: number
  openingCents: number
}

export interface OpeningCheck {
  matches: boolean
  mismatches: OpeningMismatch[]
  /** The result accounts (12) are at the opening as at the closing: before allocation (PCG art. 112-2). */
  beforeAllocation: boolean
}

/**
 * Whether the opening balance sheet of a fiscal year starting on `asOf` is
 * the closing one of the previous year (L123-19, al. 3), before allocation
 * of the result (PCG art. 112-2), account by account. Balances are signed:
 * debit positive, credit negative; an account missing on one side has a
 * zero balance there. `isResultAccount` defaults to the accounts starting
 * with 12. A result moved to 110/119 in the opening entry breaks the
 * correspondence: the text compares before allocation.
 */
export function openingMatchesClosing(input: {
  asOf: string
  closing: Record<string, number>
  opening: Record<string, number>
  isResultAccount?: (account: string) => boolean
}): Dated<OpeningCheck> {
  const asOf = day(input.asOf)
  const { texte } = L12319.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const isResult = input.isResultAccount ?? ((a: string) => a.startsWith('12'))
  const accounts = [...new Set([...Object.keys(input.closing), ...Object.keys(input.opening)])].sort()
  const pairs = accounts.map((a) => ({
    account: a,
    closing: money(input.closing[a] ?? 0, `closing[${a}]`),
    opening: money(input.opening[a] ?? 0, `opening[${a}]`),
  }))
  const code = L12319.bilanDOuverture({
    dateAppreciationIn: asOf,
    comptesIn: pairs.map((p) => ({ soldeDeCloture: p.closing, soldeDOuverture: p.opening })),
  })
  const pcgCheck = Pcg1122.bilanDOuverture({
    comptesIn: pairs.map((p) => ({ soldeDeCloture: p.closing, soldeDOuverture: p.opening, compteDeResultat: isResult(p.account) })),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [SOURCES.l12319, pcg('112-2', 9)],
    matches: code.correspond && pcgCheck.correspond,
    mismatches: indexes(code.ecarts).map((i) => ({ account: pairs[i].account, closingCents: cents(pairs[i].closing), openingCents: cents(pairs[i].opening) })),
    beforeAllocation: pcgCheck.avantRepartition,
  }
}

// Prudence (Code de commerce art. L123-20)

/**
 * Depreciation, impairment and provisions are booked in full even when the
 * profit does not cover them (L123-20, al. 2). `asOf`: closing date.
 */
export function provisionsWithoutProfit(input: { asOf: string; necessaryCents: number; resultBeforeCents: number }): Dated<{ toBookCents: number; resultAfterCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = L12320.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = L12320.dotations({
    dateAppreciationIn: asOf,
    dotationsNecessairesIn: money(input.necessaryCents, 'necessaryCents'),
    resultatAvantDotationsIn: money(input.resultBeforeCents, 'resultBeforeCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.l12320], toBookCents: cents(r.dotationsAComptabiliser), resultAfterCents: cents(r.resultatApresDotations) }
}

/**
 * Whether a liability is taken into the accounts of the fiscal year closed
 * on `closingDate` (L123-20, al. 3): born on or before the closing, known
 * by the day the accounts are drawn up.
 */
export function liabilityToRecognise(input: { closingDate: string; arisenOn: string; knownOn: string; accountsDrawnUpOn: string }): Dated<{ recognise: boolean }> {
  const asOf = day(input.closingDate)
  const { texte } = L12320.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.closingDate)
  const r = L12320.passifARetenir({
    dateAppreciationIn: asOf,
    naissanceDuPassifIn: day(input.arisenOn),
    connaissanceDuPassifIn: day(input.knownOn),
    etablissementDesComptesIn: day(input.accountsDrawnUpOn),
  })
  return { applicable: true, asOf: input.closingDate, version: texte.tag, sources: [SOURCES.l12320], recognise: r.aRetenir }
}

// Books (Code de commerce art. R123-173 to R123-177)

export type BooksShortfall = 'noJournal' | 'noLedger' | 'notIdentifiedAndDated'
const SHORTFALLS: Record<R123173.Manquement['tag'], BooksShortfall> = {
  PasDeLivreJournal: 'noJournal',
  PasDeGrandLivre: 'noLedger',
  NonIdentifiesNiDates: 'notIdentifiedAndDated',
}

/** What the books lack (R123-173): a livre-journal, a grand-livre, and, electronic, their identification and dating from the start. */
export function booksKept(input: { asOf: string; journal: boolean; ledger: boolean; electronic: boolean; identifiedAndDated: boolean }): Dated<{ compliant: boolean; shortfalls: BooksShortfall[] }> {
  const asOf = day(input.asOf)
  const { texte } = R123173.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123173.livres({
    dateAppreciationIn: asOf,
    livreJournalIn: input.journal,
    grandLivreIn: input.ledger,
    sousFormeElectroniqueIn: input.electronic,
    identifiesEtDatesIn: input.identifiedAndDated,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123173], compliant: r.conforme, shortfalls: r.manquements.map((m) => SHORTFALLS[m.tag]) }
}

export type EntryMention = 'origin' | 'content' | 'imputation' | 'pieceReference'
const MENTIONS: Record<R123174.Mention['tag'], EntryMention> = {
  Origine: 'origin',
  Contenu: 'content',
  Imputation: 'imputation',
  ReferenceDeLaPiece: 'pieceReference',
}

/**
 * The mentions an entry lacks (R123-174, al. 2): its origin (the journal),
 * content (its label), imputation (an account on every line) and the
 * reference of the supporting document. The entry number is not a piece
 * reference.
 */
export function entryMentions(input: { asOf: string; origin: boolean; content: boolean; imputation: boolean; pieceReference: boolean }): Dated<{ complete: boolean; missing: EntryMention[] }> {
  const asOf = day(input.asOf)
  const { texte } = R123174.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123174.mentions({
    dateAppreciationIn: asOf,
    origineIn: input.origin,
    libelleIn: input.content,
    imputationIn: input.imputation,
    referenceDeLaPieceIn: input.pieceReference,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123174], complete: r.complet, missing: r.manquantes.map((m) => MENTIONS[m.tag]) }
}

/**
 * Whether operations may be summarised on a single supporting document
 * (R123-174, al. 3): same nature, same place, same day. `sameNature` and
 * `samePlace` compare each operation with the first.
 */
export function summaryPieceAllowed(input: { asOf: string; operations: { date: string; sameNature: boolean; samePlace: boolean }[] }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R123174.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123174.pieceRecapitulative({
    dateAppreciationIn: asOf,
    operationsIn: input.operations.map((o) => ({ dateDeLOperation: day(o.date), memeNature: o.sameNature, memeLieu: o.samePlace })),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123174], allowed: r.permise }
}

/** Whether the general ledger holds what the journal holds over a period ending on `asOf` (R123-175): the same total debits and credits. */
export function ledgerMatchesJournal(input: {
  asOf: string
  journalDebitCents: number
  journalCreditCents: number
  ledgerDebitCents: number
  ledgerCreditCents: number
}): Dated<{ matches: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R123175.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123175.report({
    dateAppreciationIn: asOf,
    debitsDuLivreJournalIn: money(input.journalDebitCents, 'journalDebitCents'),
    creditsDuLivreJournalIn: money(input.journalCreditCents, 'journalCreditCents'),
    debitsDuGrandLivreIn: money(input.ledgerDebitCents, 'ledgerDebitCents'),
    creditsDuGrandLivreIn: money(input.ledgerCreditCents, 'ledgerCreditCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123175], matches: r.concordant }
}

/**
 * Whether the successive centralisations of an auxiliary journal respect
 * "une fois par mois au moins" (R123-176): indexes of the periods longer
 * than a month, and of those that do not start the day after the previous
 * one. An accounting that books every entry in the livre-journal directly
 * (journals as its subdivisions) has nothing to centralise.
 */
export function centralisationPeriods(input: { asOf: string; periods: { start: string; end: string }[] }): Dated<{ compliant: boolean; longerThanAMonth: number[]; gaps: number[] }> {
  const asOf = day(input.asOf)
  const { texte } = R123176.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123176.centralisation({
    dateAppreciationIn: asOf,
    periodesIn: input.periods.map((p) => ({ premierJour: day(p.start), dernierJour: day(p.end) })),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123176], compliant: r.conforme, longerThanAMonth: indexes(r.plusDUnMois), gaps: indexes(r.discontinuites) }
}

/**
 * Whether the inventory of the fiscal year closed on `closingDate` is taken
 * at that date, and until when its data are kept (R123-177, ten years by
 * L123-22, counted from the closing).
 */
export function closingInventory(input: { closingDate: string; inventoryDate: string }): Dated<{ atClosingDate: boolean; keepUntil: string }> {
  const asOf = day(input.closingDate)
  const { texte } = R123177.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.closingDate)
  const r = R123177.inventaire({ dateAppreciationIn: asOf, dateDInventaireIn: day(input.inventoryDate) })
  return { applicable: true, asOf: input.closingDate, version: texte.tag, sources: [SOURCES.r123177, SOURCES.l12322], atClosingDate: r.aLaDateDeCloture, keepUntil: iso(r.finDeConservation) }
}

// Valuation (Code de commerce art. R123-178, R123-179)

/** Acquisition cost (R123-178, 1°): purchase price plus the accessory costs needed to make the asset usable. */
export function commercialAcquisitionCost(input: { asOf: string; purchasePriceCents: number; accessoryCostsCents: number }): Dated<{ costCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = R123178.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123178.coutDAcquisition({
    dateAppreciationIn: asOf,
    prixDAchatIn: money(input.purchasePriceCents, 'purchasePriceCents'),
    fraisAccessoiresIn: money(input.accessoryCostsCents, 'accessoryCostsCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123178], costCents: cents(r.cout) }
}

export interface ProductionCostInput {
  asOf: string
  /** A fixed asset, or an item of current assets (stocks, work in progress). */
  item: 'fixedAsset' | 'currentAsset'
  materialsCents: number
  directCostsCents: number
  indirectCostsShareCents: number
  /** Interest on the borrowings that financed the production, for the production period. */
  productionInterestCents?: number
  /** The company chooses to include that interest. */
  includeInterest?: boolean
  /** Current assets only: the production cycle necessarily exceeds the fiscal year. */
  cycleLongerThanFiscalYear?: boolean
}

/** Production cost (R123-178, 2°), borrowing costs included when the option is open and taken. */
export function commercialProductionCost(input: ProductionCostInput): Dated<{ costCents: number; interestIncludedCents: number; interestOptionOpen: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R123178.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123178.coutDeProduction({
    dateAppreciationIn: asOf,
    elementIn: input.item === 'fixedAsset' ? R123178.Element.Immobilisation(R.UNIT) : R123178.Element.ActifCirculant(R.UNIT),
    matieresConsommeesIn: money(input.materialsCents, 'materialsCents'),
    chargesDirectesIn: money(input.directCostsCents, 'directCostsCents'),
    fractionDesChargesIndirectesIn: money(input.indirectCostsShareCents, 'indirectCostsShareCents'),
    interetsDeLaPeriodeDeFabricationIn: money(input.productionInterestCents ?? 0, 'productionInterestCents'),
    inclusionDesInteretsChoisieIn: input.includeInterest ?? false,
    cycleSuperieurALExerciceIn: input.cycleLongerThanFiscalYear ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [SOURCES.r123178],
    costCents: cents(r.cout),
    interestIncludedCents: cents(r.interetsInclus),
    interestOptionOpen: r.inclusionOuverte,
  }
}

/**
 * Inventory value (R123-178, 5°): the current value, except for a
 * non-financial fixed asset whose current value is not judged notably lower
 * than its net book value, which keeps that value.
 */
export function inventoryValue(input: { asOf: string; currentValueCents: number; netBookValueCents: number; nonFinancialFixedAsset: boolean; notablyLower: boolean }): Dated<{ valueCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = R123178.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123178.valeurDInventaire({
    dateAppreciationIn: asOf,
    valeurActuelleIn: money(input.currentValueCents, 'currentValueCents'),
    valeurComptableNetteIn: money(input.netBookValueCents, 'netBookValueCents'),
    immobilisationNonFinanciereIn: input.nonFinancialFixedAsset,
    notablementInferieureIn: input.notablyLower,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123178], valueCents: cents(r.valeur) }
}

/** Impairment of a fixed asset (R123-179, al. 3): book value minus inventory value, when lower and the loss is expected to last. */
export function durableImpairment(input: { asOf: string; bookValueCents: number; inventoryValueCents: number; lasting: boolean }): Dated<{ impairmentCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = R123179.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123179.depreciation({
    dateAppreciationIn: asOf,
    valeurComptableIn: money(input.bookValueCents, 'bookValueCents'),
    valeurDInventaireIn: money(input.inventoryValueCents, 'inventoryValueCents'),
    perteDurableIn: input.lasting,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123179], impairmentCents: cents(r.depreciation) }
}

/** A provision is required (R123-179, al. 5) for a risk or charge precise as to its object and made probable by past or current events. */
export function provisionRequired(input: { asOf: string; preciseObject: boolean; probable: boolean }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R123179.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123179.provision({ dateAppreciationIn: asOf, objetNettementPreciseIn: input.preciseObject, probableIn: input.probable })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123179], required: r.aConstituer }
}

/** An impairment or provision goes back to the result when its reasons have ceased (R123-179, al. 6), never an impairment of goodwill (fonds commercial). */
export function provisionReversal(input: { asOf: string; reasonsCeased: boolean; goodwillImpairment: boolean }): Dated<{ reverse: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = R123179.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = R123179.reprise({ dateAppreciationIn: asOf, raisonsCesseIn: input.reasonsCeased, depreciationDuFondsCommercialIn: input.goodwillImpairment })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCES.r123179], reverse: r.aRapporter }
}

// Subdivision of accounts (PCG art. 1131-1)

/** One integer per character: digits by their value, letters from 10 (A) to 35 (Z), anything else from 100. */
function characters(code: string): R.Integer[] {
  return [...code].map((c) => {
    if (c >= '0' && c <= '9') return BigInt(c.charCodeAt(0) - 48)
    if (c >= 'A' && c <= 'Z') return BigInt(c.charCodeAt(0) - 55)
    return BigInt(100 + c.codePointAt(0)!)
  })
}

/**
 * Whether `account` may be a subdivision of `parent` (PCG art. 1131-1):
 * the parent has two digits or more, and the number of the subdivision,
 * longer, starts with the parent's.
 */
export function isSubdivisionOf(account: string, parent: string): { subdivision: boolean; parentSubdivisible: boolean; startsWithParent: boolean; sources: LawSource[] } {
  const r = Pcg11311.subdivision({ compteIn: characters(account), compteSubdiviseIn: characters(parent) })
  return { subdivision: r.subdivision, parentSubdivisible: r.subdivisable, startsWithParent: r.commenceParLeCompteSubdivise, sources: [pcg('1131-1', 149)] }
}

// Result of the fiscal year (PCG art. 1211-12)

export type ResultNature = 'profit' | 'loss' | 'nil'
const NATURES: Record<Pcg121112.NatureDuResultat['tag'], ResultNature> = { Benefice: 'profit', Perte: 'loss', Nul: 'nil' }

/**
 * The result carried to account 12 (PCG art. 1211-12): income minus
 * expenses, profit (credit balance) or loss, and the subdivision 120 or 129
 * the entity may use (null for a nil result).
 */
export function resultOfTheYear(input: { incomeCents: number; expensesCents: number }): { resultCents: number; nature: ResultNature; account: '120' | '129' | null; sources: LawSource[] } {
  const r = Pcg121112.resultat({ totalDesProduitsIn: money(input.incomeCents, 'incomeCents'), totalDesChargesIn: money(input.expensesCents, 'expensesCents') })
  const account = r.compteSubdivise.tag === 'Present' ? (String(r.compteSubdivise.value) as '120' | '129') : null
  return { resultCents: cents(r.solde), nature: NATURES[r.nature.tag], account, sources: [pcg('1211-12', 154)] }
}

/**
 * Where the part of the result neither distributed nor put to reserves goes
 * after the allocation decision (PCG art. 1211-12): 110 (profit carried
 * forward) or 119 (loss) in a company, 11 when those accounts are not open;
 * 101 in a sole proprietorship.
 */
export function resultAllocationAccount(input: { entity: 'company' | 'soleProprietorship'; remainderCents: number; subAccountsOpen?: boolean }): { account: '110' | '119' | '11' | '101'; sources: LawSource[] } {
  const r = Pcg121112.affectation({
    entiteIn: input.entity === 'company' ? Pcg121112.FormeDeLEntite.Societe(R.UNIT) : Pcg121112.FormeDeLEntite.EntrepriseIndividuelle(R.UNIT),
    reliquatIn: money(input.remainderCents, 'remainderCents'),
    comptes110Et119OuvertsIn: input.subAccountsOpen ?? true,
  })
  return { account: String(r.compte) as '110' | '119' | '11' | '101', sources: [pcg('1211-12', 154)] }
}

/**
 * Whether operations may be entered in the livre-journal as one summary of
 * their totals rather than one by one (PCG art. 1031-2): the documents to
 * check them one by one are kept and, reading of « récapitulation au moins
 * mensuelle », they all fall in one calendar month (`month`: its first day,
 * null otherwise). How to group them and the date of the summary entry are
 * the entity's choice; the article sets neither.
 */
export function monthlySummaryEntry(input: { operationDates: string[]; documentsKept: boolean }): { allowed: boolean; month: string | null; sources: LawSource[] } {
  const r = Pcg10312.recapitulation({
    datesDesOperationsIn: input.operationDates.map((d) => day(d)),
    documentsConservesIn: input.documentsKept,
  })
  return { allowed: r.recapitulationPermise, month: r.moisRecapitule.tag === 'Present' ? iso(r.moisRecapitule.value) : null, sources: [pcg('1031-2', 129)] }
}
