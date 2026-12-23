/**
 * Plan comptable général (règlement ANC n° 2014-03), the models of the
 * annual accounts: the line of the balance sheet and of the income statement
 * where the balance of an account goes, in the système de base (art. 821-1,
 * 821-2) and the système abrégé (art. 822-1, 822-2), and the fixed-asset
 * tables of the annex (art. 832-1, 832-2).
 *
 * The account-to-line tables are those of the ANC commentaries IR4 of these
 * articles, "à titre indicatif" (doctrine, not regulation), read in the
 * consolidation of 1 January 2026. They follow the chart of accounts of
 * règlement ANC n° 2022-06: `asOf` is the first day of the fiscal year, and
 * before 1 January 2025 no table applies ({ applicable: false }).
 *
 * An account the table names on several lines (4088, 590, and 608, 609,
 * 648, 649, 708, 7098 whose "subdivisions sont à rattacher aux postes
 * auxquels elles se rapportent") comes back with each of them: the choice is
 * the preparer's. An account the table does not name comes back with none.
 */

import { cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import { PCG_ACCOUNT_LIST } from './pcg-plan-de-comptes.js'
import * as Pcg8211 from '../../generated/Pcg_821_1.js'
import * as Pcg8212 from '../../generated/Pcg_821_2.js'
import * as Pcg8221 from '../../generated/Pcg_822_1.js'
import * as Pcg8222 from '../../generated/Pcg_822_2.js'
import * as Pcg8321 from '../../generated/Pcg_832_1.js'
import * as Pcg8322 from '../../generated/Pcg_832_2.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'

const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })
const RECUEIL_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/Recueil-PCG-Janvier-2026-2-.pdf'

/** The table of an ANC commentary IR4, in the recueil with commentaries (doctrine). */
const ir4 = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}, commentaire IR4 de l'ANC (tableau de passage)`, url: `${RECUEIL_PDF}#page=${page}` })

const VERSION = 'Consolidation2026'

/**
 * The numbers formed by the first digits of an account number, from the
 * first digit to the whole number ('512' gives 5, 51, 512): the table's
 * "51" names every account that starts with 51.
 */
function starts(account: string): bigint[] {
  if (!/^[1-9]\d{0,17}$/.test(account)) throw new RangeError(`account must be an account number (digits, not starting with 0), got ${account}`)
  return Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))
}

export type Balance = 'debit' | 'credit'

function balance(b: Balance): boolean {
  if (b !== 'debit' && b !== 'credit') throw new RangeError(`balance must be 'debit' or 'credit', got ${String(b)}`)
  return b === 'debit'
}

// Balance sheet, système de base (art. 821-1)

/** Columns of the balance sheet: "Brut", "Amortissements et dépréciations" (assets), and the liabilities column. */
export type BalanceSheetColumn = 'gross' | 'depreciation' | 'liabilities'

const BALANCE_SHEET_COLUMNS: Record<Pcg8211.Colonne['tag'], BalanceSheetColumn> = { Brut: 'gross', AmortissementsEtDepreciations: 'depreciation', Passif: 'liabilities' }

export interface BalanceSheetPlacement {
  /** The poste of the model, as the Catala rule names it ('Disponibilites', 'AutresCreances'...). */
  line: Pcg8211.Poste['tag']
  /** The rubrique (I) to (VII) of the model the poste belongs to. */
  heading: Pcg8211.Rubrique['tag']
  column: BalanceSheetColumn
}

/**
 * The postes of the balance sheet of the système de base where the balance
 * of an account goes (PCG art. 821-1, commentary IR4). `balance` is the
 * sense of the account's balance: the table sends 44, 45, 51 and 52 to the
 * assets when debit, to the liabilities when credit ("(D)", "(C)").
 */
export function balanceSheetPlacement(account: string, asOf: string, accountBalance: Balance): Dated<{ account: string; placements: BalanceSheetPlacement[] }> {
  const r = Pcg8211.posteDuCompte({ dateAppreciationIn: day(asOf), debutsDuNumeroIn: starts(account), soldeDebiteurIn: balance(accountBalance) })
  if (!r.applicable) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: VERSION,
    sources: [pcg('821-1', 96), ir4('821-1', 439)],
    account,
    placements: r.affectations.map((a) => ({ line: a.poste.tag, heading: a.rubrique.tag, column: BALANCE_SHEET_COLUMNS[a.colonne.tag] })),
  }
}

// Income statement, système de base (art. 821-2)

export type IncomeStatementColumn = 'income' | 'expense'

const INCOME_COLUMNS: Record<Pcg8212.Colonne['tag'], IncomeStatementColumn> = { Produits: 'income', Charges: 'expense' }

export interface IncomeStatementPlacement {
  /** The poste of the model, as the Catala rule names it ('AchatsDeMarchandises'...). */
  line: Pcg8212.Poste['tag']
  column: IncomeStatementColumn
}

/**
 * The postes of the income statement of the système de base where the
 * balance of an account goes (PCG art. 821-2, commentary IR4). An account in
 * brackets in the table (609, 619, 629, 6989, 699, 7091 to 7098) goes to the
 * same poste, its balance subtracted.
 */
export function incomeStatementPlacement(account: string, asOf: string): Dated<{ account: string; placements: IncomeStatementPlacement[] }> {
  const r = Pcg8212.posteDuCompte({ dateAppreciationIn: day(asOf), debutsDuNumeroIn: starts(account) })
  if (!r.applicable) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: VERSION,
    sources: [pcg('821-2', 99), ir4('821-2', 444)],
    account,
    placements: r.affectations.map((a) => ({ line: a.poste.tag, column: INCOME_COLUMNS[a.colonne.tag] })),
  }
}

// Système abrégé (art. 822-1, 822-2)

const ABRIDGED_COLUMNS: Record<Pcg8221.Colonne['tag'], BalanceSheetColumn> = { Brut: 'gross', AmortissementsEtDepreciations: 'depreciation', Passif: 'liabilities' }

export interface AbridgedBalanceSheetPlacement {
  line: Pcg8221.Poste['tag']
  column: BalanceSheetColumn
}

/** The postes of the abridged balance sheet where the balance of an account goes (PCG art. 822-1, commentary IR4). */
export function abridgedBalanceSheetPlacement(account: string, asOf: string, accountBalance: Balance): Dated<{ account: string; placements: AbridgedBalanceSheetPlacement[] }> {
  const r = Pcg8221.posteDuCompte({ dateAppreciationIn: day(asOf), debutsDuNumeroIn: starts(account), soldeDebiteurIn: balance(accountBalance) })
  if (!r.applicable) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: VERSION,
    sources: [pcg('822-1', 101), ir4('822-1', 448)],
    account,
    placements: r.affectations.map((a) => ({ line: a.poste.tag, column: ABRIDGED_COLUMNS[a.colonne.tag] })),
  }
}

const ABRIDGED_INCOME_COLUMNS: Record<Pcg8222.Colonne['tag'], IncomeStatementColumn> = { Produits: 'income', Charges: 'expense' }

export interface AbridgedIncomeStatementPlacement {
  line: Pcg8222.Poste['tag']
  column: IncomeStatementColumn
}

/** The postes of the abridged income statement where the balance of an account goes (PCG art. 822-2, commentary IR4). */
export function abridgedIncomeStatementPlacement(account: string, asOf: string): Dated<{ account: string; placements: AbridgedIncomeStatementPlacement[] }> {
  const r = Pcg8222.posteDuCompte({ dateAppreciationIn: day(asOf), debutsDuNumeroIn: starts(account) })
  if (!r.applicable) return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: VERSION,
    sources: [pcg('822-2', 103), ir4('822-2', 451)],
    account,
    placements: r.affectations.map((a) => ({ line: a.poste.tag, column: ABRIDGED_INCOME_COLUMNS[a.colonne.tag] })),
  }
}

// Annex: fixed-asset tables (art. 832-1, 832-2)

/** The columns of a row the entity fills, in cents. */
export interface Movements {
  openingCents: number
  /** Augmentations (for impairments: dotations de l'exercice). */
  increasesCents: number
  /** Diminutions (for impairments: reprises de l'exercice). */
  decreasesCents: number
}

export interface TableRow {
  openingCents: number
  increasesCents: number
  decreasesCents: number
  /** "La somme algébrique des colonnes précédentes". */
  closingCents: number
}

const movements = (m: Movements, name: string): Pcg8321.Mouvements => ({
  ouverture: money(m.openingCents, `${name}.openingCents`),
  augmentations: money(m.increasesCents, `${name}.increasesCents`),
  diminutions: money(m.decreasesCents, `${name}.decreasesCents`),
})

const row = (l: Pcg8321.Ligne): TableRow => ({ openingCents: cents(l.ouverture), increasesCents: cents(l.augmentations), decreasesCents: cents(l.diminutions), closingCents: cents(l.cloture) })

export interface FixedAssetHeadings {
  intangible: Movements
  tangible: Movements
  financial: Movements
}

export type FixedAssetTable = { intangible: TableRow; tangible: TableRow; financial: TableRow; total: TableRow; sources: LawSource[] }

/** The table of fixed assets of the annex: closing of each rubrique and the total (PCG art. 832-1). */
export function fixedAssetsTable(input: FixedAssetHeadings): FixedAssetTable {
  const r = Pcg8321.tableauDesImmobilisations({
    immobilisationsIncorporellesIn: movements(input.intangible, 'intangible'),
    immobilisationsCorporellesIn: movements(input.tangible, 'tangible'),
    immobilisationsFinancieresIn: movements(input.financial, 'financial'),
  })
  return { intangible: row(r.incorporelles), tangible: row(r.corporelles), financial: row(r.financieres), total: row(r.total), sources: [pcg('832-1', 106)] }
}

/** The table of depreciation (amortissements) of the annex (PCG art. 832-1). */
export function depreciationTable(input: FixedAssetHeadings): FixedAssetTable {
  const r = Pcg8321.tableauDesAmortissements({
    immobilisationsIncorporellesIn: movements(input.intangible, 'intangible'),
    immobilisationsCorporellesIn: movements(input.tangible, 'tangible'),
    immobilisationsFinancieresIn: movements(input.financial, 'financial'),
  })
  return { intangible: row(r.incorporelles), tangible: row(r.corporelles), financial: row(r.financieres), total: row(r.total), sources: [pcg('832-1', 106)] }
}

/**
 * The table of impairments (dépréciations) of the annex, with inventories
 * and receivables (PCG art. 832-1). A reversal above the opening and the
 * charge gives a negative closing, returned as such.
 */
export function impairmentTable(input: FixedAssetHeadings & { inventories: Movements; receivables: Movements }): FixedAssetTable & { inventories: TableRow; receivables: TableRow } {
  const r = Pcg8321.tableauDesDepreciations({
    immobilisationsIncorporellesIn: movements(input.intangible, 'intangible'),
    immobilisationsCorporellesIn: movements(input.tangible, 'tangible'),
    immobilisationsFinancieresIn: movements(input.financial, 'financial'),
    stocksEtEnCoursIn: movements(input.inventories, 'inventories'),
    creancesIn: movements(input.receivables, 'receivables'),
  })
  return {
    intangible: row(r.incorporelles),
    tangible: row(r.corporelles),
    financial: row(r.financieres),
    inventories: row(r.stocks),
    receivables: row(r.creancesLigne),
    total: row(r.total),
    sources: [pcg('832-1', 106)],
  }
}

/** Increases of a fixed-asset rubrique, by their breakdown (PCG art. 832-2). */
export function fixedAssetIncreases(input: { transfersBetweenLinesCents: number; fromCurrentAssetsCents: number; acquisitionsCents: number; contributionsCents: number; creationsCents: number }): { increasesCents: number; sources: LawSource[] } {
  const r = Pcg8322.augmentationsDesImmobilisations({
    virementsDePosteAPosteIn: money(input.transfersBetweenLinesCents, 'transfersBetweenLinesCents'),
    virementsProvenantDeLActifCirculantIn: money(input.fromCurrentAssetsCents, 'fromCurrentAssetsCents'),
    acquisitionsIn: money(input.acquisitionsCents, 'acquisitionsCents'),
    apportsIn: money(input.contributionsCents, 'contributionsCents'),
    creationsIn: money(input.creationsCents, 'creationsCents'),
  })
  return { increasesCents: cents(r.augmentationsDeLExercice), sources: [pcg('832-2', 107)] }
}

/** Decreases of a fixed-asset rubrique, by their breakdown (PCG art. 832-2). */
export function fixedAssetDecreases(input: { transfersBetweenLinesCents: number; toCurrentAssetsCents: number; disposalsCents: number; demergersCents: number; scrappedCents: number }): { decreasesCents: number; sources: LawSource[] } {
  const r = Pcg8322.diminutionsDesImmobilisations({
    virementsDePosteAPosteIn: money(input.transfersBetweenLinesCents, 'transfersBetweenLinesCents'),
    virementsADestinationDeLActifCirculantIn: money(input.toCurrentAssetsCents, 'toCurrentAssetsCents'),
    cessionsIn: money(input.disposalsCents, 'disposalsCents'),
    scissionsIn: money(input.demergersCents, 'demergersCents'),
    misesHorsServiceIn: money(input.scrappedCents, 'scrappedCents'),
  })
  return { decreasesCents: cents(r.diminutionsDeLExercice), sources: [pcg('832-2', 107)] }
}

/** Depreciation charges of the year, by their breakdown (PCG art. 832-2). */
export function depreciationCharges(input: { revaluationCents: number; straightLineCents: number; otherMethodCents: number; exceptionalCents: number }): { chargesCents: number; sources: LawSource[] } {
  const r = Pcg8322.dotationsAuxAmortissements({
    complementsLiesAUneReevaluationIn: money(input.revaluationCents, 'revaluationCents'),
    surElementsAmortisSelonLeModeLineaireIn: money(input.straightLineCents, 'straightLineCents'),
    surElementsAmortisSelonUnAutreModeIn: money(input.otherMethodCents, 'otherMethodCents'),
    dotationsExceptionnellesIn: money(input.exceptionalCents, 'exceptionalCents'),
  })
  return { chargesCents: cents(r.dotationsDeLExercice), sources: [pcg('832-2', 107)] }
}

/** Decreases of depreciation, by their breakdown (PCG art. 832-2). */
export function depreciationDecreases(input: { transferredToCurrentAssetsCents: number; disposedCents: number; scrappedCents: number }): { decreasesCents: number; sources: LawSource[] } {
  const r = Pcg8322.diminutionsDesAmortissements({
    elementsTransferesALActifCirculantIn: money(input.transferredToCurrentAssetsCents, 'transferredToCurrentAssetsCents'),
    elementsCedesIn: money(input.disposedCents, 'disposedCents'),
    elementsMisHorsServiceIn: money(input.scrappedCents, 'scrappedCents'),
  })
  return { decreasesCents: cents(r.diminutionsDeLExercice), sources: [pcg('832-2', 107)] }
}

// Depreciation and impairment accounts of a fixed asset (art. 821-1, commentary IR4; list of art. 1121-1)

const LIST_LABELS: ReadonlyMap<string, string> = new Map(PCG_ACCOUNT_LIST)
const listed = (n: bigint) => ({ number: String(n), label: LIST_LABELS.get(String(n)) ?? '' })

/**
 * The depreciation (28) and impairment (29) accounts of a fixed asset
 * account: those the IR4 table of art. 821-1 puts in the "Amortissements et
 * dépréciations" column of the asset's poste and whose number repeats the
 * asset's, 28 or 29 followed by its digits after the 2, as the list of art.
 * 1121-1 numbers them (215 and 2154: 2815 and 2915; 207: 2907; 261: 2961;
 * 211: no 28, 2911). An account outside the fixed assets of the table gets
 * none. `asOf` is the first day of the fiscal year (from 2025).
 */
export function fixedAssetCorrectionAccounts(input: { asOf: string; account: string }): Dated<{ account: string; depreciation: { number: string; label: string }[]; impairment: { number: string; label: string }[] }> {
  const r = Pcg8211.comptesDeCorrection({ dateAppreciationIn: day(input.asOf), debutsDuNumeroIn: starts(input.account) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: VERSION,
    sources: [pcg('821-1', 96), ir4('821-1', 439), pcg('1121-1', 133)],
    account: input.account,
    depreciation: r.amortissements.map(listed),
    impairment: r.depreciations.map(listed),
  }
}
